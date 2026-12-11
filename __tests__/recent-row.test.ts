import { latestCapture } from '@/screens/EveSenseHome/components/RecentRow';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import type { QueuedOfflineEvent } from '@/services/evesense';

const queued = (id: string, hour: number, patch: Partial<QueuedOfflineEvent> = {}): QueuedOfflineEvent => ({
  id, taskId: 't', taskName: 'Task', templateId: 'inventory', payload: { note: `note ${id}` },
  queuedAt: `2026-12-11T0${hour}:00:00.000Z`, retryCount: 0, status: 'pending', ...patch,
});
const sent = (eventId: string, hour: number, processingState: DispatchHistoryEntry['processingState']): DispatchHistoryEntry => ({
  eventId, taskName: 'Sent task', destination: 'My Make', timestamp: `2026-12-11T0${hour}:00:00.000Z`, processingState,
});

test('home recent line: the newest capture, outbox copy over its journal line', () => {
  const latest = latestCapture(
    [queued('a', 1, { localResult: { localOnly: true } }), queued('b', 4, { status: 'failed' })],
    [sent('b', 5, 'queued'), sent('c', 3, 'completed')],
    [],
  );
  expect(latest).toMatchObject({ id: 'b', status: 'failed', title: 'note b' });
  expect(latestCapture([], [sent('d', 2, 'remote_error')], [])).toMatchObject({ status: 'attention' });
  expect(latestCapture([], [], [])).toBeUndefined();
});
