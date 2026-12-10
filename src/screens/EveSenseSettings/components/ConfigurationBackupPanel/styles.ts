import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';

export const createStyles = () => StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  headerTitle: { flex: 1, fontWeight: '700' },
  importSection: { gap: Spacing.md },
  preview: { gap: Spacing.sm },
  input: { minHeight: Spacing.massive * 2, maxHeight: Spacing.massive * 4, textAlignVertical: 'top' },
});
