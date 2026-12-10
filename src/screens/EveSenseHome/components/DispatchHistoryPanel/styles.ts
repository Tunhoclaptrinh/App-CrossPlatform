import { StyleSheet } from 'react-native';
import {
  BorderRadius,
  Colors,
  ControlSize,
  Spacing,
  Typography,
} from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (
  theme: ThemeColors,
  isDark: boolean,
  stackHeader = false,
) =>
  StyleSheet.create({
    header: {
      flexDirection: stackHeader ? 'column' : 'row',
      alignItems: stackHeader ? 'stretch' : 'center',
      gap: Spacing.sm,
    },
    headerActions: {
      flexDirection: 'row',
      gap: Spacing.xs,
      alignSelf: stackHeader ? 'flex-end' : 'center',
    },
    heading: {
      flex: stackHeader ? undefined : 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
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
      width: Spacing.xl,
      height: Spacing.xl,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconButton: {
      minWidth: ControlSize.md.height,
      minHeight: ControlSize.md.height,
    },
    searchContainer: { marginBottom: Spacing.none },
    // Bleeds to the card edges so chips scroll under the rim instead of looking cut.
    filterRail: { flexGrow: 0, marginHorizontal: -Spacing.base },
    filters: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.base,
    },
    filter: { minHeight: ControlSize.sm.height, maxWidth: '100%' },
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
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.border,
      paddingVertical: Spacing.sm,
    },
    lastEntry: { borderBottomWidth: 0, paddingBottom: Spacing.none },
    dayGroup: { gap: Spacing.xs },
    dayTitle: {
      fontWeight: Typography.title.fontWeight,
      color: theme.textSecondary,
    },
    errorNotice: { gap: Spacing.sm },
    // iOS list row: icon · title/meta · status badge · disclosure chevron.
    entryMain: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    entryHeading: {
      minHeight: ControlSize.md.height,
      justifyContent: 'center',
      gap: Spacing.xxs,
    },
    entryContent: { flex: 1, minWidth: 0 },
    statusIcon: {
      width: ControlSize.sm.height,
      height: ControlSize.sm.height,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    info: { backgroundColor: theme.infoLight },
    success: { backgroundColor: theme.successLight },
    warning: { backgroundColor: theme.warningLight },
    error: { backgroundColor: theme.errorLight },
    neutral: { backgroundColor: theme.primaryLight },
    taskName: { fontWeight: Typography.title.fontWeight },
    statusBadge: {
      alignSelf: 'center',
      maxWidth: '38%',
      flexShrink: 1,
      height: 'auto',
      minHeight: ControlSize.badgeHeightSm,
      paddingVertical: Spacing.xxs,
    },
    detailButton: {
      width: ControlSize.sm.height,
      minWidth: ControlSize.sm.height,
      minHeight: ControlSize.sm.height,
      paddingHorizontal: Spacing.none,
    },
    details: {
      gap: Spacing.sm,
      padding: Spacing.base,
      borderRadius: BorderRadius.md,
      backgroundColor: isDark
        ? Colors.dark.background
        : Colors.light.background,
    },
    detailTitle: { ...Typography.subtitle2, color: theme.text },
    infoButton: {
      alignSelf: 'flex-start',
      minHeight: ControlSize.md.height,
      maxWidth: '100%',
    },
  });
