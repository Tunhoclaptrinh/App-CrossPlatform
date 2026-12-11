import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createStyles = (theme: ThemeColors) => StyleSheet.create({
  notice: {
    flexDirection: 'row',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surfaceSubtle,
  },
  noticeText: { flex: 1 },
  field: { gap: Spacing.xs },
  body: { gap: Spacing.md },
  importSection: { gap: Spacing.md },
  preview: { gap: Spacing.sm },
  input: { minHeight: Spacing.massive * 2, maxHeight: Spacing.massive * 4, textAlignVertical: 'top' },
});
