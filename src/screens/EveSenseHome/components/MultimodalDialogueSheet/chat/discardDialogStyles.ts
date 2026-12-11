import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, Shadows, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { withAlpha } from '@/screens/EveSenseShared';
import { readableAccentColor } from '@/utils/colorContrast';

const ICON_RING = Spacing.xxl + Spacing.xl;
const CARD_MAX_WIDTH = 326;

export const createDiscardDialogStyles = (theme: ThemeColors, isDark: boolean) => {
  const surface = isDark ? Colors.dark : Colors.light;
  const accent = readableAccentColor(theme);
  const softAccent = withAlpha(theme.primary, isDark ? 0.22 : 0.12);

  const styles = StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: Spacing.lg,
    },
    veil: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      backgroundColor: 'rgba(43,27,42,0.4)',
    },
    card: {
      width: '100%',
      maxWidth: CARD_MAX_WIDTH,
      borderRadius: BorderRadius.lg,
      padding: Spacing.xl,
      backgroundColor: surface.card,
      borderWidth: 1,
      borderColor: surface.border,
      alignItems: 'center',
      gap: Spacing.sm,
      ...Shadows.xl,
    },
    iconCircle: {
      width: ICON_RING,
      height: ICON_RING,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: softAccent,
      marginBottom: Spacing.xs,
    },
    title: {
      ...Typography.h3,
      fontWeight: '800',
      color: theme.text,
      textAlign: 'center',
    },
    description: {
      ...Typography.body2,
      color: theme.textSecondary,
      textAlign: 'center',
    },
    error: {
      ...Typography.caption,
      color: theme.errorText,
      textAlign: 'center',
    },
    actions: {
      width: '100%',
      gap: Spacing.sm,
      marginTop: Spacing.sm,
    },
    button: {
      height: Spacing.huge,
      minHeight: Spacing.huge,
    },
    dangerText: {
      color: theme.errorText,
      fontWeight: '600',
    },
  });

  return {
    ...styles,
    accent,
  };
};
