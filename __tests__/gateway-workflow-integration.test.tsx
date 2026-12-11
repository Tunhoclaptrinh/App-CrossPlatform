/**
 * App -> Gateway (fake) -> workflow (fake) for three representative templates:
 * an n8n photo template, an n8n text template and a Make template. No real network:
 * `fetch` is a stand-in Gateway that forwards to stand-in workflows by templateId.
 */
import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { dispatchTaskEvent, offlineQueue } from '@/services/evesense';
import { parseWorkflowFields, type WorkflowField } from '@/services/evesense/workflowFields';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import * as captureTools from '@/services/device/captureTools';
import { templateProviders } from '@/screens/TemplateDetails/TemplateDetailsScreen';
import { connectionForTemplate } from '@/screens/QuickTaskEditor/destinationByTemplate';
import { templateForm } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/workflowForm';
import { MultimodalDialogueSheet, type MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import definitions from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/templateFields.json';
import type { AutomationConnection, EveSenseTemplateId, QuickTask } from '@/types/evesense';

const GATEWAY_URL = 'https://gateway.evesense.test/webhook/evesense-task';
const MAKE_URL = 'https://hook.eu1.make.com/evesense-test-hook';
const stamp = '2026-12-12T00:00:00Z';
const connection = (id: string, provider: AutomationConnection['provider'], webhookUrl: string): AutomationConnection =>
  ({ id, name: id, provider, webhookUrl, createdAt: stamp, updatedAt: stamp });
// A Make connection is listed first: an n8n template must still not go there.
const CONNECTIONS = [connection('make-hook', 'make', MAKE_URL), connection('n8n-gateway', 'n8n', GATEWAY_URL)];
const task = (templateId: EveSenseTemplateId): QuickTask => ({
  id: `it-${templateId}`, templateId, templateVersion: 1, name: `IT ${templateId}`,
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false, createdAt: stamp, updatedAt: stamp,
});
const imageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';

/** One filled value per form field, typed the way the form expects. */
const sample = (field: WorkflowField): string =>
  field.kind === 'number' ? '125000' : field.kind === 'date' ? '2026-12-12'
    : field.kind === 'boolean' ? 'true' : field.kind === 'json' ? '["a"]' : field.choices?.[0] ?? `v-${field.key}`;
const formValues = (templateId: string) =>
  Object.fromEntries(templateForm(templateId, 'en').map(field => [field.key, sample(field)]));
const schemaKeys = (templateId: string) =>
  ((definitions as Record<string, { key: string }[]>)[templateId] ?? []).map(field => field.key);

type Sent = { url: string; body: Record<string, unknown>; headers: Record<string, string> };
let sent: Sent[];
let workflowStatus: number;

/** Stand-in workflow: returns typed fields and the schema it filled them from. */
function fakeWorkflow(body: Record<string, unknown>) {
  const templateId = String(body.templateId);
  const entries = (definitions as Record<string, { key: string; label: { en: string }; type: string }[]>)[templateId] ?? [];
  const fields = Object.fromEntries(entries.map(entry => [entry.key,
    entry.type === 'number' ? 99000 : entry.type === 'date' ? '2026-12-01' : entry.type === 'json' ? ['x'] : `wf-${entry.key}`]));
  return {
    status: 'COMPLETED', eventId: body.eventId, templateId, fields,
    fieldSchema: [
      ...entries.map(entry => ({ key: entry.key, label: `WF ${entry.label.en}`, type: entry.type, required: true })),
      // Keys a workflow must never get to show or ask for.
      { key: 'webhook_url', label: 'Webhook', type: 'text' },
      { key: '__proto__', label: 'Proto', type: 'text' },
    ],
  };
}

/** Stand-in Gateway (one fixed forward URL, like the server) and Make webhook. */
const fakeNetwork = jest.fn(async (url: string, init: RequestInit) => {
  const body = JSON.parse(String(init.body)) as Record<string, unknown>;
  sent.push({ url, body, headers: init.headers as Record<string, string> });
  if (url !== GATEWAY_URL && url !== MAKE_URL) throw new Error(`unexpected destination ${url}`);
  const reply = workflowStatus >= 400 ? { status: 'ERROR', message: 'workflow failed' } : fakeWorkflow(body);
  return {
    ok: workflowStatus < 400, status: workflowStatus,
    headers: { get: () => null }, json: async () => reply,
  } as unknown as Response;
});

const CASES = [
  { name: 'n8n photo template', templateId: 'business_card', provider: 'n8n', url: GATEWAY_URL, photo: true },
  { name: 'n8n text template', templateId: 'meeting_minutes', provider: 'n8n', url: GATEWAY_URL, photo: false },
  { name: 'Make template', templateId: 'ai_invoice', provider: 'make', url: MAKE_URL, photo: true },
] as const;

const send = (templateId: EveSenseTemplateId, photo: boolean) => {
  const destination = connectionForTemplate(templateProviders(templateId), CONNECTIONS);
  return dispatchTaskEvent(destination, task(templateId), {
    routingMode: 'hybrid_auto',
    transcript: `capture for ${templateId}`,
    data: formValues(templateId),
    ...(photo ? { imageBase64, imageMimeType: 'image/png' as const } : {}),
  });
};

const originalFetch = globalThis.fetch;
beforeEach(async () => {
  await AsyncStorage.clear();
  sent = [];
  workflowStatus = 200;
  fakeNetwork.mockClear();
  globalThis.fetch = fakeNetwork as unknown as typeof fetch;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe.each(CASES)('$name ($templateId)', ({ templateId, provider, url, photo }) => {
  test('the catalog names its kind and the send goes to the matching destination', async () => {
    expect(templateProviders(templateId)).toEqual([provider === 'n8n' ? 'n8n' : 'Make.com']);
    const result = await send(templateId, photo);
    expect(fakeNetwork).toHaveBeenCalledTimes(1);
    expect(sent[0].url).toBe(url);
    expect(sent[0].body).toMatchObject({ templateId, provider, taskId: `it-${templateId}`, hasImage: photo });
    expect(sent[0].headers['x-evesense-event-id']).toBe(sent[0].body.eventId);
    expect(result).toMatchObject({ success: true, delivery: 'remote', processingState: 'completed' });
    // Delivered: nothing is left behind in the queue.
    expect(await offlineQueue.getQueue()).toHaveLength(0);
  });

  test('the payload carries every field of its schema with typed values', async () => {
    await send(templateId, photo);
    const data = sent[0].body.data as Record<string, unknown>;
    expect(schemaKeys(templateId).length).toBeGreaterThan(0);
    expect(Object.keys(data).sort()).toEqual([...schemaKeys(templateId)].sort());
    for (const field of templateForm(templateId, 'en')) expect(data[field.key]).toBe(sample(field));
    if (photo) expect((sent[0].body.image as { base64: string }).base64).toBeTruthy();
    else expect(sent[0].body.image).toBeUndefined();
  });

  test.each([400, 422, 500, 503])('HTTP %i from the workflow leaves the capture in the queue', async status => {
    workflowStatus = status;
    const result = await send(templateId, photo);
    expect(result).toMatchObject({ success: false, status, delivery: 'queued' });
    const queue = await offlineQueue.getQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ templateId, status: status >= 500 ? 'pending' : 'failed', lastHttpStatus: status });
    expect(queue[0].payload.data).toEqual(formValues(templateId));
  });
});

test('an n8n template is not sent to the Make webhook when no n8n destination exists', () => {
  expect(connectionForTemplate(templateProviders('meeting_minutes'), [CONNECTIONS[0]])).toBeUndefined();
});

describe('fieldSchema returned by the workflow shows in the draft', () => {
  let view: TestRenderer.ReactTestRenderer;
  const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
  const label = (id: string) => nodes(id).find(node => typeof node.props.accessibilityLabel === 'string')?.props.accessibilityLabel;
  const render = (props: MultimodalDialogueSheetProps) => (
    <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
      <MultimodalDialogueSheet {...props} />
    </SafeAreaProvider>
  );

  beforeEach(async () => {
    await i18n.changeLanguage('en');
    jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(true);
    jest.spyOn(captureDrafts, 'list').mockResolvedValue([]);
    jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
  });
  afterEach(async () => {
    await act(async () => view?.unmount());
  });

  test.each(['business_card', 'meeting_minutes'] as const)('%s: every returned field appears with its label and value', async templateId => {
    const result = await send(templateId, templateId === 'business_card');
    const fields = parseWorkflowFields(result.data);
    expect(fields.map(field => field.key).sort()).toEqual([...schemaKeys(templateId)].sort());
    const props: MultimodalDialogueSheetProps = {
      visible: true, selectedTask: task(templateId), activeProfileLabel: 'Auto', activeProfileColor: '#000000',
      destinationLabel: 'n8n-gateway', routingMode: 'hybrid_auto', inferredIntent: 'auto', isTransmitting: false,
      onClose: jest.fn(), onDraftChange: jest.fn(), onConfirmDispatch: jest.fn(async () => undefined),
      transmissionFeedback: { type: 'success', message: result.message, processingState: result.processingState, delivery: result.delivery, fields },
    };
    await act(async () => { view = TestRenderer.create(render(props)); });
    const reply = fakeWorkflow(sent[0].body);
    for (const spec of reply.fieldSchema.slice(0, -2)) {
      const value = reply.fields[spec.key as keyof typeof reply.fields];
      const shown = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
      expect(label(`draft-field-workflow-${spec.key}`)).toBe(`${spec.label} *: ${shown}`);
    }
    expect(nodes('draft-field-workflow-webhook_url')).toHaveLength(0);
    expect(nodes('draft-field-workflow-__proto__')).toHaveLength(0);
  });
});
