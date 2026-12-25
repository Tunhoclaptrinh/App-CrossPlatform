import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';
import { withAlpha } from '@/screens/EveSenseShared';

export const createTileStyles = (theme: ThemeColors, isDark: boolean, radius: RadiusPresetConfig) =>
  StyleSheet.create({
    container: { width: '48.3%' },
    tile: {
      flex: 1,
      borderRadius: Math.min(radius.card * 1.2, 22),
      padding: Spacing.sm,
      gap: Spacing.xs,
      backgroundColor: isDark ? Palette.slate[900] : Palette.white,
      borderWidth: 1,
      borderColor: withAlpha(theme.primary, isDark ? 0.4 : 0.2),
    },
    badge: {
      alignSelf: 'flex-start',
      marginTop: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : Palette.slate[100],
    },
    usage: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      marginTop: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.pill,
      backgroundColor: withAlpha(theme.primary, isDark ? 0.24 : 0.12),
    },
    usageDot: { width: 6, height: 6, borderRadius: BorderRadius.circle, backgroundColor: theme.primary },
    usageText: { ...Typography.caption, fontSize: 11, fontWeight: '700', color: theme.primary },
    badgeText: { ...Typography.caption, fontSize: 11, fontWeight: '700', color: theme.textSecondary },
    title: {
      ...Typography.body,
      fontWeight: '800',
      letterSpacing: -0.2,
      color: theme.text,
    },
    summary: { ...Typography.caption, color: theme.textSecondary },
  });
