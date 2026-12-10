import { StyleSheet } from 'react-native';

/**
 * Neutral, Telegram-like frosted tint laid over the blur. Heavy enough that
 * colourful content underneath only shows as a faint hint, so the chrome stays
 * calm and identical on every screen; labels keep full contrast.
 */
export const getGlassTint = (isDark: boolean) =>
  isDark ? 'rgba(17, 21, 32, 0.84)' : 'rgba(247, 248, 250, 0.86)';

/** Liquid lets more of the colour behind show through the blur. */
export const getLiquidTint = (isDark: boolean) =>
  isDark ? 'rgba(17, 21, 32, 0.66)' : 'rgba(255, 255, 255, 0.64)';

export const createRimStyle = (isDark: boolean, borderRadius: number) =>
  StyleSheet.create({
    rim: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      borderRadius,
      boxShadow: [
        { offsetX: 0, offsetY: 1, blurRadius: 0, color: isDark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 1)', inset: true },
        { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.75)', inset: true },
        { offsetX: 0, offsetY: -8, blurRadius: 16, color: isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.45)', inset: true },
      ],
    },
  });

export const createSolidFillStyle = (backgroundColor: string) =>
  StyleSheet.create({ fill: { backgroundColor } });

export const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  // Android's native blur view draws outside its bounds unless clipped.
  clip: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
});
