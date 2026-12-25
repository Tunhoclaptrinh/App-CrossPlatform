import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, ControlSize, Shadows, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils/colorContrast';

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
    height: Spacing.huge,
    minHeight: Spacing.huge,
    borderRadius: BorderRadius.md,
  },
});

export const createDraftCardStyles = (theme: ThemeColors, isDark: boolean) => {
  const surface = isDark ? Colors.dark : Colors.light;
  const accentColor = readableAccentColor(theme);
  const styles = StyleSheet.create({
    card: {
      padding: Spacing.base,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: surface.border,
      backgroundColor: surface.card,
      gap: Spacing.sm,
      ...Shadows.md,
      shadowOpacity: isDark ? 0.25 : 0.06,
      shadowRadius: 8,
      elevation: 2,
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
      maxWidth: '60%',
      paddingHorizontal: Spacing.xs,
      paddingVertical: Spacing.xs,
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
      gap: Spacing.xs,
    },
    addChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.md.height,
      paddingHorizontal: Spacing.xs,
      paddingVertical: Spacing.xs,
    },
    addChipText: {
      ...Typography.caption,
      fontWeight: '600',
      color: accentColor,
    },
    destinationLine: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      minHeight: ControlSize.md.height,
      paddingVertical: Spacing.xs,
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
