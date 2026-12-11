import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    panel: { gap: Spacing.md },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    iconButton: {
      minWidth: ControlSize.md.height,
      minHeight: ControlSize.md.height,
      alignSelf: 'flex-end',
    },
    firstRow: { gap: Spacing.sm },
    row: {
      gap: Spacing.sm,
      paddingTop: Spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.borderStrong,
    },
    summaryRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    summary: { flex: 1, minHeight: 68, justifyContent: 'center', gap: Spacing.xxs },
    chevron: {
      width: ControlSize.md.height,
      height: ControlSize.md.height,
      alignItems: 'center',
      justifyContent: 'center',
    },
    entryTitle: { fontWeight: Typography.title.fontWeight },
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
    copyIdRow: { alignItems: 'flex-start' },
    image: {
      width: '100%',
      aspectRatio: 1,
      backgroundColor: theme.background,
      borderRadius: BorderRadius.md,
    },
    error: { color: theme.errorText },
    removeText: { color: theme.errorText },
  });
