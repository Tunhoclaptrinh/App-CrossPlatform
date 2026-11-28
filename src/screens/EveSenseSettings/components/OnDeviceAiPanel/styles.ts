import { StyleSheet } from 'react-native';
import { Spacing, Typography, BorderRadius } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.sm },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    title: { flex: 1, ...Typography.subtitle, fontWeight: '700', color: theme.text },
    text: { ...Typography.body2, color: theme.textSecondary },
    warning: {
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      gap: Spacing.sm,
      backgroundColor: theme.surface,
    },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  });
