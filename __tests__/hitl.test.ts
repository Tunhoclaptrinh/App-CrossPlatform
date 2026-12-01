import AsyncStorage from '@react-native-async-storage/async-storage';
import { dispatchTaskEvent } from '@/services/evesense/dispatcher';
import { hitlStore, parseHitlRequest, sendHitlChoice } from '@/services/evesense/hitl';
import { saveConnectionSecrets } from '@/services/security';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const nodeCrypto = require('crypto');
const now = new Date().toISOString();
const webhook = 'https://n8n.example.com/webhook/evesense';
const make: AutomationConnection = { id: 'n8n', name: 'n8n', provider: 'n8n', webhookUrl: webhook, createdAt: now, updatedAt: now };
const task: QuickTask = { id: 'task', name: 'Hóa đơn', templateId: 'expense', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: now, updatedAt: now };
const valid = {
  action: 'confirm',
  title: 'Phân loại khoản chi',
  summary: [{ label: 'Số tiền', value: '45.000đ' }],
  options: [{ id: 'personal', label: 'Cá nhân' }, { id: 'client', label: 'Khách hàng' }],
  callback_url: 'https://n8n.example.com/webhook/choice',
  timeout_seconds: 60,
};
const originalFetch = globalThis.fetch;
beforeEach(async () => {
  await AsyncStorage.clear();
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('accepts a valid request and caps the wait at 15 s', () => {
  expect(parseHitlRequest(valid, webhook)).toMatchObject({ title: 'Phân loại khoản chi', timeoutSeconds: 15, callbackUrl: valid.callback_url });
});

test.each([
  ['wrong action', { ...valid, action: 'notify' }],
  ['title over 60', { ...valid, title: 'x'.repeat(61) }],
  ['one option', { ...valid, options: [{ id: 'a', label: 'A' }] }],
  ['six options', { ...valid, options: ['a', 'b', 'c', 'd', 'e', 'f'].map(id => ({ id, label: id })) }],
  ['duplicate ids', { ...valid, options: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }] }],
  ['label over 30', { ...valid, options: [{ id: 'a', label: 'x'.repeat(31) }, { id: 'b', label: 'B' }] }],
  ['four summary rows', { ...valid, summary: [1, 2, 3, 4].map(n => ({ label: `L${n}`, value: 'v' })) }],
  ['other host callback', { ...valid, callback_url: 'https://evil.example.net/choice' }],
  ['http callback on a public host', { ...valid, callback_url: 'http://n8n.example.com/webhook/choice' }],
])('ignores an invalid request: %s', (_name, body) => {
  expect(parseHitlRequest(body, webhook)).toBeUndefined();
});

test('a webhook reply with a request is kept as "awaiting" and returned to the UI', async () => {
  globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, headers: { get: () => null }, json: async () => valid }) as unknown as typeof fetch;
  const result = await dispatchTaskEvent(make, task, { eventId: 'evt-h1', note: 'Cà phê 45k' });
  expect(result.success).toBe(true);
  expect(result.hitl).toMatchObject({ eventId: 'evt-h1', status: 'awaiting', connectionId: 'n8n' });
  expect((await hitlStore.pending()).map(item => item.eventId)).toEqual(['evt-h1']);
});

test('the choice is POSTed signed to the callback; 2xx sent, 410 expired, 500 failed', async () => {
  const stored = await saveConnectionSecrets('n8n', { signingSecret: 'sig' });
  const connections = [{ ...make, ...stored }];
  const record = {
    eventId: 'evt-h2', connectionId: 'n8n', taskName: 'Hóa đơn', receivedAt: now, status: 'awaiting' as const,
    request: parseHitlRequest(valid, webhook)!,
  };
  await hitlStore.save(record);
  const fetchMock = jest.fn().mockResolvedValueOnce({ status: 200 }).mockResolvedValueOnce({ status: 410 }).mockResolvedValueOnce({ status: 500 });
  globalThis.fetch = fetchMock as unknown as typeof fetch;

  expect(await sendHitlChoice(record, 'client', connections)).toBe('sent');
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe(valid.callback_url);
  expect(JSON.parse(init.body)).toMatchObject({ event_id: 'evt-h2', event_type: 'choice', option_id: 'client' });
  const expected = nodeCrypto.createHmac('sha256', 'sig').update(`${init.headers['X-EveSense-Timestamp']}.${init.body}`).digest('hex');
  expect(init.headers['X-EveSense-Signature']).toBe(`v1=${expected}`);
  expect(await hitlStore.pending()).toHaveLength(0);

  expect(await sendHitlChoice(record, 'client', connections)).toBe('expired');
  expect(await sendHitlChoice(record, 'client', connections)).toBe('failed');
  expect((await hitlStore.pending())[0]).toMatchObject({ status: 'failed', lastError: 'HTTP 500' });
  await expect(sendHitlChoice(record, 'not-an-option', connections)).rejects.toThrow('unknownOption');
});
