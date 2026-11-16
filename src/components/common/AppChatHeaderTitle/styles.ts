import { StyleSheet } from 'react-native';
import { Spacing, type ThemeColors } from '@/constants';

export const createChatHeaderTitleStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    text: { flexShrink: 1 },
    status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    muted: { color: theme.textSecondary },
    accent: { color: theme.primary },
  });
