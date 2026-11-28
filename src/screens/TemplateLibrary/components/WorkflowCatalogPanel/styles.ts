import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import { withAlpha } from '@/screens/EveSenseShared';
import type { ThemeColors } from '@/constants';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.md },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    title: { flex: 1, ...Typography.subtitle, color: theme.text },
    text: { ...Typography.body2, color: theme.textSecondary },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
    details: {
      gap: Spacing.sm,
      paddingTop: Spacing.md,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    itemRow: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
    itemText: { flex: 1, gap: 2 },
    itemTitle: {
      ...Typography.body,
      fontWeight: '700',
      letterSpacing: -0.2,
      color: theme.text,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: Spacing.sm,
    },
    meta: {
      ...Typography.caption,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 3,
      borderRadius: BorderRadius.pill,
    },
    statusReady: { backgroundColor: withAlpha(Palette.emerald[600], 0.12) },
    statusPending: { backgroundColor: withAlpha(Palette.amber[600], 0.12) },
    statusDot: { width: 6, height: 6, borderRadius: 3 },
    statusDotReady: { backgroundColor: Palette.emerald[600] },
    statusDotPending: { backgroundColor: Palette.amber[600] },
    statusText: { ...Typography.caption, fontWeight: '600', color: theme.text },
    itemActions: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: Spacing.xs,
    },
    rail: { flexGrow: 0 },
    railContent: { gap: Spacing.sm, paddingVertical: Spacing.xs },
  });
