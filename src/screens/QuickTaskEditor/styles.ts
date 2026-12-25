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
      gap: Spacing.xs,
    },
    providerAsk: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: Spacing.md,
    },
    providerAskText: { ...Typography.caption, color: theme.textSecondary },
    aiNoticeText: { ...Typography.caption, color: theme.errorText },
    content: { ...screenRhythm, gap: Spacing.base },
    // The screen gap already spaces the groups.
    group: { marginBottom: Spacing.none },
    groupField: {
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.sm,
    },
    configName: { flexShrink: 1 },
    descriptionField: { gap: Spacing.xs },
    descriptionHint: { ...Typography.caption, color: theme.textSecondary },
    // Mirrors the Home dock: the real task pill, then where it will appear.
    previewRow: {
      flexDirection: 'row',
      gap: Spacing.md,
      alignItems: 'center',
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.xl,
      backgroundColor: mix(theme.primary, 0.07, theme.card),
    },
    previewHint: {
      ...Typography.caption,
      flex: 1,
      color: theme.textSecondary,
    },
  }),
});
