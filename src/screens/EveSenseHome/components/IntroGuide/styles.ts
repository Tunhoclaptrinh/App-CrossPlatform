import { StyleSheet } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { BorderRadius, ControlSize, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { withAlpha } from '@/screens/EveSenseShared';

export const createIntroStyles = (theme: ThemeColors, insets: EdgeInsets, isDark: boolean) =>
  StyleSheet.create({
    root: {
      flex: 1,
      gap: Spacing.base,
      paddingHorizontal: Spacing.lg,
      paddingTop: insets.top + Spacing.md,
      paddingBottom: insets.bottom + Spacing.md,
      // Opaque even on the glass surface: this covers the whole screen.
      backgroundColor: isDark ? Palette.slate[900] : Palette.white,
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    count: { ...Typography.caption, color: theme.textSecondary },
    body: { flex: 1 },
    bodyContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md },
    badge: {
      width: 88,
      height: 88,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(theme.primary, isDark ? 0.22 : 0.12),
    },
    title: { ...Typography.h2, fontWeight: '800', textAlign: 'center', color: theme.text },
    text: { ...Typography.body, textAlign: 'center', color: theme.textSecondary },
    row: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    rowIcon: {
      width: ControlSize.md.height,
      height: ControlSize.md.height,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(theme.primary, isDark ? 0.22 : 0.12),
    },
    rowText: { ...Typography.body2, flex: 1, color: theme.text },
    dots: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.xs },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: withAlpha(theme.primary, 0.3) },
    dotActive: { width: 18, backgroundColor: theme.primary },
    back: { minHeight: ControlSize.sm.height, alignItems: 'center', justifyContent: 'center' },
  });
