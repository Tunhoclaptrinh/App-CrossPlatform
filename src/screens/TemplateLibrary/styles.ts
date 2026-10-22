import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    content: {
      padding: Spacing.lg,
      paddingBottom: Spacing.xxxl,
      gap: Spacing.lg,
    },
    card: { gap: Spacing.md },
    row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    icon: {
      alignSelf: 'flex-start',
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.primaryLight,
    },
  });
