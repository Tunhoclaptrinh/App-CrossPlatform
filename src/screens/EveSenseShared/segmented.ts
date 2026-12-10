import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { ControlSize, Palette } from '@/constants';
import { useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils/colorContrast';
import { mix } from './color';

const styles = StyleSheet.create({ segment: { height: ControlSize.md.height } });

/**
 * One look for every choice bar: a soft accent thumb on a clean track.
 * Spread it onto `AppSegmentedControl`.
 */
export function useSegmentedLook() {
  const { theme, isDark } = useThemeMode();
  return useMemo(() => {
    const surface = isDark ? Palette.slate[900] : Palette.white;
    return {
      variant: 'pill' as const,
      style: styles.segment,
      trackColor: surface,
      borderColor: mix(theme.primary, isDark ? 0.3 : 0.12, surface),
      activeThumbColor: mix(theme.primary, isDark ? 0.24 : 0.11, surface),
      activeBorderColor: mix(theme.primary, isDark ? 0.45 : 0.22, surface),
      activeColor: readableAccentColor(theme),
      inactiveColor: theme.textSecondary,
    };
  }, [theme, isDark]);
}
