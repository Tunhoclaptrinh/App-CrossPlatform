import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    content: {
      flexGrow: 1,
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.xs,
      paddingBottom: Spacing.massive * 2 + Spacing.base,
      gap: Spacing.lg,
    },
    section: { gap: Spacing.sm },
    linkRow: { flexDirection: 'row' },
    headerLeft: { minWidth: 0, marginRight: Spacing.sm },
    groupTitle: {
      ...Typography.caption,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      color: theme.textSecondary,
      paddingHorizontal: Spacing.xs,
    },
    fieldLabel: {
      ...Typography.body2,
      fontWeight: '600',
      color: theme.text,
    },
  }),
});

/** One background swatch per accent option, kept out of inline styles. */
export const createAccentStyles = (colors: string[]) =>
  colors.map(color => StyleSheet.create({ swatch: { backgroundColor: color } }).swatch);
