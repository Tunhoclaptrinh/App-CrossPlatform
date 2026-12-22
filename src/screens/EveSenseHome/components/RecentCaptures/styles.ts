import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { mix, readableHue, withAlpha } from '@/screens/EveSenseShared';

/** Thumbnail size in the one-row `strip` variant (matches the task chips). */
export const STRIP_TILE = 44;

export const createRecentStyles = (
  theme: ThemeColors,
  isDark: boolean,
  color: string = theme.primary,
) => {
  // Opaque card colour: the glass theme makes `theme.card` translucent.
  const base = isDark ? Colors.dark.card : Palette.white;
  const tileBg = mix(color, isDark ? 0.2 : 0.12, base);
  return StyleSheet.create({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    cell: { width: '31.6%' },
    tile: {
      aspectRatio: 1,
      borderRadius: BorderRadius.lg,
      overflow: 'hidden',
      backgroundColor: tileBg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(color, isDark ? 0.35 : 0.2),
    },
    icon: { color: readableHue(color, tileBg) },
    strip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    stripTile: {
      width: STRIP_TILE,
      height: STRIP_TILE,
      borderRadius: BorderRadius.md,
      overflow: 'hidden',
      backgroundColor: tileBg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(color, isDark ? 0.35 : 0.2),
    },
    stripPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    stripDot: {
      position: 'absolute',
      top: Spacing.xs,
      right: Spacing.xs,
      width: 8,
      height: 8,
      borderRadius: BorderRadius.circle,
      borderWidth: 1.5,
      borderColor: base,
    },
    photo: { width: '100%', height: '100%' },
    placeholder: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      paddingBottom: Spacing.lg,
    },
    note: {
      ...Typography.caption,
      color: theme.text,
      textAlign: 'center',
    },
    footer: {
      position: 'absolute',
      left: Spacing.xs,
      bottom: Spacing.xs,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      maxWidth: '90%',
      paddingHorizontal: Spacing.sm,
      paddingVertical: 2,
      borderRadius: BorderRadius.pill,
      backgroundColor: withAlpha(Palette.black, 0.45),
    },
    dot: { width: 6, height: 6, borderRadius: BorderRadius.circle },
    dotSaved: { backgroundColor: Palette.emerald[500] },
    dotQueued: { backgroundColor: Palette.amber[500] },
    age: {
      ...Typography.caption,
      fontWeight: '600',
      color: Palette.white,
    },
  });
};
