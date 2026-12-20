import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Bell, BellOff } from 'lucide-react-native';
import { AppButton, AppDateTimeInput, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import {
  cancelReminder,
  getReminders,
  remindersSupported,
  scheduleReminder,
} from '@/services/device/reminders';
import type { Reminder } from '@/services/device/reminders';
import { parseDueDate } from '@/services/evesense/dueDate';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { createStyles } from './styles';
import { formatMoment } from './format';

type Choice = 'suggested' | 'tonight' | 'tomorrow' | 'custom';

function at(base: Date, dayOffset: number, hour: number) {
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() + dayOffset, hour, 0, 0, 0);
}

/** "Nhắc tôi" for one saved item; hidden where the phone cannot remind. */
export function ReminderSection({ itemId, text }: { itemId: string; text: string }) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const supported = remindersSupported();
  const suggested = useMemo(() => parseDueDate(text), [text]);
  const [existing, setExisting] = useState<Reminder>();
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<Choice>(suggested ? 'suggested' : 'tomorrow');
  const [custom, setCustom] = useState(() => suggested ?? at(new Date(), 1, 8));
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!supported) return;
    let active = true;
    getReminders()
      .then(all => {
        if (active) setExisting(all.find(entry => entry.id === itemId && entry.at > Date.now()));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [itemId, supported]);

  if (!supported) return null;

  const now = new Date();
  const choices: { id: Choice; date?: Date }[] = [
    ...(suggested ? [{ id: 'suggested' as const, date: suggested }] : []),
    ...(at(now, 0, 20) > now ? [{ id: 'tonight' as const, date: at(now, 0, 20) }] : []),
    { id: 'tomorrow', date: at(now, 1, 8) },
    { id: 'custom' },
  ];

  const schedule = async () => {
    const date = choice === 'custom' ? custom : choices.find(entry => entry.id === choice)?.date;
    // "Tonight" disappears once 20:00 passes while the panel is open.
    if (!date) {
      setMessage(t('evesense.localItem.reminder.past'));
      return;
    }
    const reminder: Reminder = {
      id: itemId,
      title: t('evesense.localItem.reminder.title'),
      body: text.slice(0, 160),
      at: date.getTime(),
    };
    try {
      const result = await scheduleReminder(reminder);
      if (result === 'scheduled') {
        setExisting(reminder);
        setOpen(false);
        setMessage('');
      } else setMessage(t(`evesense.localItem.reminder.${result}`));
    } catch {
      setMessage(t('evesense.localItem.reminder.error'));
    }
  };

  const cancel = async () => {
    try {
      await cancelReminder(itemId);
      setExisting(undefined);
      setMessage(t('evesense.localItem.reminder.cancelled'));
    } catch {
      setMessage(t('evesense.localItem.reminder.error'));
    }
  };

  return (
    <View style={styles.block} testID="reminder-section">
      {existing ? (
        <>
          <AppText style={styles.blockTitle}>
            {t('evesense.localItem.reminder.scheduledFor', {
              time: formatMoment(existing.at, i18n.language),
            })}
          </AppText>
          <View style={styles.wrap}>
            <TextLinkButton
              testID="reminder-cancel"
              title={t('evesense.localItem.reminder.cancel')}
              icon={BellOff}
              onPress={cancel}
            />
          </View>
        </>
      ) : (
        <View style={styles.wrap}>
          <TextLinkButton
            testID="reminder-open"
            title={t('evesense.localItem.reminder.add')}
            icon={Bell}
            onPress={() => setOpen(value => !value)}
          />
        </View>
      )}
      {!existing && open && (
        <>
          <View style={styles.wrap}>
            {choices.map(entry => (
              <AppButton
                key={entry.id}
                testID={`reminder-choice-${entry.id}`}
                title={t(`evesense.localItem.reminder.choices.${entry.id}`, {
                  time: entry.date ? formatMoment(entry.date, i18n.language) : '',
                })}
                size="sm"
                variant={choice === entry.id ? 'tonal' : 'outline'}
                accessibilityState={{ selected: choice === entry.id }}
                onPress={() => setChoice(entry.id)}
              />
            ))}
          </View>
          {choice === 'custom' && (
            <View style={styles.pickers}>
              <View style={styles.grow}>
                <AppDateTimeInput
                  label={t('evesense.localItem.reminder.date')}
                  value={custom}
                  minimumDate={now}
                  onChange={setCustom}
                />
              </View>
              <View style={styles.grow}>
                <AppDateTimeInput
                  label={t('evesense.localItem.reminder.time')}
                  mode="time"
                  value={custom}
                  onChange={setCustom}
                />
              </View>
            </View>
          )}
          <AppButton testID="reminder-save" title={t('evesense.localItem.reminder.set')} onPress={schedule} size="sm" />
        </>
      )}
      {message !== '' && (
        <AppText accessibilityLiveRegion="polite" style={styles.message} testID="reminder-message">
          {message}
        </AppText>
      )}
    </View>
  );
}
