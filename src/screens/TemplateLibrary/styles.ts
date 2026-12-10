import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';

const localStyles = StyleSheet.create({
  categoryRail: {
    flexGrow: 0,
    flexShrink: 0,
  },
  templateGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.md,
  },
  headerLeft: { minWidth: 0, marginRight: Spacing.sm },
  libraryIntroText: { ...Typography.body2, marginTop: Spacing.xs },
});

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...localStyles,
});
