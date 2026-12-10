import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    // Preview mirrors the Home dock: eyebrow, the real task pill, then hint + target.
    previewRow: {
      gap: Spacing.sm,
      alignItems: 'flex-start',
      marginBottom: Spacing.xs,
    },
    previewInfo: { gap: Spacing.sm, alignItems: 'flex-start' },
    previewEyebrow: {
      ...Typography.caption,
      fontWeight: '700',
      letterSpacing: 0.6,
      color: theme.textSecondary,
    },
    previewHint: { ...Typography.body2, color: theme.text },
  }),
});
