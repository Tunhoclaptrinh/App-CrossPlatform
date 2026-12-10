import { StyleSheet } from 'react-native';
import { Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { withAlpha } from '@/screens/EveSenseShared';

const DOT = 26;

export const createFlowStyles = (theme: ThemeColors, color: string) =>
  StyleSheet.create({
    step: { flexDirection: 'row', gap: Spacing.md },
    rail: { alignItems: 'center', width: DOT },
    dot: {
      width: DOT,
      height: DOT,
      borderRadius: DOT / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: color,
    },
    dotText: { ...Typography.caption, fontWeight: '800', color: Palette.white },
    line: { flex: 1, width: 2, marginVertical: Spacing.xxs, backgroundColor: withAlpha(color, 0.35) },
    body: { flex: 1, paddingBottom: Spacing.base, gap: Spacing.xxs },
    title: { ...Typography.body2, fontWeight: '800', color: theme.text },
    detail: { ...Typography.caption, color: theme.textSecondary },
  });
