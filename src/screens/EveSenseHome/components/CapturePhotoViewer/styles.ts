import { StyleSheet } from 'react-native';
import {
  BorderRadius,
  Colors,
  ControlSize,
  Palette,
  Spacing,
  Typography,
} from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    overlay: {
      position: 'absolute',
      top: Spacing.none,
      bottom: Spacing.none,
      left: Spacing.none,
      right: Spacing.none,
      zIndex: 1,
      backgroundColor: Colors.dark.background,
      padding: Spacing.base,
      gap: Spacing.md,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    title: { flex: 1, gap: Spacing.xs },
    heading: { color: Palette.white, fontWeight: Typography.title.fontWeight },
    caption: { color: Palette.slate[300] },
    close: {
      minWidth: ControlSize.md.height,
      minHeight: ControlSize.md.height,
      borderRadius: BorderRadius.pill,
      backgroundColor: theme.primary,
    },
    image: { flex: 1, width: '100%', minHeight: 0 },
    error: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
    action: {
      flex: 1,
      minWidth: Spacing.massive * 2,
      minHeight: ControlSize.md.height,
      height: 'auto',
    },
  });
