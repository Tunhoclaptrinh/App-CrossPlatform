import { DeviceEventEmitter } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DispatchTaskPayload } from './dispatcher';
import type { QuickTask } from '@/types/evesense';
import { offlinePayloadArchive } from './offlinePayloadArchive';
import {
  INLINE_QUEUE_PAYLOAD_BYTES,
  MAX_QUEUE_INDEX_BYTES,
  utf8ByteLength,
} from './payloadLimits';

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
  payloadFile?: string;
  /** Automatic delivery schedule (SRS FR-TXN-05); absent for on-device saves. */
  nextAttemptAt?: string;
  autoAttempts?: number;
  lastHttpStatus?: number;
  lastError?: string;
}

/** Fired whenever the outbox changes so open screens can re-read it. */
export const OUTBOX_CHANGED_EVENT = 'evesense.outbox.changed';
export function notifyOutboxChanged() {
  DeviceEventEmitter.emit(OUTBOX_CHANGED_EVENT);
}
export function onOutboxChanged(listener: () => void) {
  const subscription = DeviceEventEmitter.addListener(OUTBOX_CHANGED_EVENT, listener);
  return () => subscription.remove();
}


const OFFLINE_QUEUE_STORAGE_KEY = '@evesense_offline_queue_v1';
let queueWrites: Promise<unknown> = Promise.resolve();

function serializeQueueWrite<T>(operation: () => Promise<T>): Promise<T> {
  const next = queueWrites.then(operation);
  queueWrites = next.catch(() => undefined);
  return next;
}

async function readIndex(): Promise<QueuedOfflineEvent[]> {
  const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_STORAGE_KEY);
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (
    !Array.isArray(parsed) ||
    parsed.some(
      entry =>
        !entry ||
        typeof entry !== 'object' ||
        typeof entry.id !== 'string' ||
        typeof entry.taskId !== 'string' ||
        typeof entry.taskName !== 'string' ||
        typeof entry.templateId !== 'string' ||
        typeof entry.queuedAt !== 'string' ||
        !entry.payload ||
        typeof entry.payload !== 'object' ||
        Array.isArray(entry.payload) ||
        !['pending', 'syncing', 'synced', 'failed'].includes(entry.status),
    )
  ) {
    throw new Error(
      'Không đọc được hàng đợi cục bộ. Dữ liệu hiện có được giữ nguyên.',
    );
  }
  return parsed as QueuedOfflineEvent[];
}

export const offlineQueue = {
  async getQueue(): Promise<QueuedOfflineEvent[]> {
    const queue = await readIndex();
    return Promise.all(
      queue.map(async item =>
        item.payloadFile
          ? {
              ...item,
              payload: await offlinePayloadArchive.read(item.payloadFile),
            }
          : item,
      ),
    );
  },

  async enqueue(
    task: QuickTask,
    payload: DispatchTaskPayload,
    localResult?: Record<string, unknown>,
    initial: Partial<Pick<QueuedOfflineEvent, 'status' | 'nextAttemptAt'>> = {},
  ): Promise<QueuedOfflineEvent> {
    return serializeQueueWrite(async () => {
      const all = await readIndex();
      // Same event_id = same record (SRS FR-TXN-06): replace instead of duplicating.
      const existing = payload.eventId ? all.find(entry => entry.id === payload.eventId) : undefined;
      const queue = existing ? all.filter(entry => entry.id !== existing.id) : all;
      if (existing?.payloadFile)
        await offlinePayloadArchive.remove(existing.payloadFile).catch(() => undefined);
      if (queue.length >= 50)
        throw new Error('Hàng đợi cục bộ đã đầy. Không ghi đè bản ghi cũ.');
      const item: QueuedOfflineEvent = {
        id:
          payload.eventId ??
          `queue-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
        taskId: task.id,
        taskName: task.name,
        templateId: task.templateId,
        payload,
        queuedAt: new Date().toISOString(),
        retryCount: existing?.retryCount ?? 0,
        status: initial.status ?? 'pending',
        localResult,
        nextAttemptAt: initial.nextAttemptAt,
      };

      const large =
        utf8ByteLength(JSON.stringify(payload)) > INLINE_QUEUE_PAYLOAD_BYTES;
      const payloadFile = large
        ? await offlinePayloadArchive.write(payload)
        : undefined;
      queue.unshift(payloadFile ? { ...item, payload: {}, payloadFile } : item);
      try {
        const index = JSON.stringify(queue);
        if (utf8ByteLength(index) > MAX_QUEUE_INDEX_BYTES)
          throw new Error(
            'Hàng đợi đã đạt giới hạn dung lượng. Không ghi đè dữ liệu cũ.',
          );
        await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, index);
        notifyOutboxChanged();
      } catch (error) {
        if (payloadFile)
          await offlinePayloadArchive
            .remove(payloadFile)
            .catch(() => undefined);
        throw error;
      }
      return item;
    });
  },

  /** Merges scheduling/status fields into one queued item. */
  async update(
    id: string,
    patch: Partial<
      Pick<QueuedOfflineEvent, 'status' | 'nextAttemptAt' | 'autoAttempts' | 'lastHttpStatus' | 'lastError' | 'retryCount'>
    >,
  ): Promise<void> {
    return serializeQueueWrite(async () => {
      const queue = await readIndex();
      if (!queue.some(item => item.id === id)) return;
      await AsyncStorage.setItem(
        OFFLINE_QUEUE_STORAGE_KEY,
        JSON.stringify(queue.map(item => (item.id === id ? { ...item, ...patch } : item))),
      );
      notifyOutboxChanged();
    });
  },

  /** Permanently deletes one queued capture (and its archived payload file). */
  async remove(id: string): Promise<void> {
    return serializeQueueWrite(async () => {
      const queue = await readIndex();
      const target = queue.find(item => item.id === id);
      await AsyncStorage.setItem(
        OFFLINE_QUEUE_STORAGE_KEY,
        JSON.stringify(queue.filter(item => item.id !== id)),
      );
      if (target?.payloadFile)
        await offlinePayloadArchive.remove(target.payloadFile).catch(() => undefined);
      notifyOutboxChanged();
    });
  },

  /** Records a failed resend so the list can show it and the count of attempts. */
  async recordFailure(id: string): Promise<void> {
    return serializeQueueWrite(async () => {
      const queue = await readIndex();
      const updated = queue.map(item =>
        item.id === id
          ? { ...item, status: 'failed' as const, retryCount: item.retryCount + 1 }
          : item,
      );
      await AsyncStorage.setItem(OFFLINE_QUEUE_STORAGE_KEY, JSON.stringify(updated));
      notifyOutboxChanged();
    });
  },

  async markSynced(id: string): Promise<void> {
    return serializeQueueWrite(async () => {
      const queue = await readIndex();
      const updated = queue.map(item =>
        item.id === id ? { ...item, status: 'synced' as const } : item,
      );
      await AsyncStorage.setItem(
        OFFLINE_QUEUE_STORAGE_KEY,
        JSON.stringify(updated),
      );
    });
  },

  async clearSynced(): Promise<void> {
    return serializeQueueWrite(async () => {
      const queue = await readIndex();
      const active = queue.filter(item => item.status !== 'synced');
      await AsyncStorage.setItem(
        OFFLINE_QUEUE_STORAGE_KEY,
        JSON.stringify(active),
      );
      await Promise.all(
        queue
          .filter(item => item.status === 'synced' && item.payloadFile)
          .map(item => offlinePayloadArchive.remove(item.payloadFile!)),
      );
    });
  },

  async clearAll(): Promise<void> {
    return serializeQueueWrite(async () => {
      const queue = await readIndex();
      await AsyncStorage.removeItem(OFFLINE_QUEUE_STORAGE_KEY);
      await Promise.all(
        queue
          .filter(item => item.payloadFile)
          .map(item => offlinePayloadArchive.remove(item.payloadFile!)),
      );
    });
  },
};
