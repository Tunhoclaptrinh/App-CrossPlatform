import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { withAlpha } from '@/screens/EveSenseShared';

export const STORY_BUBBLE = 58;
export const STORY_RING = STORY_BUBBLE + 10;

export const createStoryStyles = (
  theme: ThemeColors,
  color: string,
  isDark: boolean,
) =>
  StyleSheet.create({
    item: { width: STORY_RING + Spacing.md },
    pressable: { alignItems: 'center', gap: Spacing.xs },
    ring: {
      width: STORY_RING,
      height: STORY_RING,
      alignItems: 'center',
      justifyContent: 'center',
    },
    idleRing: {
      position: 'absolute',
      top: 0,
      left: 0,
      width: STORY_RING,
      height: STORY_RING,
      borderRadius: BorderRadius.circle,
      borderWidth: 1.5,
      borderColor: withAlpha(color, isDark ? 0.35 : 0.22),
    },
    bubble: {
      width: STORY_BUBBLE,
      height: STORY_BUBBLE,
      borderRadius: BorderRadius.circle,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(color, isDark ? 0.22 : 0.12),
    },
    lock: {
      position: 'absolute',
      right: 0,
      bottom: 0,
      width: Spacing.lg,
      height: Spacing.lg,
      borderRadius: BorderRadius.circle,
      borderWidth: 2,
      borderColor: theme.background,
      backgroundColor: color,
      alignItems: 'center',
      justifyContent: 'center',
    },
    onColor: { color: Palette.white },
    label: {
      ...Typography.caption,
      color: theme.textSecondary,
      textAlign: 'center',
      maxWidth: STORY_RING + Spacing.md,
    },
    labelActive: { color: theme.text, fontWeight: '700' },
  });
