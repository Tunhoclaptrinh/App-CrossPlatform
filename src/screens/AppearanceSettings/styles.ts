import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

const SWATCH = 40;

export const createStyles = (
  theme: ThemeColors,
  radius: RadiusPresetConfig,
  _isDark: boolean,
) =>
  StyleSheet.create({
    content: {
      ...screenRhythm,
      paddingBottom: Spacing.huge,
      gap: Spacing.base,
    },
    group: { marginBottom: Spacing.none },
    preview: {
      height: 176,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: Spacing.sm,
      borderRadius: radius.card,
      backgroundColor: theme.surfaceSubtle,
    },
    section: { gap: Spacing.sm },
    sectionTitle: { ...Typography.body2, fontWeight: '700', color: theme.text },
    row: { flexDirection: 'row', gap: Spacing.sm },
    scene: {
      flex: 1,
      height: 52,
      alignItems: 'center',
      justifyContent: 'flex-end',
      paddingBottom: Spacing.xs,
      borderRadius: Math.min(radius.control, 18),
      borderWidth: 2,
      borderColor: theme.border,
    },
    sceneSelected: { borderColor: theme.primary, borderWidth: 3 },
    sceneLabel: { ...Typography.caption, fontWeight: '700', color: theme.text },
    dots: { flexDirection: 'row', justifyContent: 'space-between' },
    dot: {
      width: SWATCH,
      height: SWATCH,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    switches: { gap: Spacing.sm },
    error: { ...Typography.caption, color: theme.errorText },
  });
