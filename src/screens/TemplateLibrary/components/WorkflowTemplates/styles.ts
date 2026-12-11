import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { useThemeMode } from '@/hooks';

type Theme = ReturnType<typeof useThemeMode>['theme'];

export const createStyles = (theme: Theme, radius: number) =>
  StyleSheet.create({
    section: { gap: Spacing.xs },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    card: {
      backgroundColor: theme.card,
      borderRadius: radius,
      padding: Spacing.md,
      gap: Spacing.xxs,
    },
    title: { ...Typography.body2, fontWeight: '700', color: theme.text },
    meta: { ...Typography.caption, color: theme.textSecondary },
    actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
    sheet: { gap: Spacing.sm },
    input: { minHeight: 120, textAlignVertical: 'top' },
  });
