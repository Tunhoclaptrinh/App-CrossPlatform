import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) => StyleSheet.create({
  entry: { gap: Spacing.xs, borderTopWidth: 1, borderTopColor: theme.border, paddingTop: Spacing.md },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
});
