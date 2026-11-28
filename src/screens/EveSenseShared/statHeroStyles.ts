import { StyleSheet } from 'react-native';
import { Palette, Spacing, Typography } from '@/constants';

export const createStatHeroStyles = (color: string) =>
  StyleSheet.create({
    card: {
      borderRadius: 26,
      overflow: 'hidden',
      padding: Spacing.lg,
      gap: Spacing.base,
      backgroundColor: color,
      shadowColor: color,
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.3,
      shadowRadius: 20,
      elevation: 8,
    },
    headRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    iconWrap: {
      width: 56,
      height: 56,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(255, 255, 255, 0.4)',
    },
    onColor: { color: Palette.white },
    headText: { flex: 1, gap: 2 },
    title: {
      ...Typography.h3,
      fontWeight: '800',
      letterSpacing: -0.4,
      color: Palette.white,
    },
    subtitle: { ...Typography.body2, color: 'rgba(255, 255, 255, 0.82)' },
    statsRow: { flexDirection: 'row', gap: Spacing.sm },
    stat: {
      flex: 1,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: 16,
      backgroundColor: 'rgba(255, 255, 255, 0.16)',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(255, 255, 255, 0.3)',
    },
    statValue: {
      ...Typography.h3,
      fontWeight: '800',
      color: Palette.white,
    },
    statLabel: { ...Typography.caption, color: 'rgba(255, 255, 255, 0.8)' },
  });
