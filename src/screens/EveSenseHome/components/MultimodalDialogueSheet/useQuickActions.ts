import { Share } from 'react-native';
import { useTranslation } from 'react-i18next';
import { copyText, currentLocationText, openCalendarEvent } from '@/services/device/captureTools';
import { scheduleQuickReminder } from '@/services/evesense/quickReminder';

/** Longest calendar event title taken from a message. */
export const EVENT_TITLE_LENGTH = 80;

/** First line of a message, short enough for a calendar event title. */
export const eventTitle = (text: string) => text.split('\n')[0].slice(0, EVENT_TITLE_LENGTH);

/**
 * One-tap actions in the chat. Each reports how it went through the notice
 * line under the composer instead of throwing.
 */
export function useQuickActions({
  setNotice,
  onLocation,
}: {
  setNotice: (text: string) => void;
  onLocation: (location: string) => void;
}) {
  const { t } = useTranslation();

  const addLocation = async () => {
    // A first fix can take many seconds, so say that something is happening.
    setNotice(t('evesense.chat.locating'));
    try {
      const location = await currentLocationText();
      if (location) {
        onLocation(location);
        setNotice('');
      } else setNotice(t('evesense.chat.locationUnavailable'));
    } catch {
      setNotice(t('evesense.chat.locationUnavailable'));
    }
  };

  /** Opens the calendar app with a new event holding the message. */
  const remind = async (text: string) => {
    const opened = await openCalendarEvent(eventTitle(text), text).catch(() => false);
    if (!opened) setNotice(t('evesense.chat.calendarUnavailable'));
  };

  /** One tap: a reminder in the app at 20:00 (or 08:00 tomorrow). The calendar app is the fallback. */
  const remindTonight = async (text: string) => {
    const { result, label } = await scheduleQuickReminder(t('evesense.localItem.reminder.title'), text);
    if (result === 'scheduled') setNotice(t('evesense.chat.reminderSet', { time: label }));
    else await remind(text);
  };

  /** Copies the text, or opens the share sheet where copying is not available. */
  const copy = async (text: string) => {
    if (await copyText(text).catch(() => false)) setNotice(t('evesense.chat.copied'));
    else Share.share({ message: text }).catch(() => undefined);
  };

  return { addLocation, remind, remindTonight, copy };
}
