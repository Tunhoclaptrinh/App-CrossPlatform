import { StyleSheet } from 'react-native';
import { Palette, Spacing, Typography } from '@/constants';
import { readableAccentColor } from '@/utils';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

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
  libraryIntroText: { ...Typography.body2, fontWeight: '700' },
});

export const createStyles = (theme: ThemeColors, isDark: boolean) => ({
  ...createEveSenseStyles(theme),
  ...localStyles,
  // Solid selected chip, plain unselected ones: readable over the page tint.
  ...StyleSheet.create({
    chip: { backgroundColor: isDark ? Palette.slate[900] : Palette.white },
    chipSelected: { backgroundColor: readableAccentColor(theme), borderColor: readableAccentColor(theme) },
    chipLabelSelected: { color: isDark ? Palette.slate[900] : Palette.white },
  }),
});
