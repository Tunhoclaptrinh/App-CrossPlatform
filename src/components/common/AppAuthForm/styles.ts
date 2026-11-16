import { StyleSheet } from 'react-native';
import { Spacing, type ThemeColors } from '@/constants';

export const createAuthFormStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    form: { gap: Spacing.md },
    error: { color: theme.errorText },
  });
