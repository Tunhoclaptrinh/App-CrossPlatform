import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    root: { gap: Spacing.md },
    empty: { gap: Spacing.sm },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    barText: { ...Typography.body2, fontWeight: '700', color: theme.text, flexShrink: 1 },
    filters: { flexDirection: 'row', gap: Spacing.base },
    filter: { height: Spacing.xxl, justifyContent: 'center' },
    filterText: { ...Typography.body2, color: theme.textSecondary },
    filterSelected: { fontWeight: '700', color: theme.text },
    rowIcon: {
      width: 36,
      height: 36,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.surfaceSubtle,
    },
    failedText: { color: theme.errorText },
    reminderText: { flex: 1 },
    reminderTitle: { ...Typography.body2, color: theme.text },
    hint: { ...Typography.caption, color: theme.textSecondary },
    message: { ...Typography.caption, color: theme.textSecondary, textAlign: 'center' },
  });
