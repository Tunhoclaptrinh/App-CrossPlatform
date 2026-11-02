import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants';

/** Only product content arrangement; shared chrome and surfaces belong to the base. */
export const createEveSenseStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.md },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: Spacing.md,
    },
    spread: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.md,
    },
    taskActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: Spacing.sm,
      gap: Spacing.sm,
    },
    empty: { flex: 1 },
    error: { color: theme.error },
    contentBottomInset: {
      paddingBottom: Spacing.massive * 2 + Spacing.lg,
    },
    librarySubtitleCol: {
      gap: Spacing.xs,
      marginTop: Spacing.xxs,
    },
    badgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    flatIconBadge: {
      width: 42,
      height: 42,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    flatIconBadgeExpense: {
      backgroundColor: 'rgba(37, 99, 235, 0.08)',
    },
    flatIconBadgeInventory: {
      backgroundColor: 'rgba(5, 150, 105, 0.08)',
    },
    flatIconBadgeCalendar: {
      backgroundColor: 'rgba(124, 58, 237, 0.08)',
    },
  });
