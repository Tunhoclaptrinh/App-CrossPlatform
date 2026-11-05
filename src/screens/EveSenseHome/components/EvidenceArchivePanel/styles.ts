import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors, stackHeader = false) =>
  StyleSheet.create({
    panel: { gap: Spacing.md },
    header: {
      flexDirection: stackHeader ? 'column' : 'row',
      alignItems: stackHeader ? 'stretch' : 'center',
      gap: Spacing.sm,
    },
    headingContent: {
      flex: stackHeader ? undefined : 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    titleRow: {
      flex: 1,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    title: { flexShrink: 1, fontWeight: Typography.title.fontWeight },
    total: {
      color: theme.textSecondary,
      backgroundColor: theme.surfaceSubtle,
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.pill,
    },
    iconButton: {
      minWidth: ControlSize.md.height,
      minHeight: ControlSize.md.height,
      alignSelf: 'flex-end',
    },
    row: {
      gap: Spacing.sm,
      paddingTop: Spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.borderStrong,
    },
    entryTitle: { fontWeight: Typography.title.fontWeight },
    statusBadge: {
      height: 'auto',
      minHeight: ControlSize.badgeHeightSm,
      maxWidth: '100%',
      flexShrink: 1,
      paddingVertical: Spacing.xxs,
    },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    body: {
      gap: Spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      paddingTop: Spacing.md,
    },
    message: {
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    userMessage: { backgroundColor: theme.primaryLight },
    notice: { gap: Spacing.sm },
    confirmation: {
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    empty: {
      alignItems: 'center',
      gap: Spacing.md,
      paddingVertical: Spacing.md,
    },
    emptyIcon: {
      width: Spacing.massive,
      height: Spacing.massive,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: BorderRadius.circle,
      backgroundColor: theme.primaryLight,
    },
    emptyText: {
      ...Typography.body2,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    file: { gap: Spacing.sm, paddingTop: Spacing.sm },
    fileTitle: { flex: 1, ...Typography.subtitle2, color: theme.text },
    secondary: { ...Typography.caption, color: theme.textSecondary },
    image: {
      width: '100%',
      aspectRatio: 1,
      backgroundColor: theme.background,
      borderRadius: BorderRadius.md,
    },
    error: { color: theme.errorText },
    removeText: { color: theme.errorText },
    button: { minHeight: ControlSize.md.height },
    infoButton: {
      minHeight: ControlSize.md.height,
      alignSelf: 'flex-start',
      maxWidth: '100%',
    },
  });
