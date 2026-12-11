import React, { useMemo } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { useThemeMode } from '@/hooks';
import { formatVnd } from '@/services/evesense/captureText';
import type { PhotoReading } from '@/services/evesense/captureDetection';
import type { QuickTask } from '@/types/evesense';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { createConfirmStyles } from './confirmStyles';
import { haptics } from '@/utils/haptics';

export interface ConfirmCardProps {
  task: QuickTask;
  tasks: readonly QuickTask[];
  reading: PhotoReading;
  destination: string;
  note: string;
  picking: boolean;
  local: boolean;
  disabled: boolean;
  loading: boolean;
  onPick: (task: QuickTask) => void;
  onTogglePicking: () => void;
  onSender: (name: string) => void;
  onDetails: () => void;
  onConfirm: () => void;
}

const SENDERS = ['Tuấn', 'Kim'];

/** One question before anything leaves: is this the right task? */
export const ConfirmCard: React.FC<ConfirmCardProps> = ({
  task, tasks, reading, destination, note, picking, local, disabled, loading,
  onPick, onTogglePicking, onSender, onDetails, onConfirm,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createConfirmStyles(theme, isDark), [theme, isDark]);
  const rows = [
    reading.amount ? [t('evesense.confirm.amount'), formatVnd(reading.amount)] : undefined,
    reading.code ? [t('evesense.confirm.code'), reading.code] : undefined,
    [t('evesense.confirm.destination'), destination],
  ].filter((row): row is string[] => Boolean(row));
  return (
    <View style={styles.card} testID="confirm-card">
      <AppText variant="caption" color={theme.textSecondary}>{t('evesense.confirm.title')}</AppText>
      <AppText variant="h3">{task.name}</AppText>
      {rows.map(([label, value]) => (
        <View key={label} style={styles.row}>
          <AppText variant="caption" color={theme.textSecondary}>{label}</AppText>
          <AppText variant="caption">{value}</AppText>
        </View>
      ))}
      {task.templateId === 'shared_savings' && (
        <View style={styles.choices}>
          {SENDERS.map(name => (
            <TouchableOpacity key={name} testID={`confirm-sender-${name}`} accessibilityRole="button" accessibilityLabel={name} accessibilityState={{ selected: note.trim() === name, disabled: false }} style={styles.choice} onPress={() => { haptics.light(); onSender(name); }}>
              <AppText style={[styles.choiceText, note.trim() === name && styles.choiceSelected]}>{name}</AppText>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {picking && (
        <View style={styles.choices} testID="confirm-task-list">
          {tasks.map(item => (
            <TouchableOpacity key={item.id} testID={`confirm-task-${item.id}`} accessibilityRole="button" accessibilityLabel={item.name} accessibilityState={{ selected: item.name === task.name, disabled: false }} style={styles.choice} onPress={() => { haptics.light(); onPick(item); }}>
              <AppText style={[styles.choiceText, item.name === task.name && styles.choiceSelected]}>{item.name}</AppText>
            </TouchableOpacity>
          ))}
        </View>
      )}
      <AppButton
        testID="confirm-capture"
        title={t(local ? 'evesense.confirm.save' : 'evesense.confirm.send')}
        borderRadius={BorderRadius.md}
        style={styles.primaryButton}
        disabled={disabled}
        loading={loading}
        fullWidth
        onPress={onConfirm}
      />
      <View style={styles.links}>
        <TextLinkButton title={t('evesense.confirm.change')} testID="confirm-change-task" onPress={onTogglePicking} />
        <TextLinkButton title={t('evesense.confirm.details')} testID="confirm-details" onPress={onDetails} />
      </View>
    </View>
  );
};
