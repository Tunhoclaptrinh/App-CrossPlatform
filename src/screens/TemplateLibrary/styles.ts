import { StyleSheet } from 'react-native';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';

const localStyles = StyleSheet.create({
  categoryRail: {
    flexGrow: 0,
    flexShrink: 0,
  },
});

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...localStyles,
});
