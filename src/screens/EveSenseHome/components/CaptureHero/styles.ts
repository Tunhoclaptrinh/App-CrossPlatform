import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';
import { mix, readableHue, vividBase, withAlpha } from '@/screens/EveSenseShared';

const ICON_STAGE = 56;
export const MASCOT_SIZE = 84;
/** One big shutter flanked by two compact actions; follows the control size. */
const SHUTTER_BY_SIZE = { sm: 56, md: 62, lg: 70 };
const DOCK_BY_SIZE = { sm: 50, md: 54, lg: 62 };
export const createHeroStyles = (
  color: string,
  theme: ThemeColors,
  isDark: boolean,
  radius: RadiusPresetConfig,
  size: keyof typeof SHUTTER_BY_SIZE,
) => {
  // Opaque card colour: the glass theme makes `theme.card` translucent.
  const solidCard = isDark ? Colors.dark.card : Palette.white;
  const stageBg = mix(color, isDark ? 0.14 : 0.08, solidCard);
  const accentText = readableHue(color, stageBg);
  const shutterFill = vividBase(color);
  const quietFill = isDark ? withAlpha(Palette.white, 0.08) : withAlpha(Palette.white, 0.85);
  const quietBorder = isDark ? withAlpha(Palette.white, 0.14) : withAlpha(Palette.slate[900], 0.08);

  const SHUTTER = SHUTTER_BY_SIZE[size];
  const SHUTTER_CORE = SHUTTER - 12;
  const DOCK = DOCK_BY_SIZE[size];
  // Pill preset gives circles; the Apple presets give soft squircles.
  const shape = (box: number) => Math.min(radius.control * 1.6, box / 2);
  return StyleSheet.create({
    root: { flex: 1, gap: Spacing.md },
    overlayRow: {
      position: 'absolute',
      top: Spacing.md,
      left: Spacing.base,
      right: Spacing.base,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    status: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, flexShrink: 1 },
    linkText: { ...Typography.caption, fontWeight: '700', color: accentText, flexShrink: 1 },
    underline: { textDecorationLine: 'underline' },
    warningText: { color: isDark ? Palette.amber[200] : Palette.amber[700] },
    viewfinder: {
      flex: 1,
      minHeight: 200,
      paddingTop: Spacing.xxl,
      paddingBottom: Spacing.xxl,
      paddingHorizontal: Spacing.lg,
      borderRadius: Math.min(radius.card * 1.8, 32),
      overflow: 'hidden',
      backgroundColor: stageBg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: withAlpha(color, isDark ? 0.3 : 0.18),
    },
    stage: { flex: 1 },
    stageBody: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.xs },
    dots: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.xs },
    dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: withAlpha(color, 0.35) },
    dotActive: { width: 18, backgroundColor: color },
    noticeIcon: {
      width: MASCOT_SIZE - Spacing.base,
      height: MASCOT_SIZE - Spacing.base,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.xs,
      backgroundColor: solidCard,
    },
    cta: { minHeight: 32, justifyContent: 'center' },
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
    mascot: { height: MASCOT_SIZE, marginBottom: Spacing.xs },
    accentColor: { color: accentText },
    prompt: {
      ...Typography.h3,
      fontWeight: '800',
      letterSpacing: -0.3,
      textAlign: 'center',
      color: theme.text,
    },
    subPrompt: { ...Typography.caption, color: theme.textSecondary, textAlign: 'center' },
    statusText: { ...Typography.caption, fontWeight: '700', color: theme.successText, textAlign: 'center' },
    hint: {
      ...Typography.caption,
      position: 'absolute',
      left: Spacing.md,
      right: Spacing.md,
      bottom: Spacing.md,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    panel: {
      paddingBottom: Spacing.xxs,
      borderRadius: Math.min(radius.card * 1.8, 32),
      backgroundColor: quietFill,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: quietBorder,
    },
    // Tinted, not solid: set apart from the rows below without shouting.
    dock: {
      flexDirection: 'row',
      alignItems: 'center',
      height: DOCK,
      margin: Spacing.xs,
      paddingHorizontal: Spacing.xs,
      borderRadius: Math.min(radius.card * 1.8, 32) - Spacing.xs,
      backgroundColor: withAlpha(color, isDark ? 0.22 : 0.09),
    },
    sideSlot: { flex: 1 },
    lockHint: {
      position: 'absolute',
      bottom: DOCK,
      alignSelf: 'center',
      alignItems: 'center',
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: Math.min(radius.control * 2, 24),
      backgroundColor: solidCard,
      elevation: 6,
    },
    lockText: { ...Typography.caption, fontWeight: '700', color: theme.text },
    sideAction: {
      height: DOCK - Spacing.md,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      borderRadius: shape(DOCK - Spacing.md),
    },
    sideActionActive: { backgroundColor: shutterFill },
    actionLabel: { ...Typography.body2, fontWeight: '700', color: theme.text, flexShrink: 1 },
    shutterSlot: { width: SHUTTER + Spacing.md, height: DOCK, alignItems: 'center', justifyContent: 'center' },
    // Raised above the pill: taller than the dock on purpose.
    shutterTarget: { position: 'absolute', top: (DOCK - SHUTTER) / 2 - Spacing.xs },
    shutter: {
      width: SHUTTER,
      height: SHUTTER,
      borderRadius: shape(SHUTTER),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: solidCard,
      borderWidth: 2,
      borderColor: withAlpha(color, isDark ? 0.4 : 0.22),
    },
    shutterCore: {
      width: SHUTTER_CORE,
      height: SHUTTER_CORE,
      borderRadius: shape(SHUTTER_CORE),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: shutterFill,
    },
    onShutter: { color: Palette.white },
    onColor: { color: Palette.white },
    disabled: { opacity: 0.5 },
  });
};
