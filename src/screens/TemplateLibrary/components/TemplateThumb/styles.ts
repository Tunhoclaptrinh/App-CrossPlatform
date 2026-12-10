import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing } from '@/constants';
import { withAlpha } from '@/screens/EveSenseShared';

export const createThumbStyles = (color: string, isDark: boolean, large?: boolean) => {
  const node = large ? 40 : 28;
  const main = large ? 64 : 44;
  const surface = isDark ? Palette.slate[800] : Palette.white;
  return StyleSheet.create({
    thumb: {
      height: large ? 120 : 76,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: BorderRadius.lg,
      overflow: large ? 'hidden' : 'visible',
      backgroundColor: withAlpha(color, isDark ? 0.24 : 0.12),
    },
    blobLeft: {
      position: 'absolute',
      left: -Spacing.xl,
      bottom: -Spacing.xxl,
      width: main * 1.6,
      height: main * 1.6,
      borderRadius: main,
      backgroundColor: withAlpha(color, 0.1),
    },
    blobRight: {
      position: 'absolute',
      right: -Spacing.base,
      top: -Spacing.xl,
      width: main * 1.3,
      height: main * 1.3,
      borderRadius: main,
      backgroundColor: withAlpha(color, 0.12),
    },
    node: {
      width: node,
      height: node,
      borderRadius: node / 2,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: surface,
    },
    link: { width: large ? Spacing.xl : Spacing.sm, height: 2, backgroundColor: withAlpha(color, 0.45) },
    main: {
      width: main,
      height: main,
      borderRadius: main * 0.34,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: color,
    },
  });
};
