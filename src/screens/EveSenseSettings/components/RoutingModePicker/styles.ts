import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { mix } from '@/screens/EveSenseShared/color';
import { readableAccentColor } from '@/utils/colorContrast';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.sm },
    // Same shape as the other choice bars: a soft accent thumb on a clean track.
    list: {
      flexDirection: 'row',
      gap: Spacing.xs,
      padding: Spacing.xs,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: mix(theme.primary, 0.12, theme.card),
      backgroundColor: theme.card,
    },
    option: {
      flexGrow: 1,
      minHeight: ControlSize.md.height,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    selected: {
      borderColor: mix(theme.primary, 0.22, theme.card),
      backgroundColor: mix(theme.primary, 0.11, theme.card),
    },
    optionText: { ...Typography.body2, fontWeight: '700', color: theme.textSecondary },
    optionTextSelected: { color: readableAccentColor(theme) },
    descriptions: { gap: Spacing.xs },
    description: {
      ...Typography.body2,
      color: theme.textSecondary,
      paddingHorizontal: Spacing.xs,
    },
    descriptionName: { fontWeight: '700', paddingHorizontal: Spacing.none },
    descriptionSelected: { color: theme.text },
    error: { ...Typography.caption, color: theme.errorText },
  });
