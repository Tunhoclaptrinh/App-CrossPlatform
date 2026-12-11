import { StyleSheet } from 'react-native';
import {
  Colors,
  Spacing,
  BorderRadius,
  Typography,
  ControlSize,
} from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors, isDark: boolean) => {
  const surface = isDark ? Colors.dark : Colors.light;
  return StyleSheet.create({
    contentContainer: {
      ...screenRhythm,
      paddingBottom: Spacing.massive * 2,
      gap: Spacing.lg,
    },
    // The same quiet card as the groups below it.
    hero: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.xl,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      alignItems: 'center',
      gap: Spacing.md,
    },
    heroHeading: { gap: Spacing.xxs, alignSelf: 'stretch' },
    heroTitle: {
      ...Typography.subtitle,
      fontWeight: '700',
      textAlign: 'center',
      color: theme.text,
    },
    heroDescription: {
      ...Typography.caption,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    heroMeta: {
      ...Typography.caption,
      textAlign: 'center',
      color: theme.textSecondary,
    },
    heroMic: {
      width: ControlSize.lg.height + Spacing.lg,
      height: ControlSize.lg.height + Spacing.lg,
      borderRadius: ControlSize.lg.height,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primary,
    },
    heroResult: {
      alignSelf: 'stretch',
      gap: Spacing.xxs,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: theme.borderStrong,
    },
    heroResultText: {
      ...Typography.body2,
      fontWeight: '600',
      textAlign: 'center',
      color: theme.text,
    },
    heroPill: {
      minHeight: ControlSize.md.height,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.base,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: theme.borderStrong,
    },
    heroPillActive: { borderColor: theme.primary },
    heroPillText: {
      ...Typography.body2,
      fontWeight: '700',
      color: theme.text,
    },
    section: { gap: Spacing.md },
    group: { marginBottom: Spacing.none },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      minHeight: ControlSize.lg.height,
    },
    settingTextGroup: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    settingTitle: { ...Typography.body, fontWeight: '600', color: theme.text },
    settingSubtitle: { ...Typography.caption, color: theme.textSecondary },
    dimmed: { color: theme.textSecondary },
    badgeLine: { alignSelf: 'flex-start' },
    // Options that belong to the switch above them, lined up with its text.
    nested: {
      gap: Spacing.sm,
      paddingLeft: ControlSize.sm.height + Spacing.sm,
    },
    fieldLabel: {
      ...Typography.caption,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    voiceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      minHeight: ControlSize.lg.height,
      padding: Spacing.sm,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: surface.border,
    },
    voiceRowSelected: {
      borderColor: theme.primary,
      backgroundColor: theme.primaryLight,
    },
    notice: {
      ...Typography.caption,
      fontWeight: '600',
      color: theme.successText,
      paddingHorizontal: Spacing.base,
    },
    hint: {
      ...Typography.caption,
      color: theme.textSecondary,
      paddingHorizontal: Spacing.base,
    },
    footer: { alignItems: 'center', gap: Spacing.xs },
  });
};
