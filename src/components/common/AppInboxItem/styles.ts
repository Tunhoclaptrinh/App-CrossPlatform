import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';

export const styles = StyleSheet.create({
  trailing: { alignItems: 'flex-end', gap: Spacing.xs },
  preview: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  previewText: { flexShrink: 1 },
});
