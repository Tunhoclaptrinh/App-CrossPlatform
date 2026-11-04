import { StyleSheet } from 'react-native';
import {
  BorderRadius,
  Colors,
  ControlSize,
  Spacing,
  Typography,
} from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    heading: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    headingText: { flex: 1, gap: Spacing.xs },
    titleRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    title: { fontWeight: Typography.title.fontWeight, flexShrink: 1 },
    total: {
      color: theme.textSecondary,
      backgroundColor: theme.surfaceSubtle,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.pill,
    },
    iconTile: {
      width: ControlSize.sm.height,
      height: ControlSize.sm.height,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.primaryLight,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButton: {
      minWidth: ControlSize.md.height,
      minHeight: ControlSize.md.height,
    },
    searchContainer: { marginBottom: Spacing.none },
    filters: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    filter: { minHeight: ControlSize.md.height, maxWidth: '100%' },
    inactiveFilterText: { color: theme.textSecondary },
    empty: {
      gap: Spacing.md,
      paddingVertical: Spacing.lg,
      alignItems: 'center',
    },
    emptyIcon: {
      width: Spacing.massive,
      height: Spacing.massive,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primaryLight,
    },
    entry: {
      gap: Spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.borderStrong,
      paddingTop: Spacing.base,
    },
    entryHeading: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: Spacing.md,
    },
    entryContent: { flex: 1, minWidth: 0, gap: Spacing.xs },
    statusIcon: {
      width: ControlSize.md.height,
      height: ControlSize.md.height,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    info: { backgroundColor: theme.infoLight },
    success: { backgroundColor: theme.successLight },
    warning: { backgroundColor: theme.warningLight },
    error: { backgroundColor: theme.errorLight },
    neutral: { backgroundColor: theme.primaryLight },
    taskName: { fontWeight: Typography.title.fontWeight },
    metadata: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.xs,
      paddingLeft: ControlSize.md.height + Spacing.md,
    },
    statusBadge: {
    alignSelf: 'center',
      maxWidth: '100%',
      flexShrink: 1,
      height: 'auto',
      minHeight: ControlSize.badgeHeightSm,
      paddingVertical: Spacing.xs,
    },
    detailButton: {
      alignSelf: 'flex-start',
      minHeight: ControlSize.md.height,
      maxWidth: '100%',
    },
    details: {
      gap: Spacing.sm,
      padding: Spacing.base,
      borderRadius: BorderRadius.md,
      backgroundColor: isDark
        ? Colors.dark.background
        : Colors.light.background,
    },
    infoButton: {
      alignSelf: 'flex-start',
      minHeight: ControlSize.md.height,
      maxWidth: '100%',
    },
  });
