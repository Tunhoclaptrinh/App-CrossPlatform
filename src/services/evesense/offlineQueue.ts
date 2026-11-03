import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DispatchTaskPayload } from './dispatcher';
import type { QuickTask } from '@/types/evesense';

export interface QueuedOfflineEvent {
  id: string;
  taskId: string;
  taskName: string;
  templateId: string;
  payload: DispatchTaskPayload;
  queuedAt: string;
  retryCount: number;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  localResult?: Record<string, unknown>;
}

const OFFLINE_QUEUE_STORAGE_KEY = '@evesense_offline_queue_v1';
let queueWrites: Promise<unknown> = Promise.resolve();

function serializeQueueWrite<T>(operation: () => Promise<T>): Promise<T> {
  const next = queueWrites.then(operation);
  queueWrites = next.catch(() => undefined);
  return next;
}

export const offlineQueue = {
  async getQueue(): Promise<QueuedOfflineEvent[]> {
    const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.some(entry =>
      !entry || typeof entry !== 'object' || typeof entry.id !== 'string'
      || typeof entry.taskId !== 'string' || typeof entry.taskName !== 'string'
      || typeof entry.templateId !== 'string' || typeof entry.queuedAt !== 'string'
      || !entry.payload || typeof entry.payload !== 'object' || Array.isArray(entry.payload)
      || !['pending', 'syncing', 'synced', 'failed'].includes(entry.status))) {
      throw new Error('Không đọc được hàng đợi cục bộ. Dữ liệu hiện có được giữ nguyên.');
    }
    return parsed as QueuedOfflineEvent[];
  },

  async enqueue(
    task: QuickTask,
    payload: DispatchTaskPayload,
    localResult?: Record<string, unknown>,
  ): Promise<QueuedOfflineEvent> {
    return serializeQueueWrite(async () => {
    const queue = await this.getQueue();
    if (queue.length >= 50) throw new Error('Hàng đợi cục bộ đã đầy. Không ghi đè bản ghi cũ.');
    const item: QueuedOfflineEvent = {
      id: payload.eventId ?? `queue-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
      taskId: task.id,
      taskName: task.name,
      templateId: task.templateId,
      payload,
      queuedAt: new Date().toISOString(),
      retryCount: 0,
      status: 'pending',
      localResult,
    };

    queue.unshift(item);
    await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(queue));
    return item;
    });
  },

  async markSynced(id: string): Promise<void> {
    return serializeQueueWrite(async () => {
    const queue = await this.getQueue();
    const updated = queue.map(item =>
      item.id === id ? { ...item, status: 'synced' as const } : item,
    );
    await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(updated));
    });
  },

  async clearSynced(): Promise<void> {
    return serializeQueueWrite(async () => {
    const queue = await this.getQueue();
    const active = queue.filter(item => item.status !== 'synced');
    await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(active));
    });
  },

  async clearAll(): Promise<void> {
    return serializeQueueWrite(() => AsyncStorage.removeItem(OFFLINE_QUEUE_STORAGE_KEY));
  },
};
