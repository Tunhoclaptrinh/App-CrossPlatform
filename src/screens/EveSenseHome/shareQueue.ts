import type { SharedContent } from '@/services/device/shareIn';

/**
 * Shares wait in line for the chat sheet. The first one may already be with the
 * sheet, so it is never changed; later arrivals are merged into one behind it.
 */
export function enqueueShare(queue: SharedContent[], next: SharedContent): SharedContent[] {
  if (queue.length < 2) return [...queue, next];
  const last = queue[queue.length - 1];
  return [
    ...queue.slice(0, -1),
    {
      text: [last.text, next.text].filter(Boolean).join('\n') || undefined,
      files: [...last.files, ...next.files],
    },
  ];
}
