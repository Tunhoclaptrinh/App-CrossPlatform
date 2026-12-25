import AsyncStorage from '@react-native-async-storage/async-storage';
import { classifyEndpoint } from '@/services/security';
import { dispatchTaskEvent, testConnectionPing } from '@/services/evesense/dispatcher';
import { offlineQueue } from '@/services/evesense/offlineQueue';
import { connectionHealth } from '@/services/evesense/connectionHealth';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import type { QueuedOfflineEvent } from '@/services/evesense/offlineQueue';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const now = new Date().toISOString();
const make: AutomationConnection = { id: 'make', name: 'My Make', provider: 'make', webhookUrl: 'https://example.com', createdAt: now, updatedAt: now };
const task: QuickTask = { id: 'task', name: 'Inventory', templateId: 'inventory', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: now, updatedAt: now };
const queued = (patch: Partial<QueuedOfflineEvent> = {}): QueuedOfflineEvent => ({
  id: 'q', taskId: 'task', taskName: 'Inventory', templateId: 'inventory', payload: {}, queuedAt: now, retryCount: 0, status: 'pending', localResult: { fallbackOffline: true }, ...patch,
});
const entry = (processingState: DispatchHistoryEntry['processingState'], timestamp: string): DispatchHistoryEntry => ({
  eventId: timestamp, taskName: 'x', destination: 'My Make', timestamp, processingState,
});

test('HTTPS everywhere; plain HTTP only for private hosts (FR-PRV-03)', () => {
  expect(classifyEndpoint('https://hook.eu1.make.com/abc')).toBe('https');
  for (const url of ['http://192.168.1.20:4000/x', 'http://10.0.2.2:4000', 'http://localhost:8787/hook', 'http://172.20.0.5', 'http://gateway.local/x']) {
    expect(classifyEndpoint(url)).toBe('lan-http');
  }
  for (const url of ['http://example.com/hook', 'http://172.32.0.1', 'http://8.8.8.8']) {
    expect(classifyEndpoint(url)).toBe('public-http');
  }
  expect(classifyEndpoint('ftp://example.com')).toBe('invalid');
  expect(classifyEndpoint('not a url')).toBe('invalid');
});

test('the host is read the way the native client sends it', () => {
  // React Native's URL reports the private address for these; the request goes elsewhere.
  for (const url of ['http://evil.com#@10.0.0.1', 'http://evil.com?x=@10.0.0.1', 'http://evil.com\\@10.0.0.1', 'http://192.168.1.1@evil.com/', 'http://010.0.0.1/', 'http://0xC0A80101/', 'http://10.0.0.1.evil.com']) {
    expect(classifyEndpoint(url)).toBe('public-http');
  }
  for (const url of ['HTTP://192.168.1.25:4000/x', 'http://[::1]:4000/', 'http://user:pw@10.0.0.5/hook', 'http://my-pc.local:4000']) {
    expect(classifyEndpoint(url)).toBe('lan-http');
  }
  for (const url of ['http:evil.com', 'http://', 'http://a b.com', 'http://%31%30.0.0.1', 'http://10.0.0.1:abc']) {
    expect(classifyEndpoint(url)).toBe('invalid');
  }
});

test('public HTTP is never requested; the content stays on the device', async () => {
  await AsyncStorage.clear();
  const request = jest.spyOn(globalThis, 'fetch');
  const open = { ...make, webhookUrl: 'http://evil.com#@10.0.0.1' };
  expect((await testConnectionPing(open)).success).toBe(false);
  const result = await dispatchTaskEvent(open, task, { transcript: 'note' });
  expect(result).toMatchObject({ success: false, delivery: 'queued' });
  expect((await offlineQueue.getQueue()).map(item => item.status)).toEqual(['failed']);
  expect(request).not.toHaveBeenCalled();
  request.mockRestore();
});

test('health light: amber when items wait, else the latest test or delivery decides', () => {
  const base = { connections: [make], tasks: [task], queue: [] as QueuedOfflineEvent[], history: [] as DispatchHistoryEntry[] };
  expect(connectionHealth(make, base).health).toBe('untested');
  expect(connectionHealth(make, { ...base, queue: [queued()] })).toEqual({ health: 'queued', waiting: 1 });
  expect(connectionHealth(make, { ...base, queue: [queued({ localResult: { localOnly: true } })] }).health).toBe('untested');
  const tested = { ...make, lastTestedAt: '2026-11-29T10:00:00.000Z', lastTestStatus: 'success' as const };
  expect(connectionHealth(tested, base).health).toBe('ok');
  expect(connectionHealth(tested, { ...base, history: [entry('remote_error', '2026-11-29T11:00:00.000Z')] }).health).toBe('error');
  expect(connectionHealth(tested, { ...base, history: [entry('remote_error', '2026-11-29T09:00:00.000Z')] }).health).toBe('ok');
});

test('history can be cleared completely (FR-PRV-04)', async () => {
  await AsyncStorage.clear();
  await dispatchHistory.record(entry('completed', '2026-11-29T10:00:00.000Z'));
  expect(await dispatchHistory.read()).toHaveLength(1);
  await dispatchHistory.clear();
  expect(await dispatchHistory.read()).toEqual([]);
});

test('a capture saved after a failed send remembers its connection, so a resend never goes elsewhere', async () => {
  await AsyncStorage.clear();
  const n8n: AutomationConnection = { ...make, id: 'n8n', name: 'Mac n8n', provider: 'n8n', webhookUrl: 'https://n8n.example.com/hook' };
  const request = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
  const adHoc = { ...task, id: 'chat-capture-1', templateId: 'expense' as const };
  const result = await dispatchTaskEvent(n8n, adHoc, { transcript: 'cafe 29k', routingMode: 'cloud_ai' });
  expect(result).toMatchObject({ success: false, delivery: 'queued' });
  const [item] = await offlineQueue.getQueue();
  expect(item.connectionId).toBe('n8n');
  expect((item.payload.data as { connectionId?: string } | undefined)?.connectionId).toBeUndefined();
  const body = JSON.parse(String(request.mock.calls[0][1]?.body));
  expect(body.data?.connectionId).toBeUndefined();
  request.mockRestore();
});
