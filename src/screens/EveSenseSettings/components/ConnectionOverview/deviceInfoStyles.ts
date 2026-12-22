import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createDeviceInfoStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    box: {
      gap: Spacing.xxs,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    title: { ...Typography.caption, fontWeight: '700', color: theme.textSecondary },
    name: { ...Typography.body2, fontWeight: '600', color: theme.text },
    meta: { ...Typography.caption, color: theme.textSecondary },
    id: { ...Typography.caption, fontWeight: '700', color: theme.text },
  });
