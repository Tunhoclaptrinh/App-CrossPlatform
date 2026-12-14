import { hashString } from '@/utils/crypto';
import type { DispatchTaskPayload } from './dispatcher';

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
