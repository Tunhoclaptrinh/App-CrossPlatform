import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.md },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    title: { flex: 1, ...Typography.subtitle, color: theme.text },
    text: { ...Typography.body2, color: theme.textSecondary },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
    icon: {
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surface,
    },
    details: {
      gap: Spacing.sm,
      paddingTop: Spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    rail: { flexGrow: 0 },
    railContent: { gap: Spacing.sm, paddingVertical: Spacing.xs },
  });
