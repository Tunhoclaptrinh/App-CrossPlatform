import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils';
import { mix, readableHue, withAlpha } from '@/screens/EveSenseShared';

/**
 * @param bottomClearance space kept free above the floating tab bar so the
 *   one-screen Home ends exactly at the nav (see `useTabBarIndicatorInsets`).
 */
export const createStyles = (theme: ThemeColors, bottomClearance: number) => {
  const accent = readableAccentColor(theme);
  return StyleSheet.create({
    contentContainer: {
      flexGrow: 1,
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.xs,
      paddingBottom: bottomClearance,
      gap: Spacing.base,
    },
    // Instagram-like: logo hugs the wordmark instead of the 70 dp slot.
    headerLeft: { minWidth: 0, marginRight: Spacing.sm },
    headerBrandBadge: {
      width: ControlSize.sm.height,
      height: ControlSize.sm.height,
      borderRadius: BorderRadius.md,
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
      backgroundColor: theme.background,
    },
    routingChipText: {
      ...Typography.caption,
      color: theme.textSecondary,
      fontWeight: '600',
    },
    storyRail: { flexGrow: 0, marginHorizontal: -Spacing.base },
    storyScroll: {
      flexDirection: 'row',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs,
    },
    // One-screen Home: the capture area takes whatever height is left.
    captureArea: { flex: 1 },
    dock: { gap: Spacing.md },
    dockGroup: { gap: Spacing.sm },
    dockLabel: {
      ...Typography.caption,
      fontWeight: '700',
      letterSpacing: 0.4,
      textTransform: 'uppercase',
      color: theme.textSecondary,
      paddingHorizontal: Spacing.xs,
    },
    dockRail: { flexGrow: 0, marginHorizontal: -Spacing.base },
    dockRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingHorizontal: Spacing.base,
    },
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
      borderWidth: 1,
      borderColor: withAlpha(theme.primary, 0.5),
    },
    recentError: { ...Typography.caption, color: theme.error },
  });
};
