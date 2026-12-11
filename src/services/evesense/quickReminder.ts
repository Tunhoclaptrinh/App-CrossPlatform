import { scheduleReminder } from '@/services/device/reminders';
import type { ReminderResult } from '@/services/device/reminders';

/** 20:00 today, or 08:00 tomorrow once 20:00 has passed. */
export function nextReminderTime(now: Date = new Date()): { at: Date; label: '20:00' | '08:00' } {
  const tonight = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20, 0, 0, 0);
  if (tonight.getTime() > now.getTime()) return { at: tonight, label: '20:00' };
  return {
    at: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 8, 0, 0, 0),
    label: '08:00',
  };
}

/** One-tap reminder through the same scheduler as Activity. Never throws. */
export async function scheduleQuickReminder(
  title: string,
  body: string,
  now: Date = new Date(),
): Promise<{ result: ReminderResult; label: '20:00' | '08:00' }> {
  const { at, label } = nextReminderTime(now);
  const result = await scheduleReminder({
    id: `quick-${at.getTime()}`,
    title,
    body,
    at: at.getTime(),
  }).catch((): ReminderResult => 'unsupported');
  return { result, label };
}
