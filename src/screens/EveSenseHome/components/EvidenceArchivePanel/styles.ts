import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    panel: { gap: Spacing.md },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    title: { flex: 1 },
    row: { gap: Spacing.sm },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    body: {
      gap: Spacing.sm,
      borderTopWidth: 1,
      borderColor: theme.border,
      paddingTop: Spacing.md,
    },
    message: {
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surface,
    },
    secondary: { ...Typography.caption, color: theme.textSecondary },
    image: {
      width: '100%',
      aspectRatio: 1,
      backgroundColor: theme.background,
      borderRadius: BorderRadius.md,
    },
    error: { color: theme.errorText },
    button: { minHeight: ControlSize.md.height },
  });
