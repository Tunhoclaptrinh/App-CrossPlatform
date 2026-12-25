import AsyncStorage from '@react-native-async-storage/async-storage';
import { offlineQueue } from '@/services/evesense/offlineQueue';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import {
  pickResendConnection,
  resendAllQueued,
  resendQueuedEvent,
} from '@/services/evesense/queueSync';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const now = new Date().toISOString();
const make: AutomationConnection = { id: 'make', name: 'My Make', provider: 'make', webhookUrl: 'https://example.com/hook', createdAt: now, updatedAt: now };
const n8n: AutomationConnection = { id: 'n8n', name: 'My n8n', provider: 'n8n', webhookUrl: 'https://example.com/n8n', createdAt: now, updatedAt: now };
const device: AutomationConnection = { id: 'device', name: 'Device', provider: 'device', webhookUrl: '', createdAt: now, updatedAt: now };
const task: QuickTask = { id: 'task', name: 'Inventory', templateId: 'inventory', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: now, updatedAt: now };

const originalFetch = globalThis.fetch;
beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
});
afterEach(() => {
  globalThis.fetch = originalFetch;
});

async function queueOne(note = 'Chìa khóa ở ngăn kéo', eventId = 'event-1') {
  await offlineQueue.enqueue(task, { eventId, note, routingMode: 'edge_local' }, { localOnly: true });
  return (await offlineQueue.getQueue())[0];
}

test('picks the task connection first, then Make, then any cloud, never the device', () => {
  expect(pickResendConnection([device, n8n, make], { ...task, connectionId: 'n8n' })?.id).toBe('n8n');
  expect(pickResendConnection([device, n8n, make], task)?.id).toBe('make');
  expect(pickResendConnection([device, n8n], { ...task, connectionId: 'device' })?.id).toBe('n8n');
  expect(pickResendConnection([device], task)).toBeUndefined();
});

test('a successful resend sends with hybrid routing, records history and clears the item', async () => {
  const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'SUCCESS', eventId: 'event-1' }) });
  globalThis.fetch = fetchMock;
  const item = await queueOne();
  const outcome = await resendQueuedEvent(item, [task], [make]);
  expect(outcome.status).toBe('sent');
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({ eventId: 'event-1', routingMode: 'hybrid_auto' });
  expect(await offlineQueue.getQueue()).toHaveLength(0);
  expect((await dispatchHistory.read())[0]).toMatchObject({ eventId: 'event-1', processingState: 'completed' });
});

test('a failed resend keeps exactly one copy, marks it failed and counts the attempt', async () => {
  globalThis.fetch = jest.fn().mockRejectedValue(new Error('offline'));
  const item = await queueOne();
  const outcome = await resendQueuedEvent(item, [task], [make]);
  expect(outcome.status).toBe('failed');
  const queue = await offlineQueue.getQueue();
  expect(queue).toHaveLength(1);
  expect(queue[0]).toMatchObject({ id: item.id, status: 'failed', retryCount: 1 });
});

test('without a cloud connection nothing is sent and the item stays', async () => {
  const fetchMock = jest.fn();
  globalThis.fetch = fetchMock;
  const item = await queueOne();
  expect((await resendQueuedEvent(item, [task], [device])).status).toBe('noConnection');
  expect(fetchMock).not.toHaveBeenCalled();
  expect(await offlineQueue.getQueue()).toHaveLength(1);
});

test('keeps a queued capture when its chosen destination was removed, even with a personal connection', async () => {
  const fetchMock = jest.fn();
  globalThis.fetch = fetchMock;
  await offlineQueue.enqueue(task, { eventId: 'removed-destination', data: { connectionId: 'old-gateway' } }, { fallbackOffline: true });
  const [item] = await offlineQueue.getQueue();
  expect((await resendQueuedEvent(item, [task], [make])).status).toBe('noConnection');
  expect(fetchMock).not.toHaveBeenCalled();
  expect(await offlineQueue.getQueue()).toHaveLength(1);
});

test('an ad-hoc Home capture (task not in the list) resends with its saved name', async () => {
  const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ status: 'SUCCESS', eventId: 'event-1' }) });
  globalThis.fetch = fetchMock;
  const item = await queueOne();
  const outcome = await resendQueuedEvent(item, [], [make]);
  expect(outcome.status).toBe('sent');
  expect((await dispatchHistory.read())[0]).toMatchObject({ eventId: 'event-1', taskName: 'Inventory' });
  expect(await offlineQueue.getQueue()).toHaveLength(0);
});

test('resend all reports sent and failed counts in order', async () => {
  globalThis.fetch = jest
    .fn()
    .mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ status: 'SUCCESS', eventId: 'b' }) })
    .mockRejectedValueOnce(new Error('offline'));
  await queueOne('first', 'a');
  await queueOne('second', 'b');
  const items = await offlineQueue.getQueue();
  expect(await resendAllQueued(items, [task], [make])).toEqual({ sent: 1, failed: 1, skipped: 0 });
  const left = await offlineQueue.getQueue();
  expect(left.map(item => item.id)).toEqual(['a']);
});

test('remove deletes one capture permanently and leaves the others', async () => {
  await queueOne('first', 'a');
  await queueOne('second', 'b');
  await offlineQueue.remove('a');
  expect((await offlineQueue.getQueue()).map(item => item.id)).toEqual(['b']);
});

describe('write-ahead outbox and automatic retries (SRS FR-TXN-03/05/07)', () => {
  const { dispatchTaskEvent, MAX_AUTO_ATTEMPTS } = require('@/services/evesense/dispatcher');
  const { runDueDeliveries } = require('@/services/evesense/queueSync');
  const ok = (eventId: string) => ({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ status: 'SUCCESS', eventId }) });
  const http = (status: number, retryAfter?: string) => ({
    ok: false,
    status,
    statusText: 'x',
    headers: { get: (name: string) => (name === 'Retry-After' ? retryAfter ?? null : null) },
    json: async () => ({}),
  });

  test('a send is in the outbox while in flight and leaves it on 2xx', async () => {
    let seenDuringSend: unknown[] = [];
    globalThis.fetch = jest.fn(async () => {
      seenDuringSend = await offlineQueue.getQueue();
      return ok('w1');
    }) as unknown as typeof fetch;
    const result = await dispatchTaskEvent(make, task, { eventId: 'w1', note: 'x' });
    expect(result.success).toBe(true);
    expect(seenDuringSend).toHaveLength(1);
    expect(seenDuringSend[0]).toMatchObject({ id: 'w1', status: 'syncing' });
    expect(await offlineQueue.getQueue()).toHaveLength(0);
  });

  test('503 with Retry-After schedules a retry; 400 waits for a manual resend', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(http(503, '120')) as unknown as typeof fetch;
    const before = Date.now();
    await dispatchTaskEvent(make, task, { eventId: 'r1', note: 'x' });
    const [retry] = await offlineQueue.getQueue();
    expect(retry).toMatchObject({ id: 'r1', status: 'pending', lastHttpStatus: 503 });
    expect(Date.parse(retry.nextAttemptAt!) - before).toBeGreaterThanOrEqual(119_000);
    globalThis.fetch = jest.fn().mockResolvedValue(http(400)) as unknown as typeof fetch;
    await dispatchTaskEvent(make, task, { eventId: 'r2', note: 'y' });
    expect((await offlineQueue.getQueue()).find(item => item.id === 'r2')).toMatchObject({ status: 'failed', lastHttpStatus: 400 });
  });

  test('due items go out oldest first; not-yet-due and on-device items stay', async () => {
    const sent: string[] = [];
    globalThis.fetch = jest.fn(async (_url: string, init: { body: string }) => {
      const id = JSON.parse(init.body).eventId;
      sent.push(id);
      return ok(id);
    }) as unknown as typeof fetch;
    const past = new Date(Date.now() - 1000).toISOString();
    const future = new Date(Date.now() + 60_000).toISOString();
    await offlineQueue.enqueue(task, { eventId: 'old', note: 'a' }, { fallbackOffline: true }, { nextAttemptAt: past });
    await offlineQueue.enqueue(task, { eventId: 'new', note: 'b' }, { fallbackOffline: true }, { nextAttemptAt: past });
    await offlineQueue.enqueue(task, { eventId: 'later', note: 'c' }, { fallbackOffline: true }, { nextAttemptAt: future });
    await offlineQueue.enqueue(task, { eventId: 'local', note: 'd' }, { localOnly: true });
    const result = await runDueDeliveries([task], [make]);
    expect(sent).toEqual(['old', 'new']);
    expect(result).toMatchObject({ attempted: 2, sent: 2 });
    expect(result.nextDueAt).toBe(Date.parse(future));
    expect((await offlineQueue.getQueue()).map(item => item.id).sort()).toEqual(['later', 'local']);
  });

  test('retryable failures back off and stop after the automatic limit', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    await offlineQueue.enqueue(task, { eventId: 'n1', note: 'a' }, { fallbackOffline: true }, { nextAttemptAt: new Date(0).toISOString() });
    for (let attempt = 1; attempt <= MAX_AUTO_ATTEMPTS; attempt += 1) {
      await runDueDeliveries([task], [make], Date.parse((await offlineQueue.getQueue())[0].nextAttemptAt ?? new Date(0).toISOString()));
    }
    const [item] = await offlineQueue.getQueue();
    expect(item).toMatchObject({ status: 'failed', autoAttempts: MAX_AUTO_ATTEMPTS });
    expect(await offlineQueue.getQueue()).toHaveLength(1);
  });

  test('an item stuck in "syncing" after a crash is put back in line', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue(ok('s1')) as unknown as typeof fetch;
    await offlineQueue.enqueue(task, { eventId: 's1', note: 'a' }, { fallbackOffline: true }, { status: 'syncing' });
    const later = Date.now() + 5 * 60 * 1000;
    const result = await runDueDeliveries([task], [make], later);
    expect(result.sent).toBe(1);
    expect(await offlineQueue.getQueue()).toHaveLength(0);
  });
});
