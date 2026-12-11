import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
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
    error: { color: theme.error },
    headerLeft: { minWidth: 0, marginRight: Spacing.sm },
  });
