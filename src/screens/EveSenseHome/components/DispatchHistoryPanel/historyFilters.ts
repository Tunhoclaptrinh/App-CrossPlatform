import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { removeVietnameseTones } from '@/utils/formatters';
import type { HistoryFilter } from './types';

export const HISTORY_FILTERS: HistoryFilter[] = ['all', 'attention', 'pending', 'completed', 'local'];
export const HISTORY_PREVIEW_SIZE = 3;
export const HISTORY_PAGE_SIZE = 10;

export function matchesHistoryFilter(entry: DispatchHistoryEntry, filter: HistoryFilter): boolean {
  switch (filter) {
    case 'attention': return ['review_required', 'remote_error', 'unknown'].includes(entry.processingState);
    case 'pending': return ['accepted', 'queued'].includes(entry.processingState);
    case 'completed': return entry.processingState === 'completed';
    case 'local': return entry.processingState === 'local';
    default: return true;
  }
}

/** Search only the journal's existing metadata, including its translated labels. */
export function matchesHistoryQuery(entry: DispatchHistoryEntry, query: string, labels: string): boolean {
  const normalize = (value: string) => removeVietnameseTones(value.normalize('NFC'));
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  const metadata = normalize([
    entry.taskName, entry.destination, entry.eventId, entry.httpStatus ?? '', labels,
  ].join(' '));
  return terms.every(term => metadata.includes(term));
}
