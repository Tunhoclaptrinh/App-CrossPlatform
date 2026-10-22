import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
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
  });
