import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    root: { gap: Spacing.md },
    bar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    barText: { ...Typography.body2, fontWeight: '700', color: theme.text, flexShrink: 1 },
    hint: { ...Typography.caption, color: theme.textSecondary },
    message: { ...Typography.caption, color: theme.textSecondary, textAlign: 'center' },
  });
