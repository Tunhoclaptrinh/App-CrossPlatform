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
    stats: { flexDirection: 'row', gap: Spacing.sm },
    modelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    modelText: { flex: 1, gap: Spacing.xxs },
    modelName: { ...Typography.body2, fontWeight: '700', color: theme.text },
    stat: {
      flex: 1,
      gap: Spacing.xxs,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    statValue: { ...Typography.subtitle, fontWeight: '700', color: theme.text },
    statLabel: { ...Typography.caption, color: theme.textSecondary },
  });
