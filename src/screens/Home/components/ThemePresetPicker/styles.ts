import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) => StyleSheet.create({
  description: { color: theme.textSecondary },
});
