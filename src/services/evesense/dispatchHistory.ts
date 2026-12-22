import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import { z } from 'zod';
import type { AutomationConnection, QuickTask } from '@/types/evesense';
import { generateId } from '@/utils/id';
import { dispatchTaskEvent } from './dispatcher';
import type { DispatchOptions, DispatchTaskPayload, DispatchResult } from './dispatcher';
import { dispatchWithArchive } from './archiveDispatch';
import { contentFingerprint } from './duplicateGuard';
import { parseSuggestions } from './chatTurns';

const KEY = '@evesense_dispatch_history_v1';
/** Longest reply kept in the journal; longer ones are cut. */
export const REPLY_MAX_LENGTH = 2000;
const ANSWERED = ['accepted', 'completed', 'review_required'];

/**
 * The reply a workflow wrote (`aiReply`) and its short answers, when it
 * answered the capture; nothing for failures or on-device saves.
 */
export function workflowReplyOf(result: Pick<DispatchResult, 'processingState' | 'data'>): {
  reply?: string;
  followUps?: string[];
} {
  if (!ANSWERED.includes(result.processingState ?? '')) return {};
  const data = result.data as { aiReply?: unknown } | null | undefined;
  const text = typeof data?.aiReply === 'string' ? data.aiReply.trim() : '';
  if (!text) return {};
  const followUps = parseSuggestions(result.data);
  return {
    reply: text.slice(0, REPLY_MAX_LENGTH),
    ...(followUps.length > 0 ? { followUps } : null),
  };
}
const entrySchema = z.object({
  eventId: z.string().min(1).max(150),
  taskName: z.string().max(200),
  destination: z.string().max(100),
  timestamp: z.string().datetime(),
  processingState: z.enum(['accepted', 'completed', 'review_required', 'remote_error', 'unknown', 'local', 'queued']),
  httpStatus: z.number().int().min(100).max(599).optional(),
  /** Hash of the sent content, for the duplicate warning; never the content itself. */
  fingerprint: z.string().regex(/^[0-9a-f]{64}$/).optional(),
  /** The workflow's own words in its answer, kept so Activity can show them later. */
  reply: z.string().max(REPLY_MAX_LENGTH).optional(),
  /** Short answers the workflow offered with its reply. */
  followUps: z.array(z.string().max(60)).max(4).optional(),
});
export type DispatchHistoryEntry = z.infer<typeof entrySchema>;
export const HISTORY_CHANGED_EVENT = 'evesense.history.changed';
/** Fires after the journal is written, e.g. when a background resend lands. */
export function onHistoryChanged(listener: () => void) {
  const subscription = DeviceEventEmitter.addListener(HISTORY_CHANGED_EVENT, listener);
  return () => subscription.remove();
}
let writes: Promise<unknown> = Promise.resolve();

export const dispatchHistory = {
  async read(): Promise<DispatchHistoryEntry[]> {
    const raw = await AsyncStorage.getItem(KEY);
    return raw === null ? [] : z.array(entrySchema).max(100).parse(JSON.parse(raw));
  },
  /** Deletes the whole local delivery journal (SRS FR-PRV-04). */
  clear(): Promise<void> {
    const next = writes.then(async () => {
      await AsyncStorage.removeItem(KEY);
      DeviceEventEmitter.emit(HISTORY_CHANGED_EVENT);
    });
    writes = next.catch(() => undefined);
    return next;
  },
  record(entry: DispatchHistoryEntry): Promise<void> {
    const next = writes.then(async () => {
      const parsed = entrySchema.parse(entry);
      const history = await dispatchHistory.read();
      const updated = [parsed, ...history.filter(item => item.eventId !== parsed.eventId)].slice(0, 100);
      await AsyncStorage.setItem(KEY, JSON.stringify(updated));
      DeviceEventEmitter.emit(HISTORY_CHANGED_EVENT);
    });
    writes = next.catch(() => undefined);
    return next;
  },
};

/** A journal write failure must not resubmit an already delivered request. */
export async function dispatchTrackedTask(
  connection: AutomationConnection | undefined,
  task: QuickTask,
  payload: DispatchTaskPayload,
  options?: DispatchOptions,
): Promise<DispatchResult> {
  const eventId = payload.eventId ?? generateId();
  const routed = { ...payload, eventId };
  const result = await dispatchWithArchive(connection, task, routed,
    () => dispatchTaskEvent(connection, task, routed, options));
  try {
    await dispatchHistory.record({
      eventId,
      taskName: task.name,
      destination: result.delivery === 'local' ? 'device' : connection?.name ?? 'device',
      timestamp: new Date().toISOString(),
      processingState: result.processingState ?? (
        result.delivery === 'local' ? 'local' : result.delivery === 'queued' ? 'queued' : 'unknown'
      ),
      httpStatus: result.status,
      fingerprint: contentFingerprint(task.id, routed),
      ...workflowReplyOf(result),
    });
    return { ...result, historySaved: true };
  } catch {
    return { ...result, historySaved: false };
  }
}
