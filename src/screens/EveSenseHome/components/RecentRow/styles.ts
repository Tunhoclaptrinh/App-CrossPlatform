import { StyleSheet } from 'react-native';
import { ControlSize, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils/colorContrast';

const DOT = 7;

export const createRecentRowStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.md.height,
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.xxs,
    },
    dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
    sent: { backgroundColor: theme.successText },
    waiting: { backgroundColor: Palette.amber[500] },
    attention: { backgroundColor: Palette.amber[600] },
    failed: { backgroundColor: theme.errorText },
    local: { backgroundColor: theme.textSecondary },
    title: { ...Typography.caption, fontWeight: '700', color: theme.text, flexShrink: 1 },
    detail: { ...Typography.caption, color: theme.textSecondary },
    error: { ...Typography.caption, color: theme.errorText, flexShrink: 1, flex: 1 },
    all: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xxs, marginLeft: 'auto' },
    allText: { ...Typography.caption, fontWeight: '700', color: readableAccentColor(theme) },
  });
