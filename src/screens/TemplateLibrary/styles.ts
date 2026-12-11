import { StyleSheet } from 'react-native';
import { Palette, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';
import type { useSegmentedLook } from '@/screens/EveSenseShared/segmented';

const localStyles = StyleSheet.create({
  categoryRail: {
    flexGrow: 0,
    flexShrink: 0,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.sm,
  },
  headerLeft: { minWidth: 0, marginRight: Spacing.sm },
  // Tighter than the base layout's section gap: chips, card and grid are one list.
  content: { ...screenRhythm, gap: Spacing.md },
});

export const createStyles = (
  theme: ThemeColors,
  isDark: boolean,
  look: ReturnType<typeof useSegmentedLook>,
) => ({
  ...createEveSenseStyles(theme),
  ...localStyles,
  // Soft accent for the selected chip (same as the segmented controls).
  ...StyleSheet.create({
    chip: { backgroundColor: isDark ? Palette.slate[900] : Palette.white },
    chipSelected: {
      backgroundColor: look.activeThumbColor,
      borderColor: look.activeBorderColor,
    },
    chipLabelSelected: { color: look.activeColor, fontWeight: '700' },
  }),
});
