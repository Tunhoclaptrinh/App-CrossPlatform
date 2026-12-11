import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    root: { gap: Spacing.md },
    meta: { ...Typography.caption, color: theme.textSecondary },
    warning: { ...Typography.caption, color: theme.warningText },
    message: { ...Typography.caption, color: theme.textSecondary },
    body: { ...Typography.body, color: theme.text },
    photo: {
      width: '100%',
      aspectRatio: 4 / 3,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.surfaceSubtle,
    },
    block: {
      gap: Spacing.xs,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.surfaceSubtle,
    },
    blockTitle: { ...Typography.subtitle2, color: theme.text },
    fieldRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.md },
    fieldValue: { ...Typography.body2, color: theme.text, flexShrink: 1, textAlign: 'right' },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    grow: { flex: 1 },
    // A one-word title would otherwise draw the button as a circle.
    saveButton: { minWidth: Spacing.base * 7 },
    wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.xs },
    pickers: { flexDirection: 'row', gap: Spacing.sm },
  });
