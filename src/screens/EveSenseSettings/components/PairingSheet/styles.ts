import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createPairingStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    body: { gap: Spacing.md, paddingBottom: Spacing.base },
    name: { ...Typography.subtitle, fontWeight: '700', color: theme.text },
    row: {
      gap: Spacing.xxs,
      padding: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    label: { ...Typography.caption, color: theme.textSecondary },
    value: { ...Typography.body2, fontWeight: '600', color: theme.text },
    warning: { ...Typography.caption, color: theme.warningText },
    error: { ...Typography.body2, color: theme.error },
    ok: { ...Typography.body2, color: theme.successText },
  });
