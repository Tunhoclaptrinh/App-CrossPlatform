import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { mix } from '@/screens/EveSenseShared';
import { readableAccentColor } from '@/utils/colorContrast';

const MARK = 44;
const DOT = 7;

export const createConnectionStyles = (theme: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    list: { gap: Spacing.sm },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      padding: Spacing.md,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderColor: mix(theme.primary, isDark ? 0.35 : 0.14, theme.card),
      backgroundColor: theme.card,
    },
    // A square monogram of the platform, unlike the round tinted icons of the menu rows.
    mark: {
      width: MARK,
      height: MARK,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 1,
      borderColor: mix(theme.text, 0.14, theme.card),
      backgroundColor: mix(theme.text, 0.05, theme.card),
    },
    markText: { ...Typography.body2, fontWeight: '800', color: theme.text },
    copy: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    name: { ...Typography.body, fontWeight: '700', color: theme.text },
    detail: { ...Typography.caption, color: theme.textSecondary },
    status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
    success: { backgroundColor: theme.successText },
    failed: { backgroundColor: theme.errorText },
    untested: { backgroundColor: theme.textSecondary },
    add: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.md.height,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: mix(theme.primary, 0.45, theme.card),
    },
    addText: { ...Typography.body2, fontWeight: '700', color: readableAccentColor(theme) },
  });
