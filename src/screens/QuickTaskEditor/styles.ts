import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    content: { ...screenRhythm, gap: Spacing.base },
    // Preview mirrors the Home dock: eyebrow, the real task pill, then hint + target.
    previewRow: {
      gap: Spacing.sm,
      alignItems: 'center',
      padding: Spacing.base,
      borderRadius: BorderRadius.xl,
      backgroundColor: theme.primaryLight,
    },
    previewInfo: { gap: Spacing.sm, alignItems: 'center' },
    previewEyebrow: {
      ...Typography.caption,
      fontWeight: '700',
      letterSpacing: 0.6,
      color: theme.textSecondary,
    },
    previewHint: { ...Typography.body2, color: theme.text, textAlign: 'center' },
  }),
});
