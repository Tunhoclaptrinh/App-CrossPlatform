import AsyncStorage from '@react-native-async-storage/async-storage';
import { dispatchHistory, dispatchTrackedTask, onHistoryChanged } from '@/services/evesense/dispatchHistory';
import { classifyCloudResponse } from '@/services/evesense/deliveryStatus';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const originalFetch = globalThis.fetch;
const connection: AutomationConnection = { id: 'make', name: 'My Make', provider: 'make', webhookUrl: 'https://example.com/private-hook', authHeaderValue: 'secret-key', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
const task: QuickTask = { id: 'task', name: 'Inventory', templateId: 'inventory', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
beforeEach(async () => { jest.restoreAllMocks(); await AsyncStorage.clear(); });
afterEach(() => { globalThis.fetch = originalFetch; });

test.each([
  [null, 'accepted'],
  [{ status: 'SUCCESS', aiReply: 'done' }, 'accepted'],
  [{ status: 'SUCCESS', eventId: 'event' }, 'completed'],
  [{ status: 'COMPLETED', eventId: 'event' }, 'completed'],
  [{ status: 'SUCCESS', eventId: 'other' }, 'unknown'],
  [{ status: 'REVIEW_REQUIRED' }, 'review_required'],
  [{ status: 'FAILED' }, 'remote_error'],
  [{ status: 'PROCESSING', eventId: 'event' }, 'accepted'],
])('correlates cloud response %p as %s', (response, expected) => {
  expect(classifyCloudResponse(response, 'event')).toBe(expected);
});

test('records receipt rather than business completion for plain HTTP 200 without storing content or credentials', async () => {
  const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new Error('plain Accepted'); } });
  globalThis.fetch = fetchMock;
  const result = await dispatchTrackedTask(connection, task, { eventId: 'event', note: 'private transcript' });
  expect(result).toMatchObject({ success: true, processingState: 'accepted', historySaved: true });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  const history = await dispatchHistory.read();
  expect(history[0]).toMatchObject({ eventId: 'event', processingState: 'accepted', httpStatus: 200 });
  const stored = JSON.stringify(history);
  for (const secret of ['private transcript', 'private-hook', 'secret-key', 'geminiParts']) expect(stored).not.toContain(secret);
});

test('handles HTTP 200 with a business error as an error, never completion', async () => {
  globalThis.fetch = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'ERROR', eventId: 'event' }) });
  const result = await dispatchTrackedTask(connection, task, { eventId: 'event', note: 'test' });
  expect(result).toMatchObject({ success: false, processingState: 'remote_error' });
  expect((await dispatchHistory.read())[0].processingState).toBe('remote_error');
});

test('does not retry delivery or report failure when only saving history fails', async () => {
  const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'SUCCESS', eventId: 'event' }) });
  globalThis.fetch = fetchMock;
  // Fail only the history journal write (the outbox write-ahead must still work).
  const setItem = jest.mocked(AsyncStorage.setItem);
  const realSetItem = setItem.getMockImplementation()!;
  setItem.mockImplementation((key: string, value: string) =>
    key === '@evesense_dispatch_history_v1' ? Promise.reject(new Error('disk full')) : realSetItem(key, value),
  );
  const result = await dispatchTrackedTask(connection, task, { eventId: 'event', note: 'test' });
  setItem.mockImplementation(realSetItem);
  expect(result).toMatchObject({ success: true, processingState: 'completed', historySaved: false });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('preserves an unreadable journal instead of replacing it with one new entry', async () => {
  const raw = '{broken';
  await AsyncStorage.setItem('@evesense_dispatch_history_v1', raw);
  await expect(dispatchHistory.record({ eventId: 'new', taskName: 'test', destination: 'Make', timestamp: new Date().toISOString(), processingState: 'accepted' })).rejects.toThrow();
  expect(await AsyncStorage.getItem('@evesense_dispatch_history_v1')).toBe(raw);
});

test('serializes concurrent journal writes and updates the same correlation ID without duplicates', async () => {
  const entry = { taskName: 'test', destination: 'Make', timestamp: new Date().toISOString(), processingState: 'accepted' as const };
  await Promise.all(Array.from({ length: 8 }, (_, index) => dispatchHistory.record({ ...entry, eventId: `event-${index}` })));
  await dispatchHistory.record({ ...entry, eventId: 'event-0', processingState: 'completed' });
  const entries = await dispatchHistory.read();
  expect(entries).toHaveLength(8);
  expect(entries[0]).toMatchObject({ eventId: 'event-0', processingState: 'completed' });
});

test('announces journal writes and clears so Activity refreshes after a background resend', async () => {
  const listener = jest.fn();
  const unsubscribe = onHistoryChanged(listener);
  await dispatchHistory.record({ eventId: 'evt', taskName: 'Inventory', destination: 'Make', timestamp: new Date().toISOString(), processingState: 'accepted' });
  expect(listener).toHaveBeenCalledTimes(1);
  await dispatchHistory.clear();
  expect(listener).toHaveBeenCalledTimes(2);
  unsubscribe();
  await dispatchHistory.record({ eventId: 'evt2', taskName: 'Inventory', destination: 'Make', timestamp: new Date().toISOString(), processingState: 'accepted' });
  expect(listener).toHaveBeenCalledTimes(2);
});
