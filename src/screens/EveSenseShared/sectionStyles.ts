import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createSectionStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    label: {
      ...Typography.caption,
      fontWeight: '700',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
      color: theme.textSecondary,
      paddingHorizontal: Spacing.base,
      marginBottom: -Spacing.xs,
    },
    disclosure: { gap: Spacing.sm },
    // The screen gap spaces groups; the list's own bottom margin would double it.
    group: { marginBottom: Spacing.none },
  });
