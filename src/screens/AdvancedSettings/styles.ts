import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (_theme: ThemeColors) =>
  StyleSheet.create({
    content: {
      flexGrow: 1,
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.xs,
      paddingBottom: Spacing.huge,
      gap: Spacing.lg,
    },
    section: { gap: Spacing.sm },
  });
