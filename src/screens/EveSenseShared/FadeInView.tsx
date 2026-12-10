import React, { useEffect, useMemo, useRef } from 'react';
import { Animated } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useThemeMode } from '@/hooks';

export interface FadeInViewProps {
  children: React.ReactNode;
  /** Position in a staggered sequence; each step adds 60 ms. */
  index?: number;
  style?: StyleProp<ViewStyle>;
}

/** Gentle rise-and-fade entrance, skipped when Reduce Motion is on. */
export const FadeInView: React.FC<FadeInViewProps> = ({
  children,
  index = 0,
  style,
}) => {
  const { reduceMotion } = useThemeMode();
  const progress = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1);
      return;
    }
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      delay: index * 60,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [index, progress, reduceMotion]);

  const motionStyle = useMemo(
    () => ({
      opacity: progress,
      transform: [
        {
          translateY: progress.interpolate({
            inputRange: [0, 1],
            outputRange: [14, 0],
          }),
        },
      ],
    }),
    [progress],
  );

  return <Animated.View style={[style, motionStyle]}>{children}</Animated.View>;
};
