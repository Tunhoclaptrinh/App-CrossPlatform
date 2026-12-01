import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Palette, Spacing, Typography } from '@/constants';
import { vividBase } from '@/screens/EveSenseShared';

export const TASK_CHIP_HIT_SLOP = {
  top: Spacing.sm,
  bottom: Spacing.sm,
  left: Spacing.xs,
  right: Spacing.sm,
};

export const createTaskChipStyles = (color: string) => {
  const base = vividBase(color);
  return StyleSheet.create({
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      height: ControlSize.md.height,
      maxWidth: 220,
      paddingLeft: Spacing.xs,
      paddingRight: Spacing.xs,
      borderRadius: BorderRadius.pill,
      backgroundColor: base,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: 'rgba(255, 255, 255, 0.22)',
    },
    run: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flexShrink: 1,
      paddingRight: Spacing.sm,
    },
    iconWrap: {
      width: ControlSize.sm.height - 2,
      height: ControlSize.sm.height - 2,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    title: {
      ...Typography.body2,
      fontWeight: '700',
      color: Palette.white,
      flexShrink: 1,
    },
    edit: {
      width: 28,
      height: 28,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(0, 0, 0, 0.18)',
    },
    onColor: { color: Palette.white },
    disabled: { opacity: 0.5 },
  });
};
