import { StyleSheet } from 'react-native';
import { Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';

export const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  photo: { width: '100%', height: '100%' },
  shadeLight: { backgroundColor: 'rgba(255, 255, 255, 0.38)' },
  shadeDark: { backgroundColor: 'rgba(15, 23, 42, 0.45)' },
});

export const createBannerStyles = (theme: ThemeColors, isDark: boolean, radius: RadiusPresetConfig) =>
  StyleSheet.create({
    card: {
      minHeight: 124,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      paddingHorizontal: Spacing.lg,
      paddingVertical: Spacing.base,
      overflow: 'hidden',
      borderRadius: Math.min(radius.card * 1.8, 32),
      backgroundColor: isDark ? Palette.slate[900] : Palette.white,
    },
    copy: { flex: 1, gap: Spacing.xxs },
    eyebrow: { ...Typography.caption, fontWeight: '800', color: theme.text },
    title: { ...Typography.h2, fontWeight: '800', color: theme.text },
    subtitle: { ...Typography.body2, color: theme.text },
    link: { ...Typography.body2, fontWeight: '700', marginTop: Spacing.xs },
  });
