import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import {
  OUTBOX_CHANGED_EVENT,
  offlineQueue,
  onOutboxChanged,
  wasSendAttempted,
  type QueuedOfflineEvent,
} from '@/services/evesense/offlineQueue';
import type { QuickTask } from '@/types/evesense';

const mockFiles = new Map<string, unknown>();
let mockFileCount = 0;
const mockWrite = jest.fn(async (payload: unknown) => {
  const name = `payload-${++mockFileCount}.json`;
  mockFiles.set(name, payload);
  return name;
});
const mockRemove = jest.fn(async (name: string) => {
  mockFiles.delete(name);
});
jest.mock('@/services/evesense/offlinePayloadArchive', () => ({
  offlinePayloadArchive: {
    write: (payload: unknown) => mockWrite(payload),
    read: async (name: string) => mockFiles.get(name),
    remove: (name: string) => mockRemove(name),
  },
}));

const KEY = '@evesense_offline_queue_v1';
const task = { id: 'task-1', name: 'Expenses', templateId: 'expense' } as QuickTask;
const payload = (eventId: string, extra: Record<string, unknown> = {}) => ({ eventId, note: 'Lunch 50k', transcript: 'Lunch 50k', ...extra }) as never;
const stored = async (): Promise<QueuedOfflineEvent[]> => JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
const big = () => 'x'.repeat(17 * 1024);

beforeEach(async () => {
  await AsyncStorage.clear();
  mockFiles.clear();
  mockFileCount = 0;
  jest.clearAllMocks();
  ['a', 'b', 'c'].forEach(id => offlineQueue.release(id));
});

describe('wasSendAttempted', () => {
  const item = (extra: Partial<QueuedOfflineEvent>) => ({ retryCount: 0, ...extra }) as QueuedOfflineEvent;

  it('is false for a fresh capture', () => {
    expect(wasSendAttempted(item({}))).toBe(false);
  });

  it.each([
    [{ retryCount: 1 }],
    [{ autoAttempts: 1 }],
    [{ lastHttpStatus: 500 }],
    [{ lastError: 'timeout' }],
    [{ localResult: { fallbackOffline: true } }],
  ])('is true after %j', extra => {
    expect(wasSendAttempted(item(extra))).toBe(true);
  });
});

describe('change events', () => {
  it('lets screens subscribe and unsubscribe', async () => {
    const listener = jest.fn();
    const stop = onOutboxChanged(listener);
    await offlineQueue.enqueue(task, payload('a'));
    expect(listener).toHaveBeenCalledTimes(1);
    stop();
    DeviceEventEmitter.emit(OUTBOX_CHANGED_EVENT);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe('enqueue', () => {
  it('stores a capture with its task, newest first', async () => {
    await offlineQueue.enqueue(task, payload('a'));
    await offlineQueue.enqueue(task, payload('b'), { localOnly: true }, { status: 'failed', nextAttemptAt: '2026-12-21T00:00:00Z' });
    const queue = await offlineQueue.getQueue();
    expect(queue.map(item => item.id)).toEqual(['b', 'a']);
    expect(queue[0]).toMatchObject({ taskId: 'task-1', taskName: 'Expenses', templateId: 'expense', status: 'failed', retryCount: 0, localResult: { localOnly: true }, nextAttemptAt: '2026-12-21T00:00:00Z' });
  });

  it('makes up an id when the capture has none', async () => {
    const item = await offlineQueue.enqueue(task, { note: 'x' } as never);
    expect(item.id).toMatch(/^queue-\d+-[a-z0-9]+$/);
  });

  it('replaces a capture with the same event id and keeps its retry count', async () => {
    await offlineQueue.enqueue(task, payload('a'));
    await offlineQueue.recordFailure('a');
    await offlineQueue.enqueue(task, payload('a', { note: 'Dinner' }));
    const queue = await offlineQueue.getQueue();
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({ retryCount: 1, payload: { note: 'Dinner' } });
  });

  it('refuses a 51st capture without touching the others', async () => {
    const full = Array.from({ length: 50 }, (_, i) => ({ id: `q${i}`, taskId: 't', taskName: 't', templateId: 'x', payload: {}, queuedAt: 'now', retryCount: 0, status: 'pending' }));
    await AsyncStorage.setItem(KEY, JSON.stringify(full));
    await expect(offlineQueue.enqueue(task, payload('new'))).rejects.toThrow();
    expect(await stored()).toHaveLength(50);
  });

  it('moves a large body to a file', async () => {
    await offlineQueue.enqueue(task, payload('a', { note: big() }));
    const [raw] = await stored();
    expect(raw.payload).toEqual({});
    expect(raw.payloadFile).toBe('payload-1.json');
    const [full] = await offlineQueue.getQueue();
    expect((full.payload as { note: string }).note).toHaveLength(17 * 1024);
  });

  it('removes the old file when a large capture is replaced', async () => {
    await offlineQueue.enqueue(task, payload('a', { note: big() }));
    await offlineQueue.enqueue(task, payload('a'));
    expect(mockRemove).toHaveBeenCalledWith('payload-1.json');
  });

  it('cleans up the new file when saving fails', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    await expect(offlineQueue.enqueue(task, payload('a', { note: big() }))).rejects.toThrow('disk full');
    expect(mockRemove).toHaveBeenCalledWith('payload-1.json');
  });

  it('refuses to grow the index past its limit', async () => {
    const heavy = Array.from({ length: 10 }, (_, i) => ({ id: `q${i}`, taskId: 't', taskName: 't', templateId: 'x', payload: { note: 'y'.repeat(110 * 1024) }, queuedAt: 'now', retryCount: 0, status: 'pending' }));
    await AsyncStorage.setItem(KEY, JSON.stringify(heavy));
    await expect(offlineQueue.enqueue(task, payload('a'))).rejects.toThrow();
    expect(await stored()).toHaveLength(10);
  });
});

describe('reading', () => {
  it('is empty at first', async () => {
    expect(await offlineQueue.getQueue()).toEqual([]);
  });

  it.each([
    ['not JSON', '{'],
    ['not a list', '{"a":1}'],
    ['an entry without a payload', '[{"id":"a","taskId":"t","taskName":"t","templateId":"x","queuedAt":"now","retryCount":0,"status":"pending"}]'],
    ['an unknown status', '[{"id":"a","taskId":"t","taskName":"t","templateId":"x","queuedAt":"now","retryCount":0,"status":"lost","payload":{}}]'],
  ])('refuses %s and keeps it', async (_label, raw) => {
    await AsyncStorage.setItem(KEY, raw);
    await expect(offlineQueue.getQueue()).rejects.toThrow();
    expect(await AsyncStorage.getItem(KEY)).toBe(raw);
  });
});

describe('sending', () => {
  it('claims an item once and marks it syncing', async () => {
    await offlineQueue.enqueue(task, payload('a'));
    const claimed = await offlineQueue.claim('a');
    expect(claimed).toMatchObject({ id: 'a', status: 'pending' });
    expect((await stored())[0].status).toBe('syncing');
    expect(offlineQueue.isSending('a')).toBe(true);
    expect(await offlineQueue.claim('a')).toBeUndefined();
    offlineQueue.release('a');
    expect(offlineQueue.isSending('a')).toBe(false);
  });

  it('cannot claim a deleted item', async () => {
    expect(await offlineQueue.claim('ghost')).toBeUndefined();
  });

  it('records failures and successes', async () => {
    await offlineQueue.enqueue(task, payload('a'));
    await offlineQueue.recordFailure('a');
    await offlineQueue.recordFailure('a');
    expect((await stored())[0]).toMatchObject({ status: 'failed', retryCount: 2 });
    await offlineQueue.markSynced('a');
    expect((await stored())[0].status).toBe('synced');
  });

  it('updates the schedule of one item', async () => {
    await offlineQueue.enqueue(task, payload('a'));
    await offlineQueue.enqueue(task, payload('b'));
    await offlineQueue.update('a', { autoAttempts: 2, lastHttpStatus: 503, nextAttemptAt: 'later' });
    const queue = await stored();
    expect(queue.find(item => item.id === 'a')).toMatchObject({ autoAttempts: 2, lastHttpStatus: 503, nextAttemptAt: 'later' });
    expect(queue.find(item => item.id === 'b')!.autoAttempts).toBeUndefined();
  });

  it('ignores an update for a missing item', async () => {
    const listener = jest.fn();
    const stop = onOutboxChanged(listener);
    await offlineQueue.update('ghost', { status: 'failed' });
    expect(listener).not.toHaveBeenCalled();
    stop();
  });
});

describe('editing', () => {
  it('rewrites the text and conversation', async () => {
    await offlineQueue.enqueue(task, payload('a', { conversation: [{ id: 'old', role: 'user', text: 'old' }], capturedAt: 'then' }));
    expect(await offlineQueue.edit('a', { text: 'Taxi 80k' })).toBe('saved');
    const [item] = await offlineQueue.getQueue();
    expect(item.payload).toMatchObject({ note: 'Taxi 80k', transcript: 'Taxi 80k', conversation: [{ id: 'note', role: 'user', text: 'Taxi 80k', timestamp: 'then' }] });
  });

  it('empties the conversation when the text is cleared', async () => {
    await offlineQueue.enqueue(task, payload('a', { conversation: [{ id: 'old', role: 'user', text: 'old' }] }));
    await offlineQueue.edit('a', { text: '' });
    const [item] = await offlineQueue.getQueue();
    expect(item.payload.conversation).toEqual([]);
  });

  it('changes the category with full confidence', async () => {
    await offlineQueue.enqueue(task, payload('a', { inferredIntent: 'auto' }), { inferredIntent: 'auto', merchant: 'old' });
    await offlineQueue.edit('a', { intent: 'calendar' });
    const [item] = await offlineQueue.getQueue();
    expect(item.payload).toMatchObject({ inferredIntent: 'calendar', confidenceScore: 1 });
    expect(item.localResult).toEqual({ inferredIntent: 'calendar' });
  });

  it('re-reads the receipt for an expense', async () => {
    await offlineQueue.enqueue(task, payload('a', { inferredIntent: 'calendar' }), { inferredIntent: 'calendar', localOnly: true });
    await offlineQueue.edit('a', { intent: 'expense', text: 'Coffee 45k' });
    const [item] = await offlineQueue.getQueue();
    expect(item.localResult).toMatchObject({ localOnly: true, inferredIntent: 'expense' });
    expect(Object.keys(item.localResult!).length).toBeGreaterThan(2);
  });

  it('leaves the category alone when it did not change', async () => {
    await offlineQueue.enqueue(task, payload('a', { inferredIntent: 'expense', confidenceScore: 0.4 }));
    await offlineQueue.edit('a', { intent: 'expense' });
    const [item] = await offlineQueue.getQueue();
    expect(item.payload.confidenceScore).toBe(0.4);
  });

  it('sets and clears an amount', async () => {
    await offlineQueue.enqueue(task, payload('a', { data: { fields: { note: 'n' } } }));
    await offlineQueue.edit('a', { amount: '50000' });
    expect((await offlineQueue.getQueue())[0].payload.data).toEqual({ fields: { note: 'n', amount: '50000' } });
    await offlineQueue.edit('a', { amount: '' });
    expect((await offlineQueue.getQueue())[0].payload.data).toEqual({ fields: { note: 'n' } });
  });

  it('reports a missing item', async () => {
    expect(await offlineQueue.edit('ghost', { text: 'x' })).toBe('missing');
  });

  it('will not edit an item that is being sent', async () => {
    await offlineQueue.enqueue(task, payload('a'));
    await offlineQueue.claim('a');
    expect(await offlineQueue.edit('a', { text: 'x' })).toBe('busy');
  });

  it('moves a body that grew into a file, then removes the old file', async () => {
    await offlineQueue.enqueue(task, payload('a', { note: big() }));
    await offlineQueue.edit('a', { text: big() + 'more' });
    expect(mockWrite).toHaveBeenCalledTimes(2);
    expect(mockRemove).toHaveBeenCalledWith('payload-1.json');
    expect((await stored())[0].payloadFile).toBe('payload-2.json');
  });

  it('keeps the old file when saving the edit fails', async () => {
    await offlineQueue.enqueue(task, payload('a', { note: big() }));
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    await expect(offlineQueue.edit('a', { text: big() })).rejects.toThrow('disk full');
    expect(mockRemove).toHaveBeenCalledWith('payload-2.json');
    expect(mockRemove).not.toHaveBeenCalledWith('payload-1.json');
  });
});

describe('removing', () => {
  it('deletes one item and its file', async () => {
    await offlineQueue.enqueue(task, payload('a', { note: big() }));
    await offlineQueue.enqueue(task, payload('b'));
    await offlineQueue.remove('a');
    expect((await stored()).map(item => item.id)).toEqual(['b']);
    expect(mockRemove).toHaveBeenCalledWith('payload-1.json');
  });

  it('clears synced items only', async () => {
    await offlineQueue.enqueue(task, payload('a', { note: big() }));
    await offlineQueue.enqueue(task, payload('b'));
    await offlineQueue.markSynced('a');
    await offlineQueue.clearSynced();
    expect((await stored()).map(item => item.id)).toEqual(['b']);
    expect(mockRemove).toHaveBeenCalledWith('payload-1.json');
  });

  it('clears everything', async () => {
    await offlineQueue.enqueue(task, payload('a', { note: big() }));
    await offlineQueue.enqueue(task, payload('b'));
    await offlineQueue.clearAll();
    expect(await AsyncStorage.getItem(KEY)).toBeNull();
    expect(mockFiles.size).toBe(0);
  });

  it('runs writes one after another', async () => {
    await Promise.all([
      offlineQueue.enqueue(task, payload('a')),
      offlineQueue.enqueue(task, payload('b')),
      offlineQueue.enqueue(task, payload('c')),
    ]);
    expect((await stored()).map(item => item.id).sort()).toEqual(['a', 'b', 'c']);
  });
});
