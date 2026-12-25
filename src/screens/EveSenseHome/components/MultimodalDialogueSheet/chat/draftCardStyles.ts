import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, ControlSize, Shadows, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils/colorContrast';
import { withAlpha } from '@/screens/EveSenseShared';

export const draftCardLayout = StyleSheet.create({
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xxs,
  },
  sendButtonWrap: {
    flex: 1,
  },
  sendButton: {
    height: 'auto',
    minHeight: Spacing.huge,
    borderRadius: BorderRadius.pill,
  },
});

export const createDraftCardStyles = (theme: ThemeColors, isDark: boolean) => {
  const surface = isDark ? Colors.dark : Colors.light;
  const accentColor = readableAccentColor(theme);
  const tint = withAlpha(theme.primary, isDark ? 0.20 : 0.08);
  const styles = StyleSheet.create({
    card: {
      padding: Spacing.base,
      borderRadius: Spacing.xl,
      borderWidth: 1,
      borderColor: surface.border,
      backgroundColor: surface.card,
      gap: Spacing.sm,
      ...Shadows.sm,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    title: {
      ...Typography.subtitle,
      fontWeight: '700',
      color: theme.text,
      flexShrink: 1,
    },
    typeChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.md.height,
      maxWidth: '64%',
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.pill,
      backgroundColor: tint,
    },
    typeChipText: {
      ...Typography.caption,
      fontWeight: '600',
      color: accentColor,
      flexShrink: 1,
    },
    rowsList: {
      gap: 0,
    },
    fieldRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: Spacing.sm,
      minHeight: ControlSize.md.height,
      paddingVertical: Spacing.xs,
    },
    fieldRowDivider: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: surface.borderLight,
    },
    fieldLabel: {
      maxWidth: '46%',
      flexShrink: 1,
      ...Typography.body2,
      color: theme.textSecondary,
    },
    fieldValue: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: Spacing.xs,
      flex: 1,
    },
    fieldValueText: {
      ...Typography.body2,
      fontWeight: '600',
      color: theme.text,
      flexShrink: 1,
      textAlign: 'right',
    },
    addChipsRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.sm,
    },
    addChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.md.height,
      maxWidth: '100%',
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.pill,
      backgroundColor: surface.surfaceSubtle,
    },
    addChipText: {
      ...Typography.caption,
      fontWeight: '600',
      color: accentColor,
      flexShrink: 1,
    },
    destinationLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.md.height,
      alignSelf: 'flex-start',
      maxWidth: '100%',
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xs,
      borderRadius: BorderRadius.pill,
      backgroundColor: surface.surfaceSubtle,
    },
    destinationText: {
      ...Typography.caption,
      color: theme.textSecondary,
      flexShrink: 1,
    },
    menuButton: {
      width: Spacing.huge,
      height: Spacing.huge,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: BorderRadius.circle,
      backgroundColor: surface.surfaceSubtle,
    },
    disabled: {
      opacity: 0.45,
    },
  });

  return {
    ...styles,
    accentColor,
    iconColor: theme.textSecondary,
    textColor: theme.text,
  };
};

/** The chat's one-line send row: where it goes, and a small Send button. */
export const chatSendLayout = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  destination: {
    flex: 1,
  },
  button: {
    minWidth: Spacing.huge * 2,
  },
});
