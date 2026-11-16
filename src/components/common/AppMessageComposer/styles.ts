import { StyleSheet } from 'react-native';
import {
  BorderRadius,
  Spacing,
  ControlSize,
  type ThemeColors,
} from '@/constants';

export const createComposerStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    capsule: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: Spacing.xs,
      padding: Spacing.xs,
      borderRadius: BorderRadius.pill,
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
    },
    bare: { flex: 1, marginBottom: 0 },
  });

export const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  compactRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm },
  compactInput: { flex: 1, marginBottom: 0 },
  circle: {
    width: ControlSize.md.height,
    height: ControlSize.md.height,
    paddingHorizontal: 0,
  },
});
