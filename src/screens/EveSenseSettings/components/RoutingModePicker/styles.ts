import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.sm },
    list: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
    option: {
      flexGrow: 1,
      minHeight: ControlSize.md.height,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
    },
    selected: { borderColor: theme.primary, backgroundColor: theme.primary },
    optionText: { ...Typography.body2, fontWeight: '700', color: theme.text },
    description: { ...Typography.body2, color: theme.textSecondary, paddingHorizontal: Spacing.xs },
    error: { ...Typography.caption, color: theme.errorText },
    footer: { ...Typography.caption, color: theme.textSecondary, paddingHorizontal: Spacing.xs },
  });
