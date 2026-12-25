import type { AutomationConnection, QuickTask } from '@/types/evesense';
import { REQUEST_TIMEOUT_MS } from './dispatcher';
import type { DispatchHistoryEntry } from './dispatchHistory';
import type { QueuedOfflineEvent } from './offlineQueue';
import { pickResendConnection } from './queueSync';

/** SRS FR-PAI-03 light: green ok, yellow items waiting, red last error, grey untested; revoked = Gateway refused this device. */
export type ConnectionHealth = 'ok' | 'queued' | 'error' | 'untested' | 'revoked';

export interface ConnectionHealthInfo {
  health: ConnectionHealth;
  waiting: number;
}

const OK_STATES: DispatchHistoryEntry['processingState'][] = ['accepted', 'completed'];
const ERROR_STATES: DispatchHistoryEntry['processingState'][] = ['remote_error', 'unknown'];

export function connectionHealth(
  connection: AutomationConnection,
  context: {
    connections: AutomationConnection[];
    tasks: QuickTask[];
    queue: QueuedOfflineEvent[];
    history: DispatchHistoryEntry[];
  },
): ConnectionHealthInfo {
  const waiting = context.queue.filter(item => {
    if (item.localResult?.localOnly || item.status === 'synced') return false;
    const task = context.tasks.find(entry => entry.id === item.taskId);
    return pickResendConnection(context.connections, task)?.id === connection.id;
  }).length;
  // Nothing gets through until the phone is paired again, so this outranks the queue.
  if (connection.revokedAt) return { health: 'revoked', waiting };
  if (waiting > 0) return { health: 'queued', waiting };

  // Most recent signal wins: last delivery to this destination or last test ping.
  const delivery = context.history
    .filter(entry => entry.destination === connection.name)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))[0];
  const deliveryAt = delivery ? Date.parse(delivery.timestamp) : -Infinity;
  const testAt = connection.lastTestedAt ? Date.parse(connection.lastTestedAt) : -Infinity;
  if (deliveryAt === -Infinity && testAt === -Infinity) return { health: 'untested', waiting };
  const ok =
    deliveryAt >= testAt
      ? OK_STATES.includes(delivery!.processingState)
        ? true
        : ERROR_STATES.includes(delivery!.processingState)
        ? false
        : connection.lastTestStatus === 'success'
      : connection.lastTestStatus === 'success';
  return { health: ok ? 'ok' : 'error', waiting };
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

/**
 * Text for the last "Gửi thử", in the current language: rendered from the
 * stored code; an older stored sentence is shown as is.
 */
export function connectionTestText(
  connection: Pick<AutomationConnection, 'lastTestCode' | 'lastTestHttpStatus' | 'lastTestMessage'>,
  t: Translate,
): string | undefined {
  if (connection.lastTestCode) {
    return t(`evesense.delivery.errors.${connection.lastTestCode}`, {
      status: connection.lastTestHttpStatus ?? '?',
      seconds: REQUEST_TIMEOUT_MS / 1000,
    });
  }
  return connection.lastTestMessage || undefined;
}
