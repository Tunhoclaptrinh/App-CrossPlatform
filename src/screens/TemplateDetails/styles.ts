import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors, cardRadius: number = BorderRadius.xl) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    content: { ...screenRhythm, gap: Spacing.base },
    detailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
    detailText: { flex: 1, gap: Spacing.xxs },
    detailTitle: { fontWeight: '700' },
    stats: { flexDirection: 'row', gap: Spacing.sm },
    stat: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: Spacing.sm,
      // Inner tiles sit one step tighter than the cards around them.
      borderRadius: Math.min(cardRadius, BorderRadius.xl + Spacing.xs + Spacing.xxs),
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
    },
    statValue: { ...Typography.subtitle, fontWeight: '700', color: theme.text },
    statLabel: { ...Typography.caption, color: theme.textSecondary },
  }),
});
