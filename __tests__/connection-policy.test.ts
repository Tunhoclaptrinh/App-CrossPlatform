import AsyncStorage from '@react-native-async-storage/async-storage';
import { classifyEndpoint } from '@/services/security';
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
