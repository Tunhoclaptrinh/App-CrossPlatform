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
  dangerButton: { borderColor: theme.errorText },
  dangerButtonText: { color: theme.errorText },
});
