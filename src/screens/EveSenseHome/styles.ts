import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils';
import { mix, readableHue, withAlpha } from '@/screens/EveSenseShared';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

/**
 * @param bottomClearance space kept free above the floating tab bar so the
 *   one-screen Home ends exactly at the nav (see `useTabBarIndicatorInsets`).
 */
export const createStyles = (theme: ThemeColors, bottomClearance: number, tileRadius: number = BorderRadius.md, isDark = false) => {
  const accent = readableAccentColor(theme);
  return StyleSheet.create({
    contentContainer: {
      ...screenRhythm,
      flexGrow: 1,
      paddingBottom: bottomClearance,
      gap: Spacing.base,
    },
    // Instagram-like: logo hugs the wordmark instead of the 70 dp slot.
    headerLeft: { minWidth: 0, marginRight: Spacing.sm },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    headerBrandBadge: {
      width: ControlSize.sm.height,
      height: ControlSize.sm.height,
      borderRadius: tileRadius,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primaryLight,
    },
    routingChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.sm.height,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.pill,
      paddingRight: Spacing.xs,
    },
    routingChipText: {
      ...Typography.caption,
      color: accent,
      fontWeight: '700',
    },
    storyRail: { flexGrow: 0, marginHorizontal: -Spacing.md },
    storyScroll: {
      flexDirection: 'row',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs,
    },
    // One-screen Home: the capture area takes whatever height is left.
    captureArea: { flex: 1 },
    dock: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    // AppScrollView sets flexGrow: 0 itself, which would win over `flex`.
    // The rail reaches the screen edge and its content is padded by the width of
    // the soft edge, so nothing at rest (or at the end) is dimmed.
    dockRail: { flexGrow: 1, flexShrink: 1, flexBasis: 0, marginLeft: -Spacing.md },
    dockRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md },
    recentLink: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      height: ControlSize.md.height,
      paddingLeft: Spacing.md,
      paddingRight: Spacing.sm,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : withAlpha(Palette.white, 0.85),
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(theme.primary, isDark ? 0.4 : 0.25),
    },
    recentLinkText: { ...Typography.caption, fontWeight: '700', color: accent },
    recentDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: theme.successText },
    recentDotFailed: { backgroundColor: Palette.amber[600] },
    dockEmpty: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      height: ControlSize.md.height,
      paddingHorizontal: Spacing.base,
      borderRadius: BorderRadius.pill,
      backgroundColor: withAlpha(theme.primary, 0.14),
    },
    dockEmptyText: {
      ...Typography.body2,
      fontWeight: '700',
      color: readableHue(accent, mix(theme.primary, 0.14, theme.card)),
    },
    dockAdd: {
      width: ControlSize.md.height,
      height: ControlSize.md.height,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(theme.primary, 0.12),
    },
    recentError: { ...Typography.caption, color: theme.error },
  });
};
