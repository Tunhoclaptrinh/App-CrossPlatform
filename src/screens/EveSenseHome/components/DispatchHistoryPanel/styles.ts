import { StyleSheet } from 'react-native';
import {
  BorderRadius,
  ControlSize,
  Spacing,
  Typography,
} from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { mix } from '@/screens/EveSenseShared';

export const iconActionStyles = StyleSheet.create({ disabled: { opacity: 0.45 } });

export const createStyles = (
  theme: ThemeColors,
  isDark: boolean,
  stackHeader = false,
) =>
  StyleSheet.create({
    panel: { gap: Spacing.md },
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
      alignItems: 'center',
      justifyContent: 'center',
    },
    searchContainer: { marginBottom: Spacing.none },
    // Unfilled text filters match the On-device and Archive panels.
    filterRail: { flexGrow: 0 },
    filters: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.base,
    },
    filter: { height: Spacing.xxl, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
    activeFilter: { borderBottomColor: theme.primary },
    filterText: { ...Typography.body2, color: theme.textSecondary },
    activeFilterText: { color: theme.text, fontWeight: '700' },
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
    // One surface per day, with quiet dividers instead of a frame around every receipt.
    entries: { backgroundColor: theme.card, borderRadius: BorderRadius.lg, overflow: 'hidden' },
    entry: {
      gap: Spacing.sm,
      padding: Spacing.base,
    },
    entryDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
    dayGroup: { gap: Spacing.sm },
    footer: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.xs },
    footerSpacer: { flex: 1 },
    dayTitle: {
      fontWeight: Typography.title.fontWeight,
      color: theme.textSecondary,
    },
    errorNotice: {
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      borderLeftWidth: Spacing.xs,
      borderLeftColor: theme.errorText,
      backgroundColor: mix(theme.error, isDark ? 0.14 : 0.06, theme.card),
    },
    errorText: { color: theme.errorText },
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
      width: ControlSize.md.height,
      minWidth: ControlSize.md.height,
      minHeight: ControlSize.md.height,
      paddingHorizontal: Spacing.none,
      alignItems: 'center',
      justifyContent: 'center',
    },
    details: {
      gap: Spacing.sm,
      paddingTop: Spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
    },
    detailTitle: { ...Typography.subtitle2, color: theme.text },
    replyBox: {
      gap: Spacing.xs,
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
      backgroundColor: mix(theme.primary, isDark ? 0.12 : 0.05, theme.card),
    },
    followUps: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
  });
