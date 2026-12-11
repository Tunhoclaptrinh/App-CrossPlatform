import { StyleSheet } from 'react-native';
import { ControlSize, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { withAlpha } from '@/screens/EveSenseShared';

export const TASK_CHIP_HIT_SLOP = {
  top: Spacing.sm,
  bottom: Spacing.sm,
  left: Spacing.xs,
  right: Spacing.sm,
};

export const pinnedTaskSectionStyles = StyleSheet.create({
  section: { gap: Spacing.xs },
  label: { fontWeight: '700', marginHorizontal: Spacing.base },
});

export const createTaskChipStyles = (color: string, theme: ThemeColors, isDark: boolean, radius: number) =>
  StyleSheet.create({
    circular: { position: 'relative' },
    circularEdit: { position: 'absolute', top: Spacing.none, right: Spacing.none, width: ControlSize.sm.height, height: ControlSize.sm.height, alignItems: 'center', justifyContent: 'center' },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      height: ControlSize.md.height,
      maxWidth: 220,
      paddingLeft: Spacing.md,
      paddingRight: Spacing.xs,
      borderRadius: Math.min(radius * 1.6, ControlSize.md.height / 2),
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : withAlpha(Palette.white, 0.85),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(color, isDark ? 0.4 : 0.25),
    },
    flat: {
      flexGrow: 0,
      flexShrink: 0,
      justifyContent: 'center',
      borderRadius: 0,
      borderWidth: 0,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: theme.border,
      backgroundColor: 'transparent',
    },
    flatRunSlot: { flexShrink: 1, minWidth: 0 },
    run: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flexShrink: 1 },
    title: { ...Typography.body2, fontWeight: '700', color: theme.text, flexShrink: 1, minWidth: 0 },
    edit: { width: 28, height: 28, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
    iconColor: { color },
    editColor: { color: theme.textSecondary },
    disabled: { opacity: 0.5 },
  });
