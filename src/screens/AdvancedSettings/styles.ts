import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (_theme: ThemeColors) =>
  StyleSheet.create({
    content: {
      ...screenRhythm,
      flexGrow: 1,
      paddingBottom: Spacing.huge,
      gap: Spacing.lg,
    },
    section: { gap: Spacing.md },
    group: { marginBottom: Spacing.none },
  });
