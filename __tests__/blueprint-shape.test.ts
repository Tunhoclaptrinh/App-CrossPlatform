import { sanitizeBlueprint, TEMPLATE_SHAPE_ERRORS } from '@/services/evesense/workflows/sanitizeBlueprint';
import files from '@/services/evesense/workflows/blueprints.snapshot.json';
import en from '@/i18n/locales/en.json';
import vi from '@/i18n/locales/vi.json';

const make = (flow: unknown[]) => JSON.stringify({ name: 'Make flow', flow });
const n8n = (extra: Record<string, unknown>) =>
  JSON.stringify({
    name: 'n8n flow',
    nodes: [
      { name: 'Webhook', type: 'n8n-nodes-base.webhook', parameters: { path: 'evesense-task' } },
      { name: 'Respond', type: 'n8n-nodes-base.respondToWebhook', parameters: {} },
    ],
    connections: { Webhook: { main: [[{ node: 'Respond', type: 'main', index: 0 }]] } },
    ...extra,
  });

test('accepts a correct Make file and a correct n8n file unchanged', () => {
  const made = sanitizeBlueprint(make([{ id: 1, module: 'gateway:CustomWebHook' }, { id: 2, module: 'json:ParseJSON' }]));
  expect(made).toMatchObject({ provider: 'make', name: 'Make flow', removed: 0 });
  const flow = sanitizeBlueprint(n8n({}));
  expect(flow).toMatchObject({ provider: 'n8n', name: 'n8n flow', removed: 0 });
  expect(JSON.parse(flow.text).connections.Webhook.main[0][0].node).toBe('Respond');
});

test('accepts other n8n starters: schedule, manual, form and the legacy Start node', () => {
  for (const type of ['n8n-nodes-base.scheduleTrigger', 'n8n-nodes-base.manualTrigger', 'n8n-nodes-base.formTrigger', 'n8n-nodes-base.start'])
    expect(sanitizeBlueprint(n8n({ nodes: [{ name: 'Start', type }] })).provider).toBe('n8n');
});

test('every bundled workflow still passes the shape check', () => {
  for (const { text } of Object.values(files as Record<string, { text: string }>))
    expect(() => sanitizeBlueprint(text)).not.toThrow();
});

test('rejects empty lists with templateEmpty', () => {
  expect(() => sanitizeBlueprint(make([]))).toThrow('templateEmpty');
  expect(() => sanitizeBlueprint(n8n({ nodes: [] }))).toThrow('templateEmpty');
});

test('rejects a Make step without module', () => {
  expect(() => sanitizeBlueprint(make([{ id: 1, module: 'json:ParseJSON' }, { id: 2, mapper: {} }]))).toThrow('makeMissingModule');
  expect(() => sanitizeBlueprint(make(['json:ParseJSON']))).toThrow('makeMissingModule');
  expect(() => sanitizeBlueprint(make([{ id: 1, module: '' }]))).toThrow('makeMissingModule');
});

test('rejects n8n without connections', () => {
  expect(() => sanitizeBlueprint(n8n({ connections: undefined }))).toThrow('n8nMissingConnections');
  expect(() => sanitizeBlueprint(n8n({ connections: [] }))).toThrow('n8nMissingConnections');
});

test('rejects n8n without a trigger or webhook node (Respond to Webhook is not one)', () => {
  expect(() =>
    sanitizeBlueprint(n8n({ nodes: [{ name: 'Respond', type: 'n8n-nodes-base.respondToWebhook' }, { name: 'Set', type: 'n8n-nodes-base.set' }] })),
  ).toThrow('n8nMissingTrigger');
});

test('each shape error has a message in English and Vietnamese', () => {
  for (const code of TEMPLATE_SHAPE_ERRORS) {
    expect(en.evesense.workflowTemplates[code]).toEqual(expect.any(String));
    expect(vi.evesense.workflowTemplates[code]).toEqual(expect.any(String));
  }
});
