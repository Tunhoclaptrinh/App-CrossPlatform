import type { ChatMessage } from '@/types/messaging';
export function formatChatTime(
  timestamp: number,
  language: string,
  includeDate = false,
) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return '';
  return new Intl.DateTimeFormat(language === 'vi' ? 'vi-VN' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
    ...(includeDate ? { day: '2-digit', month: '2-digit' } : {}),
  }).format(timestamp);
}
/** Remove rejected optimistic writes while preserving records evicted from the latest window. */
export function reconcileWindow(
  previous: ChatMessage[],
  incoming: ChatMessage[],
  previousWindow: Set<string>,
) {
  const current = new Set(incoming.map(message => message.id));
  const oldest = incoming[0];
  const preserved = previous.filter(
    message =>
      !previousWindow.has(message.id) ||
      current.has(message.id) ||
      (incoming.length === 20 &&
        oldest &&
        (message.createdAt < oldest.createdAt ||
          (message.createdAt === oldest.createdAt && message.id < oldest.id))),
  );
  const records = new Map(preserved.map(message => [message.id, message]));
  incoming.forEach(message => records.set(message.id, message));
  return [...records.values()].sort(
    (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
  );
}
