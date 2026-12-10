import { StyleSheet } from 'react-native';
import { Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';
import { withAlpha } from '@/screens/EveSenseShared';

export const createTileStyles = (theme: ThemeColors, isDark: boolean, radius: RadiusPresetConfig) =>
  StyleSheet.create({
    container: { width: '48.3%' },
    tile: {
      minHeight: 164,
      borderRadius: Math.min(radius.card * 1.8, 32),
      padding: Spacing.base,
      gap: Spacing.xs,
      backgroundColor: isDark ? Palette.slate[900] : Palette.white,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(theme.primary, isDark ? 0.4 : 0.16),
    },
    title: {
      ...Typography.body,
      fontWeight: '800',
      letterSpacing: -0.2,
      color: theme.text,
      marginTop: Spacing.sm,
    },
    summary: { ...Typography.caption, color: theme.textSecondary },
    footer: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
    badgeText: { ...Typography.caption, fontSize: 11, fontWeight: '700', color: theme.textSecondary },
  });
