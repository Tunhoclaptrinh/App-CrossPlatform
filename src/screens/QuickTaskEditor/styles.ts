import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';
import { mix } from '@/screens/EveSenseShared/color';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    aiNotice: {
      alignItems: 'flex-start',
      padding: Spacing.md,
      gap: Spacing.xs,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: theme.error,
    },
    aiNoticeText: { ...Typography.caption, color: theme.errorText },
    content: { ...screenRhythm, gap: Spacing.base },
    // The screen gap already spaces the groups.
    group: { marginBottom: Spacing.none },
    groupField: {
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.sm,
    },
    configName: { flexShrink: 1 },
    // Mirrors the Home dock: the real task pill, then where it will appear.
    previewRow: {
      gap: Spacing.md,
      alignItems: 'center',
      paddingVertical: Spacing.lg,
      paddingHorizontal: Spacing.base,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderColor: mix(theme.primary, 0.14, theme.card),
      backgroundColor: mix(theme.primary, 0.07, theme.card),
    },
    previewHint: {
      ...Typography.caption,
      color: theme.textSecondary,
      textAlign: 'center',
    },
  }),
});
