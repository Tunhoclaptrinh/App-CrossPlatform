import type { QuickTask } from '@/types/evesense';
import { noteLanguage } from '@/services/ai/onDevice/replyGuard';

/**
 * Whether the task wants replies read aloud, shown and answered by voice.
 * Tasks saved before the switch existed count as on.
 */
export const repliesEnabled = (task: Pick<QuickTask, 'feedbackEnabled'> | null | undefined) =>
  task?.feedbackEnabled !== false;

/**
 * Speech language for a text (SRS FR-22): Vietnamese letters mean Vietnamese,
 * clear English words mean English, otherwise the app language.
 */
export function speechLanguageOf(text: string, appLanguage: string | undefined): 'vi-VN' | 'en-US' {
  const fallback = appLanguage?.toLowerCase().startsWith('en') ? 'en' : 'vi';
  return noteLanguage(text, fallback) === 'en' ? 'en-US' : 'vi-VN';
}
