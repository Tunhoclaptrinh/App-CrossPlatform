import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    content: {
      flexGrow: 1,
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.xs,
      paddingBottom: Spacing.massive * 2 + Spacing.base,
      gap: Spacing.base,
    },
    error: { color: theme.error },
    headerLeft: { minWidth: 0, marginRight: Spacing.sm },
  });
