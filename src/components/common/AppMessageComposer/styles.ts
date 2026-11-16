import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';

export const styles = StyleSheet.create({
  container: { gap: Spacing.sm },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
