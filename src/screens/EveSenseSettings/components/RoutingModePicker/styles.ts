import { StyleSheet } from 'react-native';
import {
  Spacing,
  BorderRadius,
  Typography,
  ControlSize,
  Colors,
} from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors, isDark = false) =>
  StyleSheet.create({
    section: { gap: Spacing.sm },
    heading: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    headingText: {
      ...Typography.subtitle,
      fontWeight: '700',
      color: theme.text,
      flex: 1,
    },
    subtitle: { ...Typography.body2, color: theme.textSecondary },
    list: { gap: Spacing.sm },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: theme.border,
      backgroundColor: theme.background,
    },
    selected: {
      borderColor: theme.primary,
      backgroundColor: isDark ? Colors.dark.surfaceSubtle : theme.primaryLight,
    },
    icon: {
      width: ControlSize.md.height,
      height: ControlSize.md.height,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: { flex: 1, gap: Spacing.xs },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: Spacing.xs,
    },
    title: { ...Typography.body, fontWeight: '700', color: theme.text },
    description: { ...Typography.caption, color: theme.textSecondary },
    indicator: {
      width: Spacing.lg,
      height: Spacing.lg,
      borderRadius: BorderRadius.circle,
      borderWidth: 1,
      borderColor: theme.borderStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    indicatorSelected: {
      backgroundColor: theme.primary,
      borderColor: theme.primary,
    },
    error: { ...Typography.caption, color: theme.errorText },
    footer: { ...Typography.caption, color: theme.textSecondary },
  });
