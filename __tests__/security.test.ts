import AsyncStorage from '@react-native-async-storage/async-storage';
import { dispatchTaskEvent, testConnectionPing } from '@/services/evesense';
import {
  decryptBackup,
  encryptBackup,
  generateSecret,
  migrateConnectionSecrets,
  openEnvelope,
  resolveConnection,
  saveConnectionSecrets,
  sealForGateway,
  signBody,
  VAULT_MARKER,
} from '@/services/security';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const nodeCrypto = require('crypto');
const { nodeCrypto: mock } = require('../test-utils/nodeCrypto');

const now = new Date().toISOString();
const make: AutomationConnection = { id: 'make', name: 'Make', provider: 'make', webhookUrl: 'https://example.com/hook', createdAt: now, updatedAt: now };
const task: QuickTask = { id: 'task', name: 'Inventory', templateId: 'inventory', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: now, updatedAt: now };
const originalFetch = globalThis.fetch;

beforeEach(async () => {
  mock.__resetVault();
  await AsyncStorage.clear();
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

test('signatures follow SRS 7.3: v1=HMAC_SHA256(secret, timestamp + "." + body)', async () => {
  const body = '{"event_id":"e1","note":"Hóa đơn 45k"}';
  const expected = nodeCrypto.createHmac('sha256', 'secret').update(`1790000000.${body}`).digest('hex');
  expect(await signBody('secret', 1790000000, body)).toBe(`v1=${expected}`);
});

test('generated secrets are 32 random bytes in base64url and never repeat', async () => {
  const a = await generateSecret();
  const b = await generateSecret();
  expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(a).not.toBe(b);
});

test('gateway envelopes round-trip and fail on a wrong key or altered field', async () => {
  const envelope = await sealForGateway('k', '{"a":1}', { deviceId: 'd', eventId: 'e', timestamp: 1 });
  expect(envelope.protocol).toBe('evesense-aead-v1');
  expect(await openEnvelope('k', envelope)).toBe('{"a":1}');
  await expect(openEnvelope('other', envelope)).rejects.toThrow();
  await expect(openEnvelope('k', { ...envelope, timestamp: 2 })).rejects.toThrow();
  await expect(openEnvelope('k', { ...envelope, ciphertext: 'eHg=' })).rejects.toThrow();
});

test('secrets live in the vault; the store only sees a marker', async () => {
  const stored = await saveConnectionSecrets('c1', { authHeaderValue: 'token', signingSecret: 'sig', encryptionKey: '' });
  expect(stored).toEqual({ authHeaderValue: VAULT_MARKER, signingSecret: VAULT_MARKER, encryptionKey: undefined });
  expect(mock.__vault.get('conn.c1.authHeaderValue')).toBe('token');
  const resolved = await resolveConnection({ ...make, id: 'c1', ...stored });
  expect(resolved).toMatchObject({ authHeaderValue: 'token', signingSecret: 'sig' });
  // Clearing a field removes it from the vault.
  await saveConnectionSecrets('c1', { authHeaderValue: '' }, { ...stored });
  expect(mock.__vault.has('conn.c1.authHeaderValue')).toBe(false);
});

test('migration moves plain secrets, adds a signing secret, skips device and is idempotent', async () => {
  const legacy: AutomationConnection[] = [
    { ...make, authHeaderKey: 'x-api-key', authHeaderValue: 'plain-token' },
    { ...make, id: 'device', provider: 'device', webhookUrl: '' },
  ];
  const first = await migrateConnectionSecrets(legacy);
  expect(first.changed).toBe(true);
  expect(first.connections[0]).toMatchObject({ authHeaderValue: VAULT_MARKER, signingSecret: VAULT_MARKER });
  expect(first.connections[1]).toEqual(legacy[1]);
  expect(JSON.stringify(first.connections)).not.toContain('plain-token');
  const second = await migrateConnectionSecrets(first.connections);
  expect(second.changed).toBe(false);
});

test('sending resolves vault secrets, signs the exact body and keeps the token out of the store', async () => {
  const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'SUCCESS', eventId: 'evt-1' }) });
  globalThis.fetch = fetchMock;
  const stored = await saveConnectionSecrets('make', { authHeaderValue: 'plain-token', signingSecret: 'sig-secret' });
  const connection = { ...make, authHeaderKey: 'x-api-key', ...stored };
  const result = await dispatchTaskEvent(connection, task, { eventId: 'evt-1', note: 'Chìa khóa' });
  expect(result.success).toBe(true);
  const [, init] = fetchMock.mock.calls[0];
  expect(init.headers['x-api-key']).toBe('plain-token');
  expect(init.headers['X-EveSense-Event-Id']).toBe('evt-1');
  const expected = nodeCrypto
    .createHmac('sha256', 'sig-secret')
    .update(`${init.headers['X-EveSense-Timestamp']}.${init.body}`)
    .digest('hex');
  expect(init.headers['X-EveSense-Signature']).toBe(`v1=${expected}`);
  expect(Math.abs(Number(init.headers['X-EveSense-Timestamp']) - Date.now() / 1000)).toBeLessThan(5);
});

test('test pings are signed as event_type ping', async () => {
  const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
  globalThis.fetch = fetchMock;
  await testConnectionPing({ provider: 'make', webhookUrl: 'https://example.com/hook', signingSecret: 'sig' });
  const [, init] = fetchMock.mock.calls[0];
  expect(JSON.parse(init.body).event_type).toBe('ping');
  expect(init.headers['X-EveSense-Signature']).toMatch(/^v1=[0-9a-f]{64}$/);
});

test('encrypted backups need the right password and reject weak passwords or tampering', async () => {
  const file = await encryptBackup('{"format":"evesense.configuration"}', 'correct horse');
  expect(file).not.toContain('evesense.configuration"}');
  expect(await decryptBackup(file, 'correct horse')).toBe('{"format":"evesense.configuration"}');
  await expect(decryptBackup(file, 'wrong horse')).rejects.toThrow('wrongPassword');
  const parsed = JSON.parse(file);
  await expect(decryptBackup(JSON.stringify({ ...parsed, iterations: parsed.iterations + 1 }), 'correct horse')).rejects.toThrow('wrongPassword');
  await expect(encryptBackup('{}', 'short')).rejects.toThrow('weakPassword');
});
