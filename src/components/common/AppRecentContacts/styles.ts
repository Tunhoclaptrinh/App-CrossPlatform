import { StyleSheet } from 'react-native';
import { Spacing, type ThemeColors } from '@/constants';

export const RECENT_ITEM_WIDTH = 68;

export const createRecentStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    list: { flexGrow: 0 },
    content: { paddingHorizontal: Spacing.sm, gap: Spacing.xs },
    item: {
      width: RECENT_ITEM_WIDTH,
      alignItems: 'center',
      gap: Spacing.xs,
      paddingVertical: Spacing.xs,
    },
    busy: { opacity: 0.5 },
    name: { textAlign: 'center', color: theme.textSecondary },
    nameUnread: { color: theme.text, fontWeight: '700' },
  });
