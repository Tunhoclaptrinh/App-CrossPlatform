import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, type ThemeColors } from '@/constants';
import { readableOnColor } from '@/utils/colorContrast';

export const createInboxItemStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    trailing: {
      alignItems: 'flex-end',
      justifyContent: 'center',
      gap: Spacing.xs,
      minHeight: Spacing.xxxl,
    },
    preview: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    previewText: { flexShrink: 1 },
    previewUnread: { color: theme.text, fontWeight: '500' },
    typingText: { color: theme.primary },
    title: { fontWeight: '600' },
    titleUnread: { fontWeight: '700' },
    time: { color: theme.textSecondary },
    timeUnread: { color: theme.primary, fontWeight: '600' },
    count: {
      minWidth: Spacing.xl,
      height: Spacing.xl,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primary,
    },
    countText: {
      color: readableOnColor(theme.primary),
      fontWeight: '700',
      fontSize: 12,
      lineHeight: 16,
    },
  });
