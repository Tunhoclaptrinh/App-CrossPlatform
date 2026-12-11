import { removeVietnameseTones } from '@/utils/formatters';
import type { QueuedOfflineEvent } from './offlineQueue';
import type { CaptureFields } from './captureDrafts';

export const queuedText = (item: QueuedOfflineEvent) =>
  (item.payload.note || item.payload.transcript || '').trim();

export const queuedTime = (item: QueuedOfflineEvent) => item.payload.capturedAt ?? item.queuedAt;

export const queuedFields = (item: QueuedOfflineEvent): CaptureFields =>
  (item.payload.data?.fields as CaptureFields | undefined) ?? {};

const fold = (value: string) => removeVietnameseTones(value.normalize('NFC'));

/**
 * Accent-insensitive: every word of the query must appear somewhere in the
 * item (text, named fields, file names, task name or the given labels).
 */
export function matchesQueued(item: QueuedOfflineEvent, query: string, labels = ''): boolean {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const fields = queuedFields(item);
  const haystack = fold(
    [
      item.taskName,
      item.payload.note,
      item.payload.transcript,
      fields.amount,
      fields.vendor,
      fields.location,
      fields.category,
      ...(fields.custom ?? []).flatMap(entry => [entry.label, entry.value]),
      ...(item.payload.files ?? []).flatMap(file => [file.name, file.textContent]),
      labels,
    ]
      .filter(Boolean)
      .join(' '),
  );
  return terms.every(term => haystack.includes(term));
}
