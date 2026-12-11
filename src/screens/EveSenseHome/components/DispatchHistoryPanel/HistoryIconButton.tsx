import React from 'react';
import { TouchableOpacity, type TouchableOpacityProps } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { haptics } from '@/utils/haptics';
import { iconActionStyles } from './styles';

type Props = Pick<TouchableOpacityProps,
  'testID' | 'style' | 'disabled' | 'accessibilityLabel' | 'accessibilityHint' | 'accessibilityState' | 'onPress'
> & { icon: LucideIcon; color: string; size?: number };

/** Unfilled icon actions retain their disclosure state, label and existing haptic feedback. */
export function HistoryIconButton({ icon: Icon, color, size = 18, style, disabled, accessibilityState, onPress, ...props }: Props) {
  return (
    <TouchableOpacity
      {...props}
      accessibilityRole="button"
      accessibilityState={{ ...accessibilityState, disabled: Boolean(disabled) }}
      disabled={disabled}
      style={[style, disabled && iconActionStyles.disabled]}
      onPress={event => {
        haptics.light();
        onPress?.(event);
      }}
    >
      <Icon size={size} color={color} />
    </TouchableOpacity>
  );
}
