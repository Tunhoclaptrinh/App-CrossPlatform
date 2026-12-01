import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableAccentColor } from '@/utils';

export const createTextLinkStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    button: { paddingHorizontal: Spacing.xs, minWidth: 0 },
    text: { color: readableAccentColor(theme), fontWeight: '700' },
  });
