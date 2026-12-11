import { NativeModules, PermissionsAndroid, Platform } from 'react-native';

/**
 * Local reminders (Android module `EveSenseReminders`). Delivery uses an inexact
 * alarm, so it can be a few minutes late. Tapping one opens the Activity tab.
 */
export interface Reminder {
  id: string;
  title: string;
  body: string;
  /** Epoch milliseconds. */
  at: number;
}

export type ReminderResult = 'scheduled' | 'denied' | 'past' | 'unsupported';

interface ReminderNative {
  schedule(id: string, title: string, body: string, at: number): Promise<ReminderResult>;
  cancel(id: string): Promise<void>;
  getAll(): Promise<Reminder[]>;
}

const native = (): ReminderNative | undefined =>
  Platform.OS === 'android' ? NativeModules.EveSenseReminders : undefined;

export const remindersSupported = (): boolean => native() !== undefined;

/** Android 13+ asks for the notification permission here, when it is first needed. */
async function notificationsAllowed(): Promise<boolean> {
  if (Number(Platform.Version) < 33) return true; // The native side checks the system switch.
  const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

/** Scheduling an existing id replaces that reminder. */
export async function scheduleReminder(reminder: Reminder): Promise<ReminderResult> {
  const module = native();
  if (!module || !reminder.id) return 'unsupported';
  if (!(Number.isFinite(reminder.at) && reminder.at > Date.now())) return 'past';
  try {
    if (!(await notificationsAllowed())) return 'denied';
    return await module.schedule(
      reminder.id,
      reminder.title.slice(0, 200),
      reminder.body.slice(0, 1000),
      reminder.at,
    );
  } catch {
    return 'unsupported';
  }
}

export async function cancelReminder(id: string): Promise<void> {
  await native()?.cancel(id);
}

/** Reminders that have not fired yet, soonest first. */
export async function getReminders(): Promise<Reminder[]> {
  return (await native()?.getAll()) ?? [];
}
