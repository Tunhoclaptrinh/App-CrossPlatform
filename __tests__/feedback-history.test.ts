import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  dispatchHistory,
  dispatchTrackedTask,
  REPLY_MAX_LENGTH,
  workflowReplyOf,
} from '@/services/evesense/dispatchHistory';
import { hitlStore } from '@/services/evesense/hitl';
import { offlineQueue } from '@/services/evesense/offlineQueue';
import { resendQueuedEvent } from '@/services/evesense/queueSync';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const now = new Date().toISOString();
const make: AutomationConnection = { id: 'make', name: 'My Make', provider: 'make', webhookUrl: 'https://example.com/hook', createdAt: now, updatedAt: now };
const task: QuickTask = { id: 'task', name: 'Inventory', templateId: 'inventory', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false, createdAt: now, updatedAt: now };
const respond = (body: unknown) =>
  jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body });

const originalFetch = globalThis.fetch;
beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

describe('workflowReplyOf', () => {
  test('keeps the reply and short answers only when the workflow answered', () => {
    const data = { aiReply: '  Đã ghi 2 thùng sữa.  ', suggestions: ['Thêm nữa', 'Xong'] };
    expect(workflowReplyOf({ processingState: 'completed', data })).toEqual({
      reply: 'Đã ghi 2 thùng sữa.',
      followUps: ['Thêm nữa', 'Xong'],
    });
    expect(workflowReplyOf({ processingState: 'review_required', data: { aiReply: 'Bao nhiêu thùng?' } }))
      .toEqual({ reply: 'Bao nhiêu thùng?' });
    expect(workflowReplyOf({ processingState: 'remote_error', data })).toEqual({});
    expect(workflowReplyOf({ processingState: 'completed', data: { aiReply: '   ' } })).toEqual({});
    expect(workflowReplyOf({ processingState: 'local', data })).toEqual({});
  });

  test('cuts a very long reply', () => {
    const { reply } = workflowReplyOf({ processingState: 'accepted', data: { aiReply: 'a'.repeat(5000) } });
    expect(reply).toHaveLength(REPLY_MAX_LENGTH);
  });
});

test('a send keeps the reply in the journal, even when the task hides replies', async () => {
  globalThis.fetch = respond({ status: 'SUCCESS', eventId: 'event', aiReply: 'Đã lưu.', suggestions: ['Xem lại'] });
  await dispatchTrackedTask(make, task, { eventId: 'event', note: 'sữa' });
  expect((await dispatchHistory.read())[0]).toMatchObject({
    eventId: 'event',
    processingState: 'completed',
    reply: 'Đã lưu.',
    followUps: ['Xem lại'],
  });
});

test('journal entries written before replies were kept still load', async () => {
  const old = { eventId: 'old', taskName: 'Old', destination: 'Make', timestamp: now, processingState: 'completed', httpStatus: 200 };
  await AsyncStorage.setItem('@evesense_dispatch_history_v1', JSON.stringify([old]));
  expect(await dispatchHistory.read()).toEqual([old]);
});

async function queueOne(eventId = 'event-1') {
  await offlineQueue.enqueue(task, { eventId, note: 'Chìa khóa', routingMode: 'edge_local' }, { localOnly: true });
  return (await offlineQueue.getQueue())[0];
}

test('a background resend records the reply in the journal', async () => {
  globalThis.fetch = respond({ status: 'SUCCESS', eventId: 'event-1', aiReply: 'Đã nhận chìa khóa.' });
  const outcome = await resendQueuedEvent(await queueOne(), [task], [make], 'auto');
  expect(outcome.status).toBe('sent');
  expect((await dispatchHistory.read())[0]).toMatchObject({ eventId: 'event-1', reply: 'Đã nhận chìa khóa.' });
});

test('a background resend that asks for a choice lands under "awaiting confirmation"', async () => {
  globalThis.fetch = respond({
    action: 'confirm',
    title: 'Duyệt chi?',
    callback_url: 'https://example.com/callback',
    options: [{ id: 'yes', label: 'Duyệt' }, { id: 'no', label: 'Bỏ' }],
  });
  const outcome = await resendQueuedEvent(await queueOne(), [task], [make], 'auto');
  expect(outcome.status).toBe('sent');
  expect(await hitlStore.pending()).toEqual([
    expect.objectContaining({ eventId: 'event-1', status: 'awaiting', request: expect.objectContaining({ title: 'Duyệt chi?' }) }),
  ]);
  expect(await offlineQueue.getQueue()).toHaveLength(0);
});

test('a resend the workflow keeps for review counts as delivered, never sent twice', async () => {
  const fetchMock = respond({ status: 'REVIEW_REQUIRED', aiReply: 'Thiếu số lượng.' });
  globalThis.fetch = fetchMock;
  const outcome = await resendQueuedEvent(await queueOne(), [task], [make], 'auto');
  expect(outcome.status).toBe('sent');
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  expect((await dispatchHistory.read())[0]).toMatchObject({ processingState: 'review_required', reply: 'Thiếu số lượng.' });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
