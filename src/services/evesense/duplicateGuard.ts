import { hashString } from '@/utils/crypto';
import type { DispatchHistoryEntry } from './dispatchHistory';
import type { DispatchTaskPayload } from './dispatcher';

/** A second capture with the same content inside this window asks first. */
export const DUPLICATE_WINDOW_MS = 5 * 60 * 1000;

/** UTF-8 bytes as a binary string: `hashString` reads one byte per character. */
const utf8 = (text: string) =>
  encodeURIComponent(text).replace(/%([0-9A-F]{2})/g, (_, hex: string) => String.fromCharCode(parseInt(hex, 16)));

const normalizeText = (text: string | undefined) =>
  (text ?? '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

/** Large base64 data is sampled: its length plus both ends tell two photos apart. */
const sampleBase64 = (value: string | undefined) =>
  value ? `${value.length}:${value.slice(0, 512)}:${value.slice(-512)}` : '';

/**
 * Fingerprint of what the user sends with one task. Only this hash is kept in
 * the history, never the note or the media, so the journal stays content-free.
 * Returns undefined when there is nothing to compare.
 */
export function contentFingerprint(taskId: string, payload: DispatchTaskPayload): string | undefined {
  const note = normalizeText(payload.transcript ?? payload.note);
  const image = sampleBase64(payload.imageBase64);
  const files = (payload.files ?? []).map(file => `${file.name}|${file.byteLength}|${sampleBase64(file.base64)}`).sort();
  const fields = payload.data && 'fields' in payload.data ? JSON.stringify(payload.data.fields ?? null) : '';
  if (!note && !image && !files.length && (!fields || fields === 'null' || fields === '{}')) return undefined;
  return hashString(utf8(JSON.stringify([taskId, note, image, files, fields])));
}

/**
 * The most recent earlier send with the same fingerprint inside the window.
 * A resend of the same capture (same event ID) is not a duplicate: the event ID
 * already makes the receiver process it once.
 */
export function findRecentDuplicate(
  history: DispatchHistoryEntry[],
  fingerprint: string | undefined,
  eventId: string | undefined,
  now: Date = new Date(),
  windowMs: number = DUPLICATE_WINDOW_MS,
): DispatchHistoryEntry | undefined {
  if (!fingerprint) return undefined;
  return history.find(entry => {
    if (entry.fingerprint !== fingerprint || entry.eventId === eventId) return false;
    const age = now.getTime() - new Date(entry.timestamp).getTime();
    return age >= 0 && age <= windowMs;
  });
}
