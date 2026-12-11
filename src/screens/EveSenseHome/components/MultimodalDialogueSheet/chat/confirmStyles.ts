import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import { readableHue } from '@/screens/EveSenseShared';

export const createConfirmStyles = (theme: ThemeColors, isDark: boolean) => StyleSheet.create({
  card: { borderRadius: BorderRadius.lg, backgroundColor: (isDark ? Colors.dark : Colors.light).card, padding: Spacing.base, gap: Spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  choices: { flexDirection: 'row', flexWrap: 'wrap', columnGap: Spacing.md },
  choice: { minHeight: ControlSize.md.height, paddingHorizontal: Spacing.xs, justifyContent: 'center' },
  choiceText: { ...Typography.body2, fontWeight: '400', color: theme.text },
  choiceSelected: { fontWeight: '700', color: readableHue(theme.primary, (isDark ? Colors.dark : Colors.light).card) },
  primaryButton: { minHeight: Spacing.huge, borderRadius: BorderRadius.md },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
});
