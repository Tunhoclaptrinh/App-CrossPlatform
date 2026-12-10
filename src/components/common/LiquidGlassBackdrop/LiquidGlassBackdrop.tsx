import React from 'react';
import { View } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import { useThemeMode } from '@/hooks/useThemeMode';
import {
  styles,
  getGlassTint,
  getLiquidTint,
  createRimStyle,
  createSolidFillStyle,
} from './styles';
import type { LiquidGlassBackdropProps } from './types';

/**
 * Real-blur frosted fill for floating chrome (header pill, bottom nav), tuned
 * like Telegram's bars: strong blur under a neutral tint, no sheen or colour
 * cast. In the flat surface style it paints a plain opaque fill. Renders as the first child of a rounded container with
 * `overflow: 'hidden'`. Works on iOS and Android (`@react-native-community/blur`).
 */
export const LiquidGlassBackdrop: React.FC<LiquidGlassBackdropProps> = React.memo(
  ({ blurAmount = 32, rimRadius }) => {
    const { isDark, isGlassTheme, isLiquid, theme } = useThemeMode();
    const tint = isLiquid ? getLiquidTint(isDark) : getGlassTint(isDark);
    // Flat surface style: same container, plain opaque fill instead of blur.
    if (!isGlassTheme) {
      return <View pointerEvents="none" style={[styles.fill, createSolidFillStyle(theme.card).fill]} />;
    }
    return (
      <>
        <View pointerEvents="none" style={styles.clip}>
          <BlurView
            style={styles.fill}
            blurType={isDark ? 'dark' : 'light'}
            blurAmount={blurAmount}
            overlayColor={tint}
            reducedTransparencyFallbackColor={isDark ? '#0F172A' : '#FFFFFF'}
          />
        </View>
        {isLiquid && rimRadius !== undefined ? (
          <View pointerEvents="none" style={createRimStyle(isDark, rimRadius).rim} />
        ) : null}
      </>
    );
  },
);

LiquidGlassBackdrop.displayName = 'LiquidGlassBackdrop';
