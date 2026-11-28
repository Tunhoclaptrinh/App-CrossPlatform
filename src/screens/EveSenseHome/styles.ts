import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils';
import { withAlpha } from '@/screens/EveSenseShared';

export const createStyles = (theme: ThemeColors) => {
  const accent = readableAccentColor(theme);
  return StyleSheet.create({
    contentContainer: {
      flexGrow: 1,
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.xs,
      paddingBottom: Spacing.massive * 2 + Spacing.base,
      gap: Spacing.base,
    },
    headerBrandBadge: {
      width: ControlSize.sm.height,
      height: ControlSize.sm.height,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primaryLight,
    },
    routingChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.sm.height,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.pill,
      backgroundColor: theme.background,
    },
    routingChipText: {
      ...Typography.caption,
      color: theme.textSecondary,
      fontWeight: '600',
    },
    greeting: { gap: 2, paddingHorizontal: Spacing.xs, marginTop: Spacing.xs },
    greetingCaption: {
      ...Typography.caption,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      color: theme.textSecondary,
    },
    greetingTitle: {
      ...Typography.display,
      fontSize: 32,
      lineHeight: 38,
      letterSpacing: -0.8,
      color: theme.text,
    },
    storyRail: { flexGrow: 0, marginHorizontal: -Spacing.base },
    storyScroll: {
      flexDirection: 'row',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs,
    },
    detectionText: {
      ...Typography.body2,
      color: theme.successText,
      fontWeight: '600',
      textAlign: 'center',
    },
    section: { gap: Spacing.md },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingHorizontal: Spacing.xs,
    },
    sectionTitle: {
      ...Typography.h3,
      fontWeight: '800',
      letterSpacing: -0.4,
      color: theme.text,
      flex: 1,
    },
    seeAll: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xxs,
      minHeight: ControlSize.sm.height,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.pill,
      backgroundColor: withAlpha(theme.primary, 0.14),
    },
    seeAllText: { ...Typography.body2, fontWeight: '700', color: accent },
    widgetGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'space-between',
      rowGap: Spacing.md,
    },
    widgetCell: { width: '48.3%' },
  });
};
