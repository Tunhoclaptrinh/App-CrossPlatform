import React, { useMemo, useRef } from 'react';
import { Animated, Pressable } from 'react-native';
import type {
  AccessibilityRole,
  AccessibilityState,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useThemeMode } from '@/hooks';

export interface PressableScaleProps {
  children: React.ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  disabled?: boolean;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityRole?: AccessibilityRole;
  accessibilityState?: AccessibilityState;
  style?: StyleProp<ViewStyle>;
  /** Layout style for the outer touch target (e.g. `flex: 1` inside a row). */
  containerStyle?: StyleProp<ViewStyle>;
  /** Scale reached while pressed (default 0.96). */
  pressedScale?: number;
}

/** Springy "squish" feedback used across EveSense cards and tiles. */
export const PressableScale: React.FC<PressableScaleProps> = ({
  children,
  onPress,
  onLongPress,
  onPressIn,
  onPressOut,
  disabled,
  testID,
  accessibilityLabel,
  accessibilityRole = 'button',
  accessibilityState,
  style,
  containerStyle,
  pressedScale = 0.96,
}) => {
  const { reduceMotion } = useThemeMode();
  const scale = useRef(new Animated.Value(1)).current;
  const scaleStyle = useMemo(() => ({ transform: [{ scale }] }), [scale]);

  const animateTo = (value: number) => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: true,
      speed: 40,
      bounciness: value === 1 ? 8 : 0,
    }).start();
  };

  return (
    <Pressable
      testID={testID}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ ...accessibilityState, disabled: !!disabled }}
      disabled={disabled}
      style={containerStyle}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={() => {
        animateTo(pressedScale);
        onPressIn?.();
      }}
      onPressOut={() => {
        animateTo(1);
        onPressOut?.();
      }}
    >
      <Animated.View style={[style, scaleStyle]}>
        {children}
      </Animated.View>
    </Pressable>
  );
};
