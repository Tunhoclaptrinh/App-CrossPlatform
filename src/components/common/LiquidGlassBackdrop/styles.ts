import { StyleSheet } from 'react-native';

/**
 * Neutral, Telegram-like frosted tint laid over the blur. Heavy enough that
 * colourful content underneath only shows as a faint hint, so the chrome stays
 * calm and identical on every screen; labels keep full contrast.
 */
export const getGlassTint = (isDark: boolean) =>
  isDark ? 'rgba(17, 21, 32, 0.84)' : 'rgba(247, 248, 250, 0.86)';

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
