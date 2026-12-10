import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createSectionStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    label: {
      ...Typography.caption,
      fontWeight: '700',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: theme.textSecondary,
      paddingHorizontal: Spacing.xs,
      marginBottom: -Spacing.xs,
    },
    disclosure: { gap: Spacing.sm },
  });
