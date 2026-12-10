import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { mix, readableHue, vividBase, withAlpha } from '@/screens/EveSenseShared';

const ICON_STAGE = 56;
/** Locket-style controls: one big shutter flanked by two compact actions. */
export const SHUTTER = 76;
const SHUTTER_CORE = SHUTTER - 14;
const SIDE_BUTTON = 52;
/** Keeps the viewfinder from swallowing the screen on tall phones. */
const VIEWFINDER_MAX = 300;

export const createHeroStyles = (
  color: string,
  theme: ThemeColors,
  isDark: boolean,
) => {
  const solidCard = isDark ? '#181B26' : Palette.white;
  const stageBg = mix(color, isDark ? 0.14 : 0.08, solidCard);
  const accentText = readableHue(color, stageBg);
  const shutterFill = vividBase(color);
  const quietFill = isDark ? 'rgba(255, 255, 255, 0.1)' : withAlpha(Palette.white, 0.75);
  const quietBorder = isDark ? 'rgba(255, 255, 255, 0.12)' : withAlpha(Palette.slate[900], 0.08);

  return StyleSheet.create({
    // Leftover height is split evenly above and below the capture group.
    root: { flex: 1, justifyContent: 'center', gap: Spacing.base },
    overlayRow: {
      position: 'absolute',
      top: Spacing.md,
      left: Spacing.md,
      right: Spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      flexShrink: 1,
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.xs + 2,
      borderRadius: BorderRadius.pill,
      backgroundColor: quietFill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: quietBorder,
    },
    chipText: {
      ...Typography.caption,
      fontWeight: '600',
      color: theme.text,
      flexShrink: 1,
    },
    chipIcon: { color: theme.textSecondary },
    chipWarning: {
      backgroundColor: withAlpha(Palette.amber[500], isDark ? 0.2 : 0.16),
      borderColor: withAlpha(Palette.amber[500], 0.4),
    },
    warningIcon: { color: isDark ? Palette.amber[200] : Palette.amber[700] },
    statusText: {
      ...Typography.caption,
      fontWeight: '700',
      color: theme.successText,
      textAlign: 'center',
    },
    viewfinder: {
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.xs,
      flex: 1,
      minHeight: 150,
      maxHeight: VIEWFINDER_MAX,
      paddingTop: Spacing.xxl,
      paddingBottom: Spacing.xxl,
      paddingHorizontal: Spacing.lg,
      borderRadius: BorderRadius.lg,
      overflow: 'hidden',
      backgroundColor: stageBg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(color, isDark ? 0.3 : 0.18),
    },
    iconStage: {
      width: ICON_STAGE,
      height: ICON_STAGE,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.xs,
    },
    halo: {
      position: 'absolute',
      width: ICON_STAGE,
      height: ICON_STAGE,
      borderRadius: BorderRadius.circle,
      backgroundColor: withAlpha(color, 0.5),
    },
    stageIcon: {
      width: ICON_STAGE,
      height: ICON_STAGE,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(color, isDark ? 0.22 : 0.14),
    },
    accentColor: { color: accentText },
    prompt: {
      ...Typography.h3,
      fontWeight: '800',
      letterSpacing: -0.3,
      textAlign: 'center',
      color: theme.text,
    },
    subPrompt: {
      ...Typography.caption,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    controls: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-evenly',
    },
    control: { alignItems: 'center', gap: Spacing.xs, minWidth: 88 },
    // Same-height slot for every button so all three captions share a baseline.
    buttonSlot: { height: SHUTTER, alignItems: 'center', justifyContent: 'center' },
    sideButton: {
      width: SIDE_BUTTON,
      height: SIDE_BUTTON,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: quietFill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: quietBorder,
    },
    sideButtonActive: { backgroundColor: shutterFill, borderColor: shutterFill },
    sideIcon: { color: theme.text },
    shutter: {
      width: SHUTTER,
      height: SHUTTER,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 3,
      borderColor: withAlpha(color, isDark ? 0.55 : 0.4),
    },
    shutterCore: {
      width: SHUTTER_CORE,
      height: SHUTTER_CORE,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: shutterFill,
      shadowColor: shutterFill,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 12,
      elevation: 6,
    },
    onColor: { color: Palette.white },
    controlLabel: {
      ...Typography.caption,
      fontWeight: '600',
      color: theme.textSecondary,
      textAlign: 'center',
    },
    controlLabelPrimary: { color: theme.text, fontWeight: '700' },
    hint: {
      ...Typography.caption,
      position: 'absolute',
      left: Spacing.md,
      right: Spacing.md,
      bottom: Spacing.md,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    disabled: { opacity: 0.5 },
  });
};
