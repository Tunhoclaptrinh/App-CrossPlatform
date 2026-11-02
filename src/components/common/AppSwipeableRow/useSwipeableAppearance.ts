import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useThemeMode } from '@/hooks/useThemeMode';
import { createSwipeableStyles } from './styles';

export function useSwipeableAppearance() {
  const { theme, radiusTokens, reduceMotion, customCardRadius } =
    useThemeMode();
  const [systemReduced, setSystemReduced] = useState(false);
  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(value => {
        if (active) setSystemReduced(value);
      })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setSystemReduced,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);
  const styles = useMemo(
    () =>
      createSwipeableStyles(
        {
          card: theme.card,
          primarySoft: theme.primaryLight,
          primaryText: theme.primary,
          errorSoft: theme.errorLight,
          error: theme.errorText,
        },
        customCardRadius ?? radiusTokens.card,
        radiusTokens.control,
      ),
    [theme, radiusTokens, customCardRadius],
  );
  return { styles, reducedMotion: reduceMotion || systemReduced };
}
