import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, type ThemeColors } from '@/constants';
import { readableAccentColor } from '@/utils/colorContrast';

export const createMessageBubbleStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    row: {
      alignItems: 'flex-start',
      gap: Spacing.xs,
      marginVertical: Spacing.xs,
    },
    own: { alignItems: 'flex-end' },
    bubble: {
      maxWidth: '85%',
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      gap: Spacing.xs,
    },
    ownBubble: {
      backgroundColor: theme.primaryLight,
      borderBottomRightRadius: Spacing.xs,
    },
    location: { gap: Spacing.sm, paddingVertical: Spacing.xs },
    locationHeading: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    image: {
      width: Spacing.massive * 3,
      height: Spacing.massive * 3,
      borderRadius: BorderRadius.md,
    },
    reactions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
    reaction: {
      minHeight: Spacing.xxxl + Spacing.xs,
      minWidth: Spacing.xxxl + Spacing.xs,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.pill,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
    },
    meta: { color: theme.textSecondary },
    sender: { color: readableAccentColor(theme) },
    error: { color: theme.errorText },
  });
