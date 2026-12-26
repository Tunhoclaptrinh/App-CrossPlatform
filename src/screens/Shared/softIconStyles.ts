import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize } from '@/constants';
import { withAlpha } from './color';

export const createSoftIconStyles = (primary: string, isDark: boolean) => StyleSheet.create({
  circle: {
    width: ControlSize.sm.height,
    height: ControlSize.sm.height,
    borderRadius: BorderRadius.circle,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: withAlpha(primary, isDark ? 0.24 : 0.12),
  },
});
