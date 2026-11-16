import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '@/hooks/useThemeMode';
import type { AppTypingIndicatorProps } from './types';
import { createTypingStyles } from './styles';

const DOTS = [0, 1, 2];

/** Telegram-style "…is typing" dots; static when the user prefers reduced motion. */
export function AppTypingIndicator({
  bubble = true,
  dotSize = 6,
  accessibilityLabel,
}: AppTypingIndicatorProps) {
  const { t } = useTranslation();
  const { theme, reduceMotion } = useThemeMode();
  const styles = useMemo(
    () => createTypingStyles(theme, dotSize),
    [theme, dotSize],
  );
  const values = useRef(DOTS.map(() => new Animated.Value(0.35))).current;
  useEffect(() => {
    if (reduceMotion) {
      values.forEach(value => value.setValue(0.7));
      return;
    }
    const loop = Animated.loop(
      Animated.stagger(
        160,
        values.map(value =>
          Animated.sequence([
            Animated.timing(value, {
              toValue: 1,
              duration: 320,
              useNativeDriver: true,
            }),
            Animated.timing(value, {
              toValue: 0.35,
              duration: 320,
              useNativeDriver: true,
            }),
          ]),
        ),
      ),
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, values]);
  const dots = (
    <View
      style={styles.dots}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel ?? t('messaging.typing')}
    >
      {values.map((value, index) => (
        <Animated.View
          key={DOTS[index]}
          style={[styles.dot, { opacity: value }]}
        />
      ))}
    </View>
  );
  return bubble ? (
    <View style={styles.row}>
      <View style={styles.bubble}>{dots}</View>
    </View>
  ) : (
    dots
  );
}
