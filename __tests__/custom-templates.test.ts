import AsyncStorage from '@react-native-async-storage/async-storage';
import { customTemplates } from '@/services/evesense/workflows/customTemplates';
import { fillPlaceholders, findPlaceholders, sanitizeBlueprint } from '@/services/evesense/workflows/sanitizeBlueprint';
import { blueprintFile } from '@/services/evesense/workflows/blueprints';

// Assembled so that no credential-shaped literal sits in the repository.
const geminiKey = ['AQ', 'x'.repeat(40)].join('.');
const exported = JSON.stringify({
  name: 'Receipt flow',
  flow: [
    {
      id: 1,
      module: 'gateway:CustomWebHook',
      parameters: { hook: 4275962, maxResults: 1 },
      metadata: { restore: { parameters: { hook: { label: 'person@mail.test' } } } },
    },
    {
      id: 2,
      module: 'google-drive:uploadAFile',
      parameters: { __IMTCONN__: 123 },
      mapper: { folderId: '/1AbCdEf', filename: '{{1.eventId}}.jpg' },
    },
    {
      id: 3,
      module: 'http:ActionSendData',
      mapper: {
        url: 'https://script.google.com/macros/s/AKfycbPrivateDeployment/exec',
        headers: [
          { name: 'x-goog-api-key', value: geminiKey },
          { name: 'Authorization', value: 'Bearer abcdefghijklmnop123456' },
        ],
        data: '{"token": "9f1c2b7a-private", "eventId": "{{1.eventId}}"}',
      },
    },
    { id: 4, module: 'google-sheets:addRow', mapper: { spreadsheetId: '/1A/2B', sheetId: 'Chi tiêu' } },
  ],
});

beforeEach(() => AsyncStorage.clear());

test('removes keys, connections, webhooks, resource ids and e-mail from a Make export', () => {
  const clean = sanitizeBlueprint(exported);
  expect(clean.provider).toBe('make');
  expect(clean.name).toBe('Receipt flow');
  for (const secret of [geminiKey, '4275962', '__IMTCONN__', 'person@mail.test', '1AbCdEf', '/1A/2B', 'AKfycbPrivateDeployment', 'abcdefghijklmnop', '9f1c2b7a-private'])
    expect(clean.text).not.toContain(secret);
  expect(clean.removed).toBeGreaterThanOrEqual(8);
  // What makes the workflow work stays.
  expect(clean.text).toContain('{{1.eventId}}.jpg');
  expect(clean.text).toContain('Chi tiêu');
  expect(findPlaceholders(clean.text).sort()).toEqual(
    ['DAN_ID_UNG_DUNG_WEB', 'DAN_KHOA_GEMINI_VAO_DAY', 'DAN_KHOA_VAO_DAY', 'DAN_MA_BI_MAT_VAO_DAY'],
  );
  expect(clean.text).toContain('Bearer DAN_KHOA_VAO_DAY');
  expect(sanitizeBlueprint(clean.text).removed).toBe(0);
});

test('handles n8n credentials and rejects other files', () => {
  const n8n = sanitizeBlueprint(
    JSON.stringify({
      connections: {},
      nodes: [
        { type: 'n8n-nodes-base.webhook', parameters: { path: 'evesense-task' } },
        {
          credentials: { googleApi: { id: '7', name: 'mine' } },
          parameters: { documentId: { __rl: true, value: '1XyZ', cachedResultName: 'Private book' }, password: 'hunter22' },
        },
      ],
    }),
  );
  expect(n8n.provider).toBe('n8n');
  for (const secret of ['googleApi', '1XyZ', 'Private book', 'hunter22']) expect(n8n.text).not.toContain(secret);
  for (const bad of ['not json', '[]', '{"hello": 1}']) expect(() => sanitizeBlueprint(bad)).toThrow('invalidTemplate');
});

test('stores only the cleaned text, newest first, and deletes', async () => {
  await customTemplates.add(exported, 'Untitled');
  const second = await customTemplates.add('{"flow": [{"module": "json:ParseJSON"}]}', 'Untitled');
  const list = await customTemplates.list();
  expect(list.map(item => item.name)).toEqual(['Untitled', 'Receipt flow']);
  expect(await AsyncStorage.getItem('@evesense_custom_templates_v1')).not.toContain(geminiKey);
  await customTemplates.remove(second.id);
  expect(await customTemplates.list()).toHaveLength(1);
});

test('the featured template ships without anything to remove', () => {
  const file = blueprintFile('ai-invoice-drive');
  expect(file).toBeDefined();
  expect(sanitizeBlueprint(file.text).removed).toBe(0);
});

test('gives different secrets different fields and fills them without breaking the JSON', () => {
  const two = sanitizeBlueprint(JSON.stringify({ flow: [{ module: 'http:ActionSendData', mapper: { apiKey: 'first-secret', other_api_key: 'second-secret', password: 'first-secret' } }] }));
  expect(findPlaceholders(two.text)).toEqual(['DAN_KHOA_VAO_DAY', 'DAN_KHOA_VAO_DAY_2']);
  const filled = fillPlaceholders(two.text, { DAN_KHOA_VAO_DAY: ' a"b ', DAN_KHOA_VAO_DAY_2: '' });
  expect(JSON.parse(filled).flow[0].mapper).toEqual({ apiKey: 'a"b', other_api_key: 'DAN_KHOA_VAO_DAY_2', password: 'a"b' });
});
