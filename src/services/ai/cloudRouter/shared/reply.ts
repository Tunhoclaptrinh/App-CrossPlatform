import { maskSensitive } from '@/services/evesense/captureText';
import { plainText } from './text';

/** One answer the user can tap: a task to send to, or a value for the field being asked. */
export type RouterOption =
  | { kind: 'task'; taskId: string; label: string }
  | { kind: 'field'; key: string; value: string; label: string };

/** Just the parts a task option needs, so intent and route can both build them. */
interface NamedTask {
  id: string;
  name: string;
}

/** Model text made safe to show: no markdown, emoji or surrounding quotes, sensitive numbers masked, capped. */
export function cleanText(text: unknown, limit: number): string | null {
  if (typeof text !== 'string') return null;
  const cleaned = maskSensitive(
    text
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_`~#>|]/g, '')
      .replace(/^\s*[-•]\s+/gm, '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^["“'](.*)["”']$/, '$1')
      .trim(),
  );
  if (!cleaned) return null;
  return cleaned.length > limit ? `${cleaned.slice(0, limit - 1).trimEnd()}…` : cleaned;
}

/** Task names the model wrote (matched without accents or case) turned into task options, each task once. */
export function taskOptions(raw: unknown[], tasks: NamedTask[], limit: number): RouterOption[] {
  const picked: RouterOption[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const name = plainText(item);
    const task = tasks.find(entry => plainText(entry.name) === name || entry.id === item);
    if (task && !picked.some(option => option.kind === 'task' && option.taskId === task.id)) {
      picked.push({ kind: 'task', taskId: task.id, label: task.name });
    }
  }
  return picked.slice(0, limit);
}
