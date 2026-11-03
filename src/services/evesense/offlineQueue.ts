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

export const offlineQueue = {
  async getQueue(): Promise<QueuedOfflineEvent[]> {
    try {
      const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
      if (!raw) return [];
      return JSON.parse(raw) as QueuedOfflineEvent[];
    } catch {
      return [];
    }
  },

  async enqueue(
    task: QuickTask,
    payload: DispatchTaskPayload,
    localResult?: Record<string, unknown>,
  ): Promise<QueuedOfflineEvent> {
    const queue = await this.getQueue();
    const item: QueuedOfflineEvent = {
      id: `queue-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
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
    // Keep max 50 recent offline items
    const trimmed = queue.slice(0, 50);
    await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(trimmed));
    return item;
  },

  async markSynced(id: string): Promise<void> {
    const queue = await this.getQueue();
    const updated = queue.map(item =>
      item.id === id ? { ...item, status: 'synced' as const } : item,
    );
    await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(updated));
  },

  async clearSynced(): Promise<void> {
    const queue = await this.getQueue();
    const active = queue.filter(item => item.status !== 'synced');
    await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(active));
  },

  async clearAll(): Promise<void> {
    await AsyncStorage.removeItem(OFFLINE_QUEUE_STORAGE_KEY);
  },
};
