import { StyleSheet } from 'react-native';
import type { Animated } from 'react-native';
import {
  Colors,
  Palette,
  Spacing,
  BorderRadius,
  Typography,
  ControlSize,
} from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils/colorContrast';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors, isDark: boolean) => {
  const surface = isDark ? Colors.dark : Colors.light;
  const accent = readableAccentColor(theme);
  return StyleSheet.create({
    contentContainer: {
      ...screenRhythm,
      paddingBottom: Spacing.massive * 2,
      gap: Spacing.lg,
    },
    // A night-sky panel in both themes, so the try-out area reads as a stage.
    hero: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.xl,
      backgroundColor: Colors.dark.card,
      alignItems: 'center',
      gap: Spacing.sm,
    },
    heroMeta: { ...Typography.caption, color: Colors.dark.textSecondary },
    heroMic: {
      width: ControlSize.lg.height + Spacing.lg,
      height: ControlSize.lg.height + Spacing.lg,
      borderRadius: ControlSize.lg.height,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primary,
    },
    heroPill: {
      minHeight: ControlSize.md.height,
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.base,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: Colors.dark.borderStrong,
    },
    heroPillText: { ...Typography.body2, fontWeight: '700', color: Colors.dark.text },
    heroBadgeRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
      width: '100%',
    },
    heroTitle: {
      ...Typography.subtitle,
      fontWeight: '700',
      textAlign: 'center',
      color: Colors.dark.text,
    },
    heroDescription: {
      ...Typography.body2,
      textAlign: 'center',
      color: Colors.dark.textSecondary,
    },
    waveformContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      height: Spacing.massive,
      width: '100%',
    },
    waveBar: {
      width: Spacing.xs,
      height: ControlSize.md.height,
      borderRadius: BorderRadius.pill,
      backgroundColor: theme.primary,
    },
    section: { gap: Spacing.md },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginBottom: Spacing.xxs,
    },
    sectionTitle: {
      ...Typography.subtitle2,
      fontWeight: '700',
      color: theme.text,
      textTransform: 'uppercase',
      flex: 1,
      minWidth: 0,
    },
    voiceGrid: { gap: Spacing.sm },
    voiceCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: surface.borderStrong,
      backgroundColor: surface.card,
    },
    voiceCardSelected: {
      borderColor: theme.primary,
      backgroundColor: theme.primaryLight,
    },
    voiceInfoLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
      minWidth: 0,
    },
    voiceIconCircle: {
      width: ControlSize.md.height,
      height: ControlSize.md.height,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    voiceTextGroup: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    voiceName: {
      ...Typography.subtitle2,
      fontWeight: '600',
      color: theme.text,
    },
    voiceDesc: { ...Typography.caption, color: theme.textSecondary },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.sm,
      gap: Spacing.sm,
    },
    settingRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flex: 1,
      minWidth: 0,
    },
    settingIconWrap: {
      width: ControlSize.sm.height,
      height: ControlSize.sm.height,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconWrapViolet: { backgroundColor: `${Palette.violet[500]}20` },
    iconWrapCyan: { backgroundColor: `${Palette.cyan[500]}20` },
    iconWrapPink: { backgroundColor: `${Palette.rose[500]}20` },
    iconWrapAmber: { backgroundColor: `${Palette.amber[500]}20` },
    iconWrapEmerald: { backgroundColor: `${Palette.emerald[500]}20` },
    iconWrapBlue: { backgroundColor: theme.primaryLight },
    settingTextGroup: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    settingTitle: { ...Typography.body, fontWeight: '600', color: theme.text },
    settingSubtitle: { ...Typography.caption, color: theme.textSecondary },
    statusToast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.successLight,
      borderWidth: 1,
      borderColor: theme.success,
    },
    statusToastText: {
      ...Typography.body2,
      fontWeight: '600',
      color: theme.successText,
      flex: 1,
    },
    actionMappingBox: {
      backgroundColor: surface.surfaceSubtle,
      borderRadius: BorderRadius.md,
      padding: Spacing.sm,
      gap: Spacing.sm,
      marginTop: Spacing.xxs,
      borderWidth: 1,
      borderColor: surface.border,
    },
    actionMappingHeader: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.xs,
    },
    actionMappingTitle: {
      ...Typography.caption,
      fontWeight: '600',
      color: theme.textSecondary,
      flexShrink: 1,
    },
    groupTitle: {
      ...Typography.caption,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
      color: theme.textSecondary,
      paddingHorizontal: Spacing.xs,
      flex: 1,
    },
    sensitivityRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.xs,
      marginTop: Spacing.xxs,
    },
    sensitivityBtn: {
      flex: 1,
      minWidth: Spacing.massive,
      minHeight: ControlSize.md.height,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.xs,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: surface.borderStrong,
      backgroundColor: surface.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sensitivityBtnActive: {
      borderColor: theme.primary,
      backgroundColor: theme.primaryLight,
    },
    sensitivityText: {
      ...Typography.caption,
      fontWeight: '500',
      color: theme.textSecondary,
      textAlign: 'center',
    },
    sensitivityTextActive: { fontWeight: '700', color: accent },
  });
};

export const createVoiceAccentStyles = (color: string) =>
  StyleSheet.create({ icon: { backgroundColor: `${color}20` } });

export const createWaveMotionStyles = (values: readonly Animated.Value[]) =>
  StyleSheet.create({
    bar1: { transform: [{ scaleY: values[0] }] },
    bar2: { transform: [{ scaleY: values[1] }] },
    bar3: { transform: [{ scaleY: values[2] }] },
    bar4: { transform: [{ scaleY: values[3] }] },
    bar5: { transform: [{ scaleY: values[4] }] },
    bar6: { transform: [{ scaleY: values[5] }] },
    bar7: { transform: [{ scaleY: values[6] }] },
  });
