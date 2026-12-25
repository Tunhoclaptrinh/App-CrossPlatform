import { EVE_SENSE_TEMPLATE_IDS } from '@/types/evesense';
import type { AutomationConnection, EveSenseTemplateId, QuickTask } from '@/types/evesense';
import { isUnmeteredNetwork } from '@/services/device/captureTools';
import { dispatchTrackedTask } from './dispatchHistory';
import { isRetryableStatus, MAX_AUTO_ATTEMPTS, nextAttemptAt } from './dispatcher';
import type { DispatchResult } from './dispatcher';
import { offlineQueue } from './offlineQueue';
import type { QueuedOfflineEvent } from './offlineQueue';
import { isGatewayWorkflowSignedOut } from './gatewayWorkflowAccess';

/**
 * Cloud destination for resending a capture: the task's own connection when it
 * has one, otherwise the same default Home uses (Make first, then any cloud).
 */
export function pickResendConnection(
  connections: AutomationConnection[],
  task?: QuickTask,
): AutomationConnection | undefined {
  const bound = task?.connectionId
    ? connections.find(item => item.id === task.connectionId)
    : undefined;
  if (task?.connectionId && !bound) return undefined;
  if (bound && bound.provider !== 'device') {
    // A refused (revoked) device must be paired again first; never reroute its
    // capture to some other connection behind the user's back.
    return bound.revokedAt || isGatewayWorkflowSignedOut(bound) ? undefined : bound;
  }
  const usable = connections.filter(item => !item.revokedAt && !isGatewayWorkflowSignedOut(item));
  return (
    usable.find(item => item.provider === 'make') ??
    usable.find(item => item.provider !== 'device')
  );
}

/**
 * The saved quick task, or the same ad-hoc task Home builds for a capture from
 * the camera/voice/message buttons (those never live in the task list).
 */
function taskFor(item: QueuedOfflineEvent, tasks: QuickTask[]): QuickTask {
  const saved = tasks.find(task => task.id === item.taskId);
  if (saved) return saved;
  const templateId = (EVE_SENSE_TEMPLATE_IDS as readonly string[]).includes(item.templateId)
    ? (item.templateId as EveSenseTemplateId)
    : 'expense';
  return {
    id: item.taskId,
    templateId,
    templateVersion: 1,
    name: item.taskName,
    pinned: false,
    reviewBeforeRun: true,
    includeNote: true,
    // Same default as a new task; a resend never reads anything aloud.
    feedbackEnabled: true,
    createdAt: item.queuedAt,
    updatedAt: item.queuedAt,
  };
}

export type ResendOutcome =
  | { status: 'sent'; result: DispatchResult }
  | { status: 'failed'; result: DispatchResult; rescheduled?: boolean }
  | { status: 'noConnection' }
  /** Deleted meanwhile, or another send of the same item is still running. */
  | { status: 'skipped' };

/**
 * Sends one on-device capture to the cloud. Success marks it synced and clears
 * it from the queue; failure keeps it (never re-queued twice). A manual resend
 * that fails is marked "failed"; an automatic one is rescheduled with backoff
 * while the error is retryable (network, 408, 429, 5xx) and attempts remain.
 * A capture saved with "Edge Local" is sent with Hybrid routing, because
 * resending is the user's explicit request to use the cloud.
 */
export async function resendQueuedEvent(
  item: QueuedOfflineEvent,
  tasks: QuickTask[],
  connections: AutomationConnection[],
  mode: 'manual' | 'auto' = 'manual',
): Promise<ResendOutcome> {
  const claimed = await offlineQueue.claim(item.id);
  if (!claimed) return { status: 'skipped' };
  try {
    return await sendClaimed(claimed, tasks, connections, mode);
  } finally {
    offlineQueue.release(item.id);
  }
}

/** Sends the stored copy, so a save made after the list was read is not lost. */
async function sendClaimed(
  item: QueuedOfflineEvent,
  tasks: QuickTask[],
  connections: AutomationConnection[],
  mode: 'manual' | 'auto',
): Promise<ResendOutcome> {
  const task = taskFor(item, tasks);
  // The connection it was sent to (or picked in the chat) is kept; a resend goes there only.
  const chosenId = item.connectionId ?? item.payload.data?.connectionId;
  const chosen = connections.find(entry => entry.id === chosenId);
  // A removed explicit cloud destination must never fall back to a personal workflow.
  const chosenMissing = typeof chosenId === 'string' && chosenId !== '' && chosenId !== 'device' && !chosen;
  const connection = chosenMissing ? undefined : chosen && chosen.provider !== 'device'
    ? chosen.revokedAt || isGatewayWorkflowSignedOut(chosen) ? undefined : chosen
    : pickResendConnection(connections, task);
  if (!connection) {
    await offlineQueue.update(item.id, { status: item.status });
    return { status: 'noConnection' };
  }
  const routingMode =
    item.payload.routingMode === 'edge_local' ? 'hybrid_auto' : item.payload.routingMode;
  const result = await dispatchTrackedTask(
    connection,
    task,
    { ...item.payload, eventId: item.payload.eventId ?? item.id, routingMode },
    { queueOnFailure: false },
  );
  // Delivered: a workflow that asks for a review already has the capture, so
  // sending it again would only duplicate it (the journal keeps its state and reply).
  const delivered =
    (result.success && result.delivery !== 'local' && result.delivery !== 'queued') ||
    (result.delivery === 'remote' && result.processingState === 'review_required');
  if (delivered) {
    await offlineQueue.markSynced(item.id);
    await offlineQueue.clearSynced();
    return { status: 'sent', result };
  }
  const attempts = (item.autoAttempts ?? 0) + 1;
  const retryable = Boolean(result.remoteAttempted) && isRetryableStatus(result.status);
  if (mode === 'auto' && retryable && attempts < MAX_AUTO_ATTEMPTS) {
    await offlineQueue.update(item.id, {
      status: 'pending',
      autoAttempts: attempts,
      retryCount: item.retryCount + 1,
      nextAttemptAt: nextAttemptAt(attempts, result.retryAfterSeconds),
      lastHttpStatus: result.status,
    });
    return { status: 'failed', result, rescheduled: true };
  }
  await offlineQueue.update(item.id, {
    status: 'failed',
    autoAttempts: mode === 'auto' ? attempts : item.autoAttempts,
    retryCount: item.retryCount + 1,
    nextAttemptAt: undefined,
    lastHttpStatus: result.status,
  });
  return { status: 'failed', result };
}

/** An item the automatic sender may pick up (never on-device saves). */
export function isAutoDeliverable(item: QueuedOfflineEvent) {
  return item.status === 'pending' && !item.localResult?.localOnly;
}

const STALE_SYNCING_MS = 2 * 60 * 1000;
const NO_CONNECTION_RETRY_MS = 60 * 60 * 1000;
/** How soon a "Wi-Fi only" item is checked again on mobile data. */
const METERED_RETRY_MS = 10 * 60 * 1000;
let running = false;

/**
 * One pass of the automatic sender (SRS FR-TXN-04/05/07): due items oldest
 * first, one at a time; a failing item never blocks the ones behind it.
 * Returns when the next item becomes due so the caller can schedule a wake-up.
 */
export async function runDueDeliveries(
  tasks: QuickTask[],
  connections: AutomationConnection[],
  now = Date.now(),
): Promise<{ attempted: number; sent: number; nextDueAt?: number }> {
  if (running) return { attempted: 0, sent: 0 };
  running = true;
  try {
    const queue = await offlineQueue.getQueue();
    // An app killed mid-send leaves "syncing" items behind: put them back in line.
    for (const item of queue) {
      if (item.status === 'syncing' && !offlineQueue.isSending(item.id) && now - Date.parse(item.queuedAt) > STALE_SYNCING_MS) {
        await offlineQueue.update(item.id, { status: 'pending', nextAttemptAt: new Date(now).toISOString() });
        item.status = 'pending';
        item.nextAttemptAt = new Date(now).toISOString();
      }
    }
    const due = queue
      .filter(item => isAutoDeliverable(item) && (!item.nextAttemptAt || Date.parse(item.nextAttemptAt) <= now))
      .reverse(); // queue is newest-first; deliver FIFO
    let sent = 0;
    for (const item of due) {
      if (item.payload.data?.wifiOnly && !(await isUnmeteredNetwork().catch(() => false))) {
        await offlineQueue.update(item.id, { nextAttemptAt: new Date(now + METERED_RETRY_MS).toISOString() });
        continue;
      }
      const outcome = await resendQueuedEvent(item, tasks, connections, 'auto');
      if (outcome.status === 'sent') sent += 1;
      if (outcome.status === 'noConnection') {
        await offlineQueue.update(item.id, { nextAttemptAt: new Date(now + NO_CONNECTION_RETRY_MS).toISOString() });
      }
    }
    const upcoming = (await offlineQueue.getQueue())
      .filter(isAutoDeliverable)
      .map(item => Date.parse(item.nextAttemptAt ?? ''))
      .filter(time => Number.isFinite(time) && time > now);
    return {
      attempted: due.length,
      sent,
      nextDueAt: upcoming.length > 0 ? Math.min(...upcoming) : undefined,
    };
  } finally {
    running = false;
  }
}

export interface ResendSummary {
  sent: number;
  failed: number;
  skipped: number;
}

/** Resends every queued capture one by one (keeps order, never in parallel). */
export async function resendAllQueued(
  items: QueuedOfflineEvent[],
  tasks: QuickTask[],
  connections: AutomationConnection[],
): Promise<ResendSummary> {
  const summary: ResendSummary = { sent: 0, failed: 0, skipped: 0 };
  for (const item of items) {
    const outcome = await resendQueuedEvent(item, tasks, connections);
    if (outcome.status === 'sent') summary.sent += 1;
    else if (outcome.status === 'failed') summary.failed += 1;
    else summary.skipped += 1;
  }
  return summary;
}
