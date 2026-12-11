import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';
import { readableAccentColor } from '@/utils/colorContrast';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors, cardRadius: number = BorderRadius.xl) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    content: { ...screenRhythm, gap: Spacing.base },
    group: { marginBottom: Spacing.none },
    required: {
      ...Typography.caption,
      fontWeight: '700',
      color: readableAccentColor(theme),
    },
    optional: { ...Typography.caption, color: theme.textSecondary },
    // One quiet strip instead of three boxes.
    stats: {
      flexDirection: 'row',
      // Inner tiles sit one step tighter than the cards around them.
      borderRadius: Math.min(cardRadius, BorderRadius.xl + Spacing.xs + Spacing.xxs),
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.card,
    },
    stat: { flex: 1, alignItems: 'center', paddingVertical: Spacing.sm },
    statValue: { ...Typography.subtitle, fontWeight: '700', color: theme.text },
    statLabel: { ...Typography.caption, color: theme.textSecondary },
  }),
});
