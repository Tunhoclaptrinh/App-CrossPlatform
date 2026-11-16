import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, type ThemeColors } from '@/constants';
export const createChatStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    fill: { flex: 1 },
    /** Edge-to-edge chat area: no inherited padding/gap so the list fills between header and composer. */
    chatArea: { flex: 1, padding: 0, paddingBottom: 0, gap: 0 },
    chatList: { flex: 1, marginTop: -Spacing.md, zIndex: -1 },
    content: { padding: Spacing.base, gap: Spacing.base },
    stack: { gap: Spacing.md },
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    brandMark: {
      alignSelf: 'center',
      padding: Spacing.lg,
      borderRadius: BorderRadius.pill,
      backgroundColor: theme.primaryLight,
    },
    authHeading: {
      alignItems: 'center',
      gap: Spacing.sm,
      paddingVertical: Spacing.lg,
    },
    centerText: { textAlign: 'center' },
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
      paddingHorizontal: Spacing.md,
      // Inverted list: paddingTop is the visual bottom, paddingBottom the visual top.
      paddingTop: Spacing.md,
      paddingBottom: Spacing.xl,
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
