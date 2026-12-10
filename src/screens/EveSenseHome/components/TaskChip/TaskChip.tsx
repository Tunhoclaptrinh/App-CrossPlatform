import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Pencil } from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import { createTaskChipStyles, TASK_CHIP_HIT_SLOP } from './styles';

export interface TaskChipProps {
  testID?: string;
  editTestID?: string;
  title: string;
  icon: LucideIcon;
  color: string;
  disabled?: boolean;
  accessibilityLabel: string;
  editLabel?: string;
  /** Omit `onRun` and `onEdit` for a static preview (e.g. the task editor). */
  onRun?: () => void;
  onEdit?: () => void;
}

/**
 * Compact quick-task pill for the one-screen Home dock: tap to run, pencil to
 * edit. Without handlers it renders as a static preview (no pencil, no dimming).
 */
export const TaskChip: React.FC<TaskChipProps> = ({
  testID,
  editTestID,
  title,
  icon: Icon,
  color,
  disabled = false,
  accessibilityLabel,
  editLabel,
  onRun,
  onEdit,
}) => {
  const { theme, isDark, radiusTokens } = useThemeMode();
  const styles = useMemo(
    () => createTaskChipStyles(color, theme, isDark, radiusTokens.control),
    [color, theme, isDark, radiusTokens.control],
  );
  return (
    <View style={[styles.chip, disabled && styles.disabled]}>
      <PressableScale
        testID={testID}
        accessibilityLabel={accessibilityLabel}
        disabled={disabled || !onRun}
        onPress={onRun}
        style={styles.run}
      >
        <Icon size={16} color={styles.iconColor.color} strokeWidth={2.2} />
        <AppText style={styles.title} numberOfLines={1}>
          {title}
        </AppText>
      </PressableScale>
      {onEdit && (
        <Pressable
          testID={editTestID}
          accessibilityRole="button"
          accessibilityLabel={editLabel}
          hitSlop={TASK_CHIP_HIT_SLOP}
          onPress={onEdit}
          style={styles.edit}
        >
          <Pencil size={13} color={styles.editColor.color} />
        </Pressable>
      )}
    </View>
  );
};
