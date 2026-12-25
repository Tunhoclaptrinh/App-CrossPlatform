import { StyleSheet } from 'react-native';
import { ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    content: {
      ...screenRhythm,
      flexGrow: 1,
      paddingBottom: Spacing.huge,
      gap: Spacing.lg,
    },
    section: { gap: Spacing.md },
    group: { marginBottom: Spacing.none },
    extensionRow: {
      paddingHorizontal: Spacing.base,
      paddingVertical: Spacing.base,
    },
    extensionTitle: { ...Typography.subtitle2, fontWeight: '700' },
    extensionDescription: { ...Typography.body2, color: theme.textSecondary },
    runtimeBadge: {
      alignSelf: 'flex-start',
      height: 'auto',
      minHeight: ControlSize.badgeHeightSm,
      paddingVertical: Spacing.xxs,
    },
    stackedRuntime: { gap: Spacing.xs },
  });
