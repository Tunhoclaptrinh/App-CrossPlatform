import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, type ThemeColors } from '@/constants';
export const createChatStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    fill: { flex: 1 },
    content: { padding: Spacing.base, gap: Spacing.base },
    stack: { gap: Spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    brandMark: {
      alignSelf: 'flex-start',
      padding: Spacing.base,
      borderRadius: BorderRadius.xl,
      backgroundColor: theme.primaryLight,
    },
    heading: { gap: Spacing.sm, paddingVertical: Spacing.xl },
    error: { color: theme.errorText },
    muted: { color: theme.textSecondary },
    banner: {
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.warningLight,
    },
    footer: {
      padding: Spacing.md,
      gap: Spacing.sm,
      backgroundColor: theme.card,
      borderTopWidth: 1,
      borderColor: theme.border,
    },
    buttonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    messageList: {
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.md,
    },
    center: { padding: Spacing.xl, alignItems: 'center', gap: Spacing.md },
    notice: {
      backgroundColor: theme.card,
      padding: Spacing.base,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: theme.border,
      gap: Spacing.sm,
    },
  });
