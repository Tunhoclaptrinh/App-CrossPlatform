import { StyleSheet } from 'react-native';
import { Spacing, Typography, BorderRadius } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.sm },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    text: { ...Typography.caption, color: theme.textSecondary },
    callout: {
      flexDirection: 'row',
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: theme.border,
    },
    warning: {
      gap: Spacing.xs,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.surfaceSubtle,
    },
    // A divider instead of a box inside the box.
    model: {
      gap: Spacing.sm,
      paddingTop: Spacing.md,
      borderTopWidth: 1,
      borderColor: theme.border,
    },
    modelTitle: { ...Typography.caption, fontWeight: '700', color: theme.textSecondary },
    links: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    stats: { flexDirection: 'row', gap: Spacing.sm },
    modelRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    modelText: { flex: 1, gap: Spacing.xxs },
    modelName: { ...Typography.body2, fontWeight: '700', color: theme.text },
    stat: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: Spacing.sm,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: theme.border,
    },
    statValue: { ...Typography.body2, fontWeight: '700', color: theme.text },
    statLabel: { ...Typography.caption, color: theme.textSecondary },
  });
