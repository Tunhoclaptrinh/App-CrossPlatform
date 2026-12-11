import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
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
});

export const createStyles = (
  theme: ThemeColors,
) => ({
  ...createEveSenseStyles(theme),
  ...localStyles,
  // Category filters use the same unfilled underline as Activity.
  ...StyleSheet.create({
    categoryChipsScroll: { flexDirection: 'row', alignItems: 'center', gap: Spacing.base },
    filter: { height: Spacing.xxl, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
    activeFilter: { borderBottomColor: theme.primary },
    filterText: { ...Typography.body2, color: theme.textSecondary },
    activeFilterText: { color: theme.text, fontWeight: '700' },
  }),
});
