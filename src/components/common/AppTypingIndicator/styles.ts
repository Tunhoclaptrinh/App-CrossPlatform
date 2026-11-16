import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, type ThemeColors } from '@/constants';

export const createTypingStyles = (theme: ThemeColors, dotSize: number) =>
  StyleSheet.create({
    row: { alignItems: 'flex-start', marginVertical: Spacing.xs },
    bubble: {
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.md,
      borderRadius: BorderRadius.lg,
      borderBottomLeftRadius: Spacing.xs,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
    },
    dots: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    dot: {
      width: dotSize,
      height: dotSize,
      borderRadius: dotSize / 2,
      backgroundColor: theme.textSecondary,
    },
  });
