import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

export function newestHistoryFirst(entries: DispatchHistoryEntry[]) {
  return [...entries].sort(
    (left, right) => Date.parse(right.timestamp) - Date.parse(left.timestamp),
  );
}

/** Calendar days in the device's timezone; subtraction respects midnight and DST. */
export function groupHistoryByDay(
  entries: DispatchHistoryEntry[],
  locale: string,
  labels: { today: string; yesterday: string },
  now = new Date(),
) {
  const yesterday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - 1,
  );
  const groups: Array<{
    key: string;
    title: string;
    entries: DispatchHistoryEntry[];
  }> = [];
  for (const entry of entries) {
    const date = new Date(entry.timestamp);
    const key = dayKey(date);
    let group = groups[groups.length - 1];
    if (group?.key !== key) {
      group = {
        key,
        title:
          key === dayKey(now)
            ? labels.today
            : key === dayKey(yesterday)
            ? labels.yesterday
            : date.toLocaleDateString(locale, {
                day: 'numeric',
                month: 'short',
                ...(date.getFullYear() !== now.getFullYear()
                  ? { year: 'numeric' }
                  : {}),
              }),
        entries: [],
      };
      groups.push(group);
    }
    group.entries.push(entry);
  }
  return groups;
}
