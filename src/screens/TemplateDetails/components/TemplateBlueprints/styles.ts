import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { useThemeMode } from '@/hooks';

type Theme = ReturnType<typeof useThemeMode>['theme'];

export const createStyles = (theme: Theme, radius: number) =>
  StyleSheet.create({
    card: {
      backgroundColor: theme.card,
      borderRadius: radius,
      padding: Spacing.md,
      gap: Spacing.xxs,
    },
    title: { ...Typography.body2, fontWeight: '700', color: theme.text },
    provider: { ...Typography.caption, color: theme.textSecondary },
  });
