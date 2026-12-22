import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import { withAlpha } from '@/screens/EveSenseShared/color';

const GLASS = withAlpha(Palette.white, 0.2);
const GLASS_BORDER = withAlpha(Palette.white, 0.32);
/** Near-white text on the vivid widget surface. */
const ON_VIVID_SOFT = withAlpha(Palette.white, 0.92);

export const WIDGET_HIT_SLOP = {
  top: Spacing.sm,
  bottom: Spacing.sm,
  left: Spacing.sm,
  right: Spacing.sm,
};

export const createWidgetStyles = (color: string) =>
  StyleSheet.create({
    widget: {
      minHeight: 156,
      borderRadius: BorderRadius.lg,
      overflow: 'hidden',
      padding: Spacing.md,
      justifyContent: 'space-between',
      backgroundColor: color,
      shadowColor: color,
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 6,
    },
    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'flex-start',
    },
    glassIcon: {
      width: 40,
      height: 40,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: GLASS,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: GLASS_BORDER,
    },
    editButton: {
      width: 30,
      height: 30,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(Palette.black, 0.16),
    },
    onColor: { color: Palette.white },
    textBlock: { gap: 2, marginTop: Spacing.md, paddingRight: Spacing.xl },
    title: {
      ...Typography.body,
      fontWeight: '700',
      letterSpacing: -0.2,
      color: Palette.white,
    },
    subtitle: {
      ...Typography.caption,
      color: ON_VIVID_SOFT,
    },
    runBadge: {
      position: 'absolute',
      right: Spacing.md,
      bottom: Spacing.md,
      width: 28,
      height: 28,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: GLASS,
    },
    emptyWidget: {
      borderRadius: BorderRadius.lg,
      overflow: 'hidden',
      padding: Spacing.lg,
      gap: Spacing.sm,
      backgroundColor: color,
      shadowColor: color,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.3,
      shadowRadius: 18,
      elevation: 6,
    },
    emptyTitle: {
      ...Typography.h3,
      fontWeight: '800',
      letterSpacing: -0.3,
      color: Palette.white,
      marginTop: Spacing.xs,
    },
    emptyHint: {
      ...Typography.body2,
      color: ON_VIVID_SOFT,
    },
    emptyAction: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'flex-start',
      gap: Spacing.xs,
      marginTop: Spacing.xs,
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.sm,
      borderRadius: BorderRadius.pill,
      backgroundColor: Palette.white,
    },
    emptyActionText: {
      ...Typography.body2,
      fontWeight: '700',
      color,
    },
  });
