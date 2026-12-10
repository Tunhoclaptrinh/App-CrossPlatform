import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createHitlStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    body: { gap: Spacing.md, paddingBottom: Spacing.base },
    summaryRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      gap: Spacing.md,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    summaryLabel: { ...Typography.body2, color: theme.textSecondary },
    summaryValue: { ...Typography.body2, fontWeight: '700', color: theme.text, flexShrink: 1, textAlign: 'right' },
    options: { gap: Spacing.sm },
    status: { ...Typography.body2, color: theme.text, textAlign: 'center' },
    countdown: { ...Typography.caption, color: theme.textSecondary, textAlign: 'center' },
  });
