import { StyleSheet } from 'react-native';
import { BorderRadius } from '@/constants';

const rim = {
  position: 'absolute' as const,
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  borderRadius: BorderRadius.lg,
  borderWidth: 1,
};

export const glassSheenStyles = StyleSheet.create({
  rimVivid: {
    ...rim,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderTopColor: 'rgba(255, 255, 255, 0.34)',
  },
  rimSoft: {
    ...rim,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    borderTopColor: 'rgba(255, 255, 255, 0.95)',
  },
});
