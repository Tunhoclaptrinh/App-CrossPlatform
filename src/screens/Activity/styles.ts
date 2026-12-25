import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { mix } from '@/screens/EveSenseShared/color';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors, isDark = false) =>
  StyleSheet.create({
    segmentUnderline: {
      borderRadius: 0,
      borderWidth: 0,
      borderBottomWidth: 2,
      shadowOpacity: 0,
      elevation: 0,
    },
    segmentBadge: {
      minWidth: 20,
      alignItems: 'center',
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? Palette.slate[800] : Palette.slate[100],
    },
    segmentBadgeActive: {
      backgroundColor: isDark ? Palette.slate[900] : Palette.white,
    },
    content: {
      ...screenRhythm,
      flexGrow: 1,
      paddingBottom: Spacing.massive * 2 + Spacing.base,
      gap: Spacing.base,
    },
    emptyIllustration: { width: 2 * Spacing.massive, height: 2 * Spacing.massive },
    // Same notice as the Sent tab's read error, so every tab fails the same way.
    errorNotice: {
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      borderLeftWidth: Spacing.xs,
      borderLeftColor: theme.errorText,
      backgroundColor: mix(theme.error, isDark ? 0.14 : 0.06, theme.card),
    },
    errorHeading: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm },
    error: { color: theme.errorText, flex: 1 },
    headerLeft: { minWidth: 0, marginRight: Spacing.sm },
  });
