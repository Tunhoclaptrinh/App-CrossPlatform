import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants';

/** Shared product rhythm; base theme preferences remain intact. */
export const createEveSenseStyles = (theme: ThemeColors, isDark: boolean) => {
  const surface = Colors[isDark ? 'dark' : 'light'];
  return StyleSheet.create({
    content: {
      padding: Spacing.lg,
      paddingBottom: Spacing.xxl,
      gap: Spacing.xl,
    },
    section: { gap: Spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    spread: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.md,
    },
    grow: { flex: 1, gap: Spacing.xs },
    card: {
      backgroundColor: surface.card,
      borderRadius: BorderRadius.lg,
      padding: Spacing.base,
      gap: Spacing.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: surface.border,
    },
    icon: {
      width: Spacing.huge,
      height: Spacing.huge,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primaryLight,
      borderRadius: BorderRadius.md,
    },
    footer: {
      backgroundColor: surface.card,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: surface.border,
      padding: Spacing.base,
      gap: Spacing.sm,
    },
    divider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: surface.border,
    },
    empty: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      gap: Spacing.base,
      paddingVertical: Spacing.xxxl,
    },
    emptyText: { textAlign: 'center', maxWidth: Spacing.massive * 4 },
    emptyIcon: {
      width: Spacing.massive + Spacing.base,
      height: Spacing.massive + Spacing.base,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.primaryLight,
      marginBottom: Spacing.sm,
    },
    error: { color: theme.error },
  });
};
