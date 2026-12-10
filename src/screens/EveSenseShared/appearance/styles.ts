import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';

const SWATCH = 40;

export const styles = StyleSheet.create({
  fill: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});

export const createSheetStyles = (theme: ThemeColors, radius: RadiusPresetConfig, isDark: boolean) =>
  StyleSheet.create({
    // Opaque even on the glass surface, so the screen behind never muddies the swatches.
    sheet: { backgroundColor: isDark ? Palette.slate[900] : Palette.white },
    preview: {
      height: 164,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: Spacing.sm,
      marginBottom: Spacing.base,
      borderRadius: radius.card,
      backgroundColor: theme.surfaceSubtle,
    },
    section: { gap: Spacing.sm, marginBottom: Spacing.base },
    sectionTitle: { ...Typography.body2, fontWeight: '700', color: theme.text },
    row: { flexDirection: 'row', gap: Spacing.sm },
    scene: {
      flex: 1,
      height: 52,
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: Spacing.xs,
      borderRadius: Math.min(radius.control, 18),
      borderWidth: 2,
      borderColor: theme.border,
    },
    sceneSelected: { borderColor: theme.primary, borderWidth: 3 },
    sceneLabel: { ...Typography.caption, fontWeight: '700', color: theme.text },
    dots: { flexDirection: 'row', justifyContent: 'space-between' },
    dot: {
      width: SWATCH,
      height: SWATCH,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    switches: { gap: Spacing.sm },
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
    eyebrow: { ...Typography.caption, fontWeight: '700', color: theme.textSecondary },
    title: { ...Typography.h2, fontWeight: '800', color: theme.text },
    subtitle: { ...Typography.body2, color: theme.textSecondary },
    link: { ...Typography.body2, fontWeight: '700', marginTop: Spacing.xs },
  });
