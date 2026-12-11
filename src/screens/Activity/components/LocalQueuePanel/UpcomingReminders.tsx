import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BellOff } from 'lucide-react-native';
import { AppCard, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import type { Reminder } from '@/services/device/reminders';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { formatMoment } from '../LocalItemDetail/format';
import { createStyles } from './styles';

/**
 * Reminders still to come, including those of items already sent and gone from
 * the list, so every one of them can be seen and cancelled. Hidden when empty.
 */
export function UpcomingReminders({
  reminders,
  onCancel,
}: {
  reminders: Reminder[];
  onCancel(id: string): void;
}) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const upcoming = reminders
    .filter(entry => entry.at > Date.now())
    .sort((a, b) => a.at - b.at);
  if (upcoming.length === 0) return null;
  return (
    <AppCard surface="theme" shadow="none" gap="sm" testID="upcoming-reminders">
      <AppText style={styles.barText} accessibilityRole="header">
        {t('evesense.queue.reminding')}
      </AppText>
      {upcoming.map(entry => (
        <View key={entry.id} style={styles.bar} testID={`reminder-row-${entry.id}`}>
          <View style={styles.reminderText}>
            <AppText style={styles.reminderTitle} numberOfLines={1}>
              {entry.body || entry.title}
            </AppText>
            <AppText style={styles.hint}>{formatMoment(entry.at, i18n.language)}</AppText>
          </View>
          <TextLinkButton
            testID={`reminder-row-cancel-${entry.id}`}
            title={t('evesense.localItem.reminder.cancel')}
            icon={BellOff}
            onPress={() => onCancel(entry.id)}
          />
        </View>
      ))}
    </AppCard>
  );
}
