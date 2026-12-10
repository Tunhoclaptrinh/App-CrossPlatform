import AsyncStorage from '@react-native-async-storage/async-storage';
import { detectLocalIntent } from '@/services/ai/localParser';
import {
  resolveIntent,
  dispatchTaskEvent,
  offlineQueue,
  parseImageDataUri,
} from '@/services/evesense';
import { useAppStore } from '@/hooks/useAppStore';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const imageBase64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
const imageUri = `data:image/png;base64,${imageBase64}`;
const connection: AutomationConnection = {
  id: 'make-central',
  name: 'Central router',
  provider: 'make',
  webhookUrl: 'https://example.com/router',
  createdAt: '2026-11-03T00:00:00Z',
  updatedAt: '2026-11-03T00:00:00Z',
};
const task: QuickTask = {
  id: 'capture-1',
  name: 'Auto detect',
  templateId: 'expense',
  templateVersion: 1,
  pinned: false,
  reviewBeforeRun: true,
  includeNote: true,
  feedbackEnabled: true,
  createdAt: '2026-11-03T00:00:00Z',
  updatedAt: '2026-11-03T00:00:00Z',
};
const originalFetch = globalThis.fetch;
let fetchMock: jest.Mock;
beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  await useAppStore.setState({
    routingMode: 'hybrid_auto',
    storeHydrationStatus: 'ready',
    quickTasks: [],
    connections: [],
  });
  fetchMock = jest
    .fn()
    .mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ status: 'SUCCESS', aiReply: 'Saved' }),
    });
  globalThis.fetch = fetchMock;
});
afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
});

test.each([
  ['Lưu hóa đơn Highlands Coffee 65k', 'expense'],
  ['ghi nho do: chia khoa cat trong ngan keo', 'inventory'],
  ['Thêm lịch hẹn ngày mai', 'calendar'],
  ['Báo sự cố máy bơm bị hỏng', 'incident'],
  ['Save this lunch receipt', 'expense'],
  ['Remember where my keys are stored in the drawer', 'inventory'],
  ['Schedule a meeting tomorrow', 'calendar'],
  ['Report a broken pump', 'incident'],
])('classifies real Vietnamese/English input: %s', (text, intent) => {
  expect(detectLocalIntent(text)).toMatchObject({ intent, confidence: 0.94 });
});

test.each([
  '',
  'ngày mai 9 giờ',
  'Xin chào',
  'Lưu hóa đơn và thêm lịch hẹn',
  'Không phải hóa đơn',
  'This is not a receipt',
])('leaves ambiguous or negated input for review: %s', text => {
  expect(detectLocalIntent(text).intent).toBe('auto');
});

test('Cloud bypasses the local classifier and manual selection stays locked', () => {
  expect(resolveIntent('cloud_ai', 'auto', 'Hóa đơn 65000 đồng').intent).toBe(
    'auto',
  );
  expect(
    resolveIntent('hybrid_auto', 'inventory', 'Hóa đơn 65000 đồng'),
  ).toMatchObject({ intent: 'inventory', confidence: 1 });
});

test('sends real image bytes, transcript, routing metadata and a stable event ID', async () => {
  const result = await dispatchTaskEvent(connection, task, {
    eventId: 'event-1',
    routingMode: 'hybrid_auto',
    note: 'Lưu hóa đơn 65000 đồng',
    imageUri,
  });
  expect(result).toMatchObject({ success: true, delivery: 'remote' });
  const [, options] = fetchMock.mock.calls[0];
  const body = JSON.parse(options.body);
  expect(options.headers['x-evesense-event-id']).toBe('event-1');
  expect(body).toMatchObject({
    eventId: 'event-1',
    routingMode: 'hybrid_auto',
    inferredIntent: 'expense',
    hasImage: true,
    image: { base64: imageBase64, mimeType: 'image/png' },
    voice: { transcript: 'Lưu hóa đơn 65000 đồng' },
  });
  expect(body.geminiParts[1]).toEqual({
    inlineData: { mimeType: 'image/png', data: imageBase64 },
  });
  expect(options.body).not.toContain('file://');
  expect(body.sensorContext).not.toHaveProperty('batteryLevel');
});

test('silent image-only requests and Cloud-only transcripts use auto', async () => {
  await dispatchTaskEvent(connection, task, {
    imageUri,
    routingMode: 'hybrid_auto',
  });
  expect(JSON.parse(fetchMock.mock.calls[0][1].body).inferredIntent).toBe(
    'auto',
  );
  await dispatchTaskEvent(connection, task, {
    note: 'Hóa đơn 65k',
    routingMode: 'cloud_ai',
  });
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).inferredIntent).toBe(
    'auto',
  );
});

test('Edge never calls the network even with a configured webhook', async () => {
  const result = await dispatchTaskEvent(connection, task, {
    routingMode: 'edge_local',
    note: 'Hóa đơn 65k',
    imageUri,
  });
  expect(result).toMatchObject({ success: true, delivery: 'local' });
  expect(fetchMock).not.toHaveBeenCalled();
  expect(await offlineQueue.getQueue()).toEqual([
    expect.objectContaining({
      localResult: expect.objectContaining({
        localOnly: true,
        inferredIntent: 'expense',
        totalAmount: 65000,
      }),
      payload: expect.objectContaining({
        imageBase64,
        routingMode: 'edge_local',
      }),
    }),
  ]);
});

test('Cloud requires a remote connection, while Hybrid can save locally', async () => {
  expect(
    (
      await dispatchTaskEvent(undefined, task, {
        routingMode: 'cloud_ai',
        note: 'Hello',
      })
    ).success,
  ).toBe(false);
  expect(
    (
      await dispatchTaskEvent(undefined, task, {
        routingMode: 'hybrid_auto',
        note: 'Hello',
      })
    ).delivery,
  ).toBe('local');
  expect(fetchMock).not.toHaveBeenCalled();
});

test('a local file path cannot masquerade as an uploaded image', async () => {
  const result = await dispatchTaskEvent(connection, task, {
    imageUri: 'file:///fake.jpg',
  });
  expect(result.success).toBe(false);
  expect(fetchMock).not.toHaveBeenCalled();
  expect(parseImageDataUri('data:image/png;base64,AAAA')).toBeUndefined();
  expect(parseImageDataUri(imageUri)?.base64).toBe(imageBase64);
});

test('a review response keeps the capture editable instead of claiming completion', async () => {
  fetchMock.mockResolvedValueOnce({
    ok: true,
    status: 200,
    json: async () => ({ status: 'REVIEW_REQUIRED', aiReply: 'Which date?' }),
  });
  expect(
    await dispatchTaskEvent(connection, task, { note: 'Schedule a meeting' }),
  ).toMatchObject({
    success: false,
    delivery: 'remote',
    data: { aiReply: 'Which date?' },
  });
});

test('network failure queues the actual draft and reports a failed queue write honestly', async () => {
  fetchMock.mockRejectedValue(new Error('Offline'));
  const queued = await dispatchTaskEvent(connection, task, {
    eventId: 'keep-id',
    note: 'Ghi nhớ đồ',
    imageUri,
  });
  expect(queued).toMatchObject({ success: false, delivery: 'queued' });
  expect((await offlineQueue.getQueue())[0].payload).toMatchObject({
    eventId: 'keep-id',
    imageBase64,
  });
  jest
    .mocked(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('Disk full'));
  const failed = await dispatchTaskEvent(connection, task, {
    note: 'Ghi nhớ đồ',
  });
  expect(failed.success).toBe(false);
  expect(failed.delivery).toBeUndefined();
  expect(failed.message).toContain('Chưa lưu được');
});

test('serializes offline writes and preserves corrupt or unreadable saved data', async () => {
  await Promise.all([
    offlineQueue.enqueue(task, { note: 'first' }),
    offlineQueue.enqueue(task, { note: 'second' }),
  ]);
  expect(await offlineQueue.getQueue()).toHaveLength(2);
  const key = '@evesense_offline_queue_v1';
  await AsyncStorage.setItem(key, '{broken');
  const writes = jest.mocked(AsyncStorage.setItem).mock.calls.length;
  await expect(offlineQueue.enqueue(task, { note: 'third' })).rejects.toThrow();
  expect(jest.mocked(AsyncStorage.setItem).mock.calls).toHaveLength(writes);
  expect(await AsyncStorage.getItem(key)).toBe('{broken');
});

test('persists routing mode and rolls back a failed save', async () => {
  await useAppStore.getState().setRoutingMode('edge_local');
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().routingMode).toBe('edge_local');
  jest
    .mocked(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('Disk full'));
  await expect(
    useAppStore.getState().setRoutingMode('cloud_ai'),
  ).rejects.toMatchObject({ code: 'storageUnavailable' });
  expect(useAppStore.getState().routingMode).toBe('edge_local');
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().routingMode).toBe('edge_local');
});

test('old settings without a routing mode migrate to Hybrid and invalid modes block hydration', async () => {
  await useAppStore.getState().setRoutingMode('edge_local');
  await AsyncStorage.setItem(
    '@app/unified_store',
    JSON.stringify({ version: 1, state: { language: 'en' } }),
  );
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({
    routingMode: 'hybrid_auto',
    language: 'en',
    storeHydrationStatus: 'ready',
  });
  const raw = JSON.stringify({ version: 1, state: { routingMode: 'invalid' } });
  await AsyncStorage.setItem('@app/unified_store', raw);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().storeHydrationStatus).toBe('error');
  expect(await AsyncStorage.getItem('@app/unified_store')).toBe(raw);
});


test('sends audio/PDF bytes and Gemini parts without local cache paths', async () => {
  const file = { id: 'pdf', name: 'receipt.pdf', mimeType: 'application/pdf' as const, byteLength: 9, base64: 'JVBERi0xLjQK', uri: 'file:///private/cache/receipt.pdf', ownedCachePath: '/private/cache/receipt.pdf' };
  await dispatchTaskEvent(connection, task, { files: [file], routingMode: 'cloud_ai' });
  const body = JSON.parse(fetchMock.mock.calls[0][1].body);
  expect(body.files[0]).toMatchObject({ name: 'receipt.pdf', base64: file.base64, byteLength: 9 });
  expect(body.geminiParts[1]).toEqual({ inlineData: { mimeType: 'application/pdf', data: file.base64 } });
  expect(JSON.stringify(body)).not.toContain('/private/cache');
});
test('blocks oversized serialized webhook requests before any fetch', async () => {
  const file = { id: 'audio', name: 'audio.m4a', mimeType: 'audio/mp4' as const, byteLength: 2097150, base64: 'AAAA'.repeat(699050) };
  const result = await dispatchTaskEvent(connection, task, { files: [file] });
  expect(result.success).toBe(false);
  expect(result.message).toContain('5 MB');
  expect(fetchMock).not.toHaveBeenCalled();
});
