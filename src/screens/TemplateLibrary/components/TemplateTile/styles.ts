import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { mix, readableHue, withAlpha } from '@/screens/EveSenseShared';

export const createTileStyles = (
  theme: ThemeColors,
  color: string,
  isDark: boolean,
) =>
  StyleSheet.create({
    container: { width: '48.3%' },
    tile: {
      minHeight: 200,
      borderRadius: BorderRadius.lg,
      overflow: 'hidden',
      padding: Spacing.md,
      gap: Spacing.sm,
      backgroundColor: theme.card,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(color, isDark ? 0.45 : 0.25),
    },
    title: {
      ...Typography.body,
      fontWeight: '700',
      letterSpacing: -0.2,
      color: theme.text,
      marginTop: Spacing.xs,
    },
    summary: { ...Typography.caption, color: theme.textSecondary },
    footer: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
    badge: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: 3,
      borderRadius: BorderRadius.pill,
      backgroundColor: withAlpha(color, isDark ? 0.3 : 0.12),
    },
    badgeText: {
      ...Typography.caption,
      fontSize: 11,
      fontWeight: '700',
      color: isDark
        ? Palette.white
        : readableHue(color, mix(color, 0.12, theme.card)),
    },
    featured: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: 170,
      borderRadius: BorderRadius.lg,
      overflow: 'hidden',
      padding: Spacing.lg,
      gap: Spacing.md,
      backgroundColor: color,
      shadowColor: color,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.32,
      shadowRadius: 20,
      elevation: 8,
    },
    featuredText: { flex: 1, gap: Spacing.xs },
    eyebrow: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 3,
      borderRadius: BorderRadius.pill,
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    eyebrowText: {
      ...Typography.caption,
      fontSize: 11,
      fontWeight: '700',
      color: Palette.white,
    },
    onColor: { color: Palette.white },
    featuredTitle: {
      ...Typography.h2,
      fontWeight: '800',
      letterSpacing: -0.5,
      color: Palette.white,
    },
    featuredSummary: { ...Typography.body2, color: 'rgba(255, 255, 255, 0.92)' },
    featuredAction: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: Spacing.xs,
      marginTop: Spacing.xs,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs + 2,
      borderRadius: BorderRadius.pill,
      backgroundColor: Palette.white,
    },
    featuredActionText: { ...Typography.body2, fontWeight: '700', color },
    featuredIcon: {
      width: 84,
      height: 84,
      borderRadius: BorderRadius.lg,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.18)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(255, 255, 255, 0.35)',
    },
  });
