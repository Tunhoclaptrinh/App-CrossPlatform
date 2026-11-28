import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    previewRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.base,
      marginBottom: Spacing.xs,
    },
    previewWidget: { width: 156 },
    previewInfo: { flex: 1, gap: Spacing.sm, alignItems: 'flex-start' },
    previewEyebrow: {
      ...Typography.caption,
      fontWeight: '700',
      letterSpacing: 0.6,
      color: theme.textSecondary,
    },
    previewHint: { ...Typography.body2, color: theme.text },
  }),
});
