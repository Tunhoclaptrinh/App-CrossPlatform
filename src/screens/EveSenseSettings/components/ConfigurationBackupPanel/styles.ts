import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';

export const createStyles = () => StyleSheet.create({
  importSection: { gap: Spacing.md },
  preview: { gap: Spacing.sm },
  input: { minHeight: Spacing.massive * 2, maxHeight: Spacing.massive * 4, textAlignVertical: 'top' },
});
