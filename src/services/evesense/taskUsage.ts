import type { AutomationConnection, QuickTask } from '@/types/evesense';
import { connectionHealth, type ConnectionHealthInfo } from './connectionHealth';
import type { DispatchHistoryEntry } from './dispatchHistory';
import type { QueuedOfflineEvent } from './offlineQueue';

/** Saved tasks that send to this connection. */
export function tasksUsing(connectionId: string, tasks: QuickTask[]): QuickTask[] {
  return tasks.filter(task => task.connectionId === connectionId);
}

/** The connection a task sends to, or undefined when it has no usable webhook. */
export function taskDestination(
  task: QuickTask,
  connections: AutomationConnection[],
): AutomationConnection | undefined {
  const connection = connections.find(item => item.id === task.connectionId);
  if (!connection || connection.provider === 'device' || !connection.webhookUrl.trim()) return undefined;
  return connection;
}

export type TaskUsageState = 'missing' | ConnectionHealthInfo['health'];

export interface TaskUsage {
  task: QuickTask;
  connection?: AutomationConnection;
  state: TaskUsageState;
  waiting: number;
}

/** Each saved task with where it sends and how that destination is doing. */
export function taskUsages(context: {
  tasks: QuickTask[];
  connections: AutomationConnection[];
  queue: QueuedOfflineEvent[];
  history: DispatchHistoryEntry[];
}): TaskUsage[] {
  return context.tasks.map(task => {
    const connection = taskDestination(task, context.connections);
    if (!connection) return { task, state: 'missing', waiting: 0 };
    const { health, waiting } = connectionHealth(connection, context);
    return { task, connection, state: health, waiting };
  });
}
