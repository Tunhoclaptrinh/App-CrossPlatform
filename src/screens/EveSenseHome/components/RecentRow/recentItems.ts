import type { QueuedOfflineEvent } from '@/services/evesense';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import type { QuickTask } from '@/types/evesense';

export type RecentStatus = 'sent' | 'waiting' | 'failed' | 'local' | 'attention';

export interface RecentItem {
  id: string;
  title: string;
  at: string;
  status: RecentStatus;
  templateId?: string;
}

const HISTORY_STATUS: Record<DispatchHistoryEntry['processingState'], RecentStatus> = {
  accepted: 'sent',
  completed: 'sent',
  review_required: 'attention',
  remote_error: 'attention',
  unknown: 'attention',
  local: 'local',
  queued: 'waiting',
};

function queuedStatus(event: QueuedOfflineEvent): RecentStatus {
  if (event.localResult?.localOnly) return 'local';
  if (event.status === 'synced') return 'sent';
  return event.status === 'failed' ? 'failed' : 'waiting';
}

/**
 * The newest capture, whether still on the phone or already sent. The outbox
 * copy wins over its journal line because it still has the note.
 */
export function latestCapture(
  queue: QueuedOfflineEvent[],
  history: DispatchHistoryEntry[],
  tasks: QuickTask[],
): RecentItem | undefined {
  const queuedIds = new Set(queue.map(event => event.id));
  const items: RecentItem[] = [
    ...queue.map(event => ({
      id: event.id,
      title: event.payload.note?.trim() || event.taskName,
      at: event.queuedAt,
      status: queuedStatus(event),
      templateId: event.templateId,
    })),
    ...history
      .filter(entry => !queuedIds.has(entry.eventId))
      .map(entry => ({
        id: entry.eventId,
        title: entry.taskName,
        at: entry.timestamp,
        status: HISTORY_STATUS[entry.processingState],
        templateId: tasks.find(task => task.name === entry.taskName)?.templateId,
      })),
  ];
  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
}
