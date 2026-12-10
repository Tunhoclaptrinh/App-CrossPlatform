import type { EvidenceArchiveEntry } from '@/types/evesense';
import { removeVietnameseTones } from '@/utils/formatters';

export const ARCHIVE_PREVIEW_SIZE = 3;
export const ARCHIVE_PAGE_SIZE = 10;
export function archiveStateKey(entry: EvidenceArchiveEntry) {
  if (entry.destination === 'both' && entry.status === 'cloud_pending')
    return 'both_pending';
  if (entry.destination === 'both' && entry.status === 'cloud_saved')
    return 'both_saved';
  return entry.status;
}
export function archiveTone(entry: EvidenceArchiveEntry) {
  if (entry.status === 'cloud_saved' || entry.status === 'local_saved')
    return 'success';
  return entry.status === 'error' ? 'error' : 'warning';
}
export function formatArchiveBytes(bytes: number, locale: string) {
  const unit = bytes >= 1024 ** 2 ? 'MiB' : bytes >= 1024 ? 'KiB' : 'B';
  const value =
    bytes / (unit === 'MiB' ? 1024 ** 2 : unit === 'KiB' ? 1024 : 1);
  return `${value.toLocaleString(locale, {
    maximumFractionDigits: 1,
  })} ${unit}`;
}
/** Search metadata only: opening the library never reads every conversation/file. */
export function archiveMatches(
  entry: EvidenceArchiveEntry,
  query: string,
  labels: string,
) {
  const normalize = (text: string) =>
    removeVietnameseTones(text.normalize('NFC'));
  const haystack = normalize(`${entry.title} ${entry.eventId ?? ''} ${labels}`);
  return normalize(query)
    .split(/\s+/)
    .filter(Boolean)
    .every(term => haystack.includes(term));
}
