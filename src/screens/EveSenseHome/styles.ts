import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils';
import { mix, readableHue, withAlpha } from '@/screens/EveSenseShared';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

/**
 * @param bottomClearance space kept free above the floating tab bar so the
 *   one-screen Home ends exactly at the nav (see `useTabBarIndicatorInsets`).
 */
export const createStyles = (theme: ThemeColors, bottomClearance: number, tileRadius: number = BorderRadius.md) => {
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
    // Saved tasks scroll sideways inside the capture panel.
    dockRail: {
      flexGrow: 0,
      marginHorizontal: Spacing.md,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
    },
    // `flexGrow` lets a few tasks share the whole width; more of them scroll.
    dockRow: { flexGrow: 1, flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.xxs },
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
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
};
