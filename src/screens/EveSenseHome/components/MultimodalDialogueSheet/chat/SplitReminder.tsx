import React from 'react';
import { View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { Chip } from './parts';
import type { ChatStyles } from './styles';

export interface SplitReminderProps {
  styles: ChatStyles;
  amount: string;
  /** Called with the reminder title when the user accepts. */
  onRemind: (title: string) => void;
  onDismiss: () => void;
}

/** After an expense, offers a reminder tonight to split the bill. */
export const SplitReminder: React.FC<SplitReminderProps> = ({ styles, amount, onRemind, onDismiss }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.reply} testID="split-reminder">
      <AppText style={styles.replyText}>{t('evesense.chat.splitReminder.question')}</AppText>
      <View style={styles.wrapRow}>
        <Chip
          styles={styles}
          testID="split-reminder-yes"
          icon={Bell}
          label={t('evesense.chat.splitReminder.yes')}
          onPress={() => onRemind(t('evesense.chat.splitReminder.title', { amount }))}
        />
        <Chip styles={styles} testID="split-reminder-no" label={t('evesense.chat.splitReminder.no')} onPress={onDismiss} />
      </View>
    </View>
  );
};
