import type { AutomationConnection, QuickTask } from '@/types/evesense';
import type { DispatchResult, DispatchTaskPayload } from '@/services/evesense/dispatcher';
import {
  buildCapturePayload,
  captureProblem,
  clockLabel,
  cloudReplyOf,
  deliveryMessage,
  fanOutOutcome,
  fanOutPayload,
  savesOnDevice,
  sensorMotion,
  workflowFollowUps,
} from '@/screens/EveSenseHome/captureSend';

const task = (extra: Partial<QuickTask> = {}): QuickTask => ({
  id: 't1',
  name: 'Lunch',
  templateId: 'expense',
  templateVersion: 1,
  pinned: false,
  reviewBeforeRun: false,
  includeNote: true,
  feedbackEnabled: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
});
const connection = (provider: AutomationConnection['provider']): AutomationConnection => ({
  id: provider,
  name: provider,
  provider,
  webhookUrl: 'https://example.com/hook',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
});
const archived = task({ archive: { enabled: true, destination: 'local' } as QuickTask['archive'] });

describe('sensorMotion', () => {
  it.each([
    ['shake_gesture', 'shake_detected'],
    ['double_tap', 'double_tap'],
    ['manual_fab', 'stationary'],
    ['quick_chip', 'stationary'],
  ] as const)('reports %s as %s', (source, motion) => {
    expect(sensorMotion(source)).toBe(motion);
  });
});

describe('buildCapturePayload', () => {
  const base = {
    capture: { note: 'Lunch 50k' },
    routingMode: 'hybrid_auto' as const,
    profile: 'expense' as const,
    eventId: 'evt-1',
    triggerSource: 'manual_fab' as const,
    hapticFeedback: true,
    destination: 'Bookkeeping',
  };

  it('describes the capture, its trigger and destination', () => {
    const payload = buildCapturePayload(base);
    expect(payload).toMatchObject({
      note: 'Lunch 50k',
      eventId: 'evt-1',
      routingMode: 'hybrid_auto',
      transcript: 'Lunch 50k',
      triggerSource: 'manual_fab',
      sensorContext: { motion: 'stationary', hapticFeedback: true },
      data: { profileId: 'expense', destination: 'Bookkeeping' },
    });
    expect(payload.inferredIntent).toBe('expense');
    expect(typeof payload.confidenceScore).toBe('number');
  });

  it('sends field values in data, not the draft field set', () => {
    const payload = buildCapturePayload({ ...base, capture: { note: '', fields: { amount: '50000', vendor: 'Pho 24' } } });
    expect('fields' in payload).toBe(false);
    expect(payload.data).toMatchObject({ fields: { amount: '50000', vendor: 'Pho 24' } });
  });

  it('adds extra data last so it can override', () => {
    const payload = buildCapturePayload({ ...base, extra: { destination: 'Other', scheduledAt: '2026-12-21T08:00:00Z' } });
    expect(payload.data).toMatchObject({ destination: 'Other', scheduledAt: '2026-12-21T08:00:00Z' });
  });

  it('keeps media and history from the capture', () => {
    const history = [{ role: 'user', content: 'before' }] as never;
    const payload = buildCapturePayload({
      ...base,
      capture: { note: 'x', imageBase64: 'AAAA', imageMimeType: 'image/jpeg', history },
    });
    expect(payload).toMatchObject({ imageBase64: 'AAAA', imageMimeType: 'image/jpeg', history });
  });

  it('records a shake as the trigger', () => {
    expect(buildCapturePayload({ ...base, triggerSource: 'shake_gesture' }).sensorContext).toMatchObject({ motion: 'shake_detected' });
  });

  it('leaves the event id open for a new capture', () => {
    expect(buildCapturePayload({ ...base, eventId: undefined }).eventId).toBeUndefined();
  });
});

describe('captureProblem', () => {
  it('accepts a capture with a note', () => {
    expect(captureProblem('expense', { note: 'Lunch' })).toBeUndefined();
  });

  it('accepts a capture with only a photo, a file or field values', () => {
    expect(captureProblem('expense', { note: '', imageBase64: 'AAAA' })).toBeUndefined();
    expect(captureProblem('expense', { note: '', files: [{ id: 'f' }] as never })).toBeUndefined();
    expect(captureProblem('expense', { note: '', fields: { amount: '1' } })).toBeUndefined();
  });

  it('rejects an empty capture', () => {
    expect(captureProblem('expense', { note: '   ' })).toEqual({ key: 'evesense.router.emptyInput' });
    expect(captureProblem(undefined, { note: '' })).toEqual({ key: 'evesense.router.emptyInput' });
  });

  it('asks for what the template needs first', () => {
    expect(captureProblem('expense_evidence', { note: 'Lunch' })).toEqual({ key: 'evesense.archive.required.photo' });
    expect(captureProblem('document_archive', { note: 'Lunch' })).toEqual({ key: 'evesense.archive.required.file' });
    expect(captureProblem('field_report', { note: 'Leak' })).toEqual({ key: 'evesense.archive.required.field' });
  });

  it('names a form field with a bad value before anything else', () => {
    const problem = captureProblem('expense_evidence', {
      note: '',
      fields: { workflow: [{ key: 'total', label: 'Total', kind: 'number', value: 'abc', required: true }] },
    });
    expect(problem).toEqual({ key: 'evesense.chat.workflow.fixField', options: { field: 'Total' } });
  });
});

describe('savesOnDevice', () => {
  it('saves on the phone when asked to', () => {
    expect(savesOnDevice({ archiveOnly: true, task: task(), routingMode: 'hybrid_auto', connection: connection('n8n') })).toBe(true);
  });

  it('sends out a task without a record', () => {
    expect(savesOnDevice({ archiveOnly: false, task: task(), routingMode: 'edge_local' })).toBe(false);
  });

  it('keeps a recorded task on the phone when there is nowhere to send it', () => {
    expect(savesOnDevice({ archiveOnly: false, task: archived, routingMode: 'edge_local', connection: connection('n8n') })).toBe(true);
    expect(savesOnDevice({ archiveOnly: false, task: archived, routingMode: 'hybrid_auto' })).toBe(true);
    expect(savesOnDevice({ archiveOnly: false, task: archived, routingMode: 'hybrid_auto', connection: connection('device') })).toBe(true);
  });

  it('sends a recorded task to a real connection', () => {
    expect(savesOnDevice({ archiveOnly: false, task: archived, routingMode: 'hybrid_auto', connection: connection('make') })).toBe(false);
  });

  it('treats a disabled record like none', () => {
    const off = task({ archive: { enabled: false, destination: 'local' } as QuickTask['archive'] });
    expect(savesOnDevice({ archiveOnly: false, task: off, routingMode: 'edge_local' })).toBe(false);
  });
});

describe('clockLabel', () => {
  it.each([
    [new Date(2026, 0, 1, 9, 5), '09:05'],
    [new Date(2026, 0, 1, 0, 0), '00:00'],
    [new Date(2026, 0, 1, 23, 59), '23:59'],
  ])('writes %s as %s', (at, label) => {
    expect(clockLabel(at)).toBe(label);
  });
});

describe('workflow answers', () => {
  const result = (extra: Partial<DispatchResult> = {}): DispatchResult => ({ success: true, message: 'Sent', delivery: 'remote', ...extra });

  it.each(['accepted', 'completed', 'review_required'] as const)('reads the AI reply when %s', state => {
    expect(cloudReplyOf(result({ processingState: state, data: { aiReply: 'Saved 50k' } }))).toBe('Saved 50k');
  });

  it('ignores replies in other states or of other shapes', () => {
    expect(cloudReplyOf(result({ processingState: 'queued', data: { aiReply: 'x' } }))).toBeUndefined();
    expect(cloudReplyOf(result({ processingState: 'completed', data: { aiReply: 42 } }))).toBeUndefined();
    expect(cloudReplyOf(result({ processingState: 'completed', data: 'text' }))).toBeUndefined();
    expect(cloudReplyOf(result({ processingState: 'completed', data: null }))).toBeUndefined();
    expect(cloudReplyOf(result({ processingState: 'completed' }))).toBeUndefined();
  });

  it('puts the reply under the delivery summary', () => {
    expect(deliveryMessage(result(), 'Saved 50k', 'Not recorded')).toBe('Sent\nSaved 50k');
    expect(deliveryMessage(result(), undefined, 'Not recorded')).toBe('Sent');
  });

  it('warns when history could not be written', () => {
    expect(deliveryMessage(result({ historySaved: false }), 'Saved', 'Not recorded')).toBe('Sent\nSaved\nNot recorded');
    expect(deliveryMessage(result({ historySaved: false }), undefined, 'Not recorded')).toBe('Sent\nNot recorded');
    expect(deliveryMessage(result({ historySaved: true }), undefined, 'Not recorded')).toBe('Sent');
  });

  it('offers suggestions only alongside an AI reply', () => {
    const data = { aiReply: 'Which?', suggestions: ['Food', 'Taxi'] };
    expect(workflowFollowUps(result({ processingState: 'review_required', data }), 'Which?').suggestions).toEqual(['Food', 'Taxi']);
    expect(workflowFollowUps(result({ processingState: 'review_required', data })).suggestions).toEqual([]);
  });

  it('reads form fields only from a remote answer', () => {
    const data = { fields: { amount: '50000' }, fieldSchema: [{ key: 'amount', label: 'Amount', kind: 'number' }] };
    expect(workflowFollowUps(result({ processingState: 'completed', data })).fields.length).toBeGreaterThan(0);
    expect(workflowFollowUps(result({ processingState: 'completed', delivery: 'local', data })).fields).toEqual([]);
    expect(workflowFollowUps(result({ processingState: 'queued', data })).fields).toEqual([]);
  });
});

describe('sending to several destinations', () => {
  const payload: DispatchTaskPayload = {
    eventId: 'evt-1',
    routingMode: 'edge_local',
    history: [{ role: 'user', content: 'before' }] as never,
  } as DispatchTaskPayload;
  const newId = jest.fn(() => 'evt-new');

  it('keeps the capture id for the first destination only', () => {
    expect(fanOutPayload(payload, { index: 0, connectionId: 'a', newId }).eventId).toBe('evt-1');
    expect(fanOutPayload(payload, { index: 1, connectionId: 'b', newId }).eventId).toBe('evt-new');
  });

  it('sends earlier turns only to the chosen destination', () => {
    expect(fanOutPayload(payload, { index: 0, connectionId: 'a', boundConnectionId: 'a', newId }).history).toBe(payload.history);
    expect(fanOutPayload(payload, { index: 1, connectionId: 'b', boundConnectionId: 'a', newId }).history).toBeUndefined();
  });

  it('lets explicit sends go out in on-device mode', () => {
    expect(fanOutPayload(payload, { index: 0, connectionId: 'a', newId }).routingMode).toBe('hybrid_auto');
    expect(fanOutPayload({ ...payload, routingMode: 'cloud_ai' }, { index: 0, connectionId: 'a', newId }).routingMode).toBe('cloud_ai');
  });

  it('reports a failure first, then a queued send, then success', () => {
    const ok = { success: true, delivery: 'remote' as const };
    const queued = { success: true, delivery: 'queued' as const };
    const failed = { success: false };
    expect(fanOutOutcome([ok, ok])).toBe('success');
    expect(fanOutOutcome([ok, queued])).toBe('queued');
    expect(fanOutOutcome([queued, failed, ok])).toBe('error');
    expect(fanOutOutcome([{ success: true, processingState: 'queued' }])).toBe('queued');
  });

  it('counts nothing sent as success', () => {
    expect(fanOutOutcome([])).toBe('success');
  });
});
