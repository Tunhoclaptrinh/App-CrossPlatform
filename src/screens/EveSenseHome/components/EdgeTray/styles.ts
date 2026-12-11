import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';
import { withAlpha } from '@/screens/EveSenseShared';

export const createEdgeStyles = (theme: ThemeColors, isDark: boolean, radius: RadiusPresetConfig) => {
  const solid = isDark ? Palette.slate[900] : Palette.white;
  return {
    ...StyleSheet.create({
      // Wider than the visible handle: a drag can start clear of Android's edge back gesture.
      anchor: { position: 'absolute', right: -Spacing.base, top: '58%', width: 52, alignItems: 'flex-end' },
      handle: {
        width: 16,
        height: 68,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: solid,
        borderTopLeftRadius: BorderRadius.md,
        borderBottomLeftRadius: BorderRadius.md,
        elevation: 4,
      },
      grip: { width: 4, height: 28, borderRadius: 2, backgroundColor: theme.primary },
      veil: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)' },
      tray: { flex: 1, alignItems: 'flex-end', justifyContent: 'center', paddingRight: Spacing.sm },
      panel: {
        width: 96,
        gap: Spacing.md,
        paddingVertical: Spacing.md,
        alignItems: 'center',
        borderRadius: Math.min(radius.control * 2, 48),
        backgroundColor: solid,
      },
      manage: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
      item: { width: 84, alignItems: 'center', gap: Spacing.xs },
      itemIcon: {
        width: 52,
        height: 52,
        borderRadius: Math.min(radius.control * 1.6, 26),
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: withAlpha(theme.primary, 0.12),
      },
      itemLabel: { ...Typography.caption, textAlign: 'center', color: theme.text, fontWeight: '600' },
    }),
    hitSlop: { top: 8, bottom: 8, left: 36, right: 0 },
  };
};
