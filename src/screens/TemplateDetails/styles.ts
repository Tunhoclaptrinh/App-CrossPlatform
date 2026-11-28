import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
    detailText: { flex: 1, gap: Spacing.xxs },
    detailTitle: { fontWeight: '700' },
  }),
});
