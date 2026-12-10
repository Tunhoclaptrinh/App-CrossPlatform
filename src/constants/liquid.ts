import type { ViewStyle } from 'react-native';

/** Card and group corner radius of the Liquid surface style. */
export const LIQUID_CARD_RADIUS = 26;

/**
 * Liquid surface material: a bright inner rim instead of a grey border, and a
 * wide soft shadow tinted by the accent instead of Android's hard `elevation`.
 * `floating` is for layers above content (header, tab bar, docked actions),
 * which stay translucent so the blur shows through; `card` is for content.
 */
export const liquidSurface = (
  accent: string,
  isDark: boolean,
  level: 'card' | 'floating' | 'soft' | 'flat',
): ViewStyle => {
  const floating = level === 'floating';
  // 'soft' and 'flat' keep the glass rim but pull the accent shadow back.
  const quiet = level === 'soft' || level === 'flat';
  const rim = isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.70)';
  const glint = isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 1)';
  const shade = isDark ? '#000000' : accent;
  return {
    borderWidth: 0,
    borderColor: 'transparent',
    shadowColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
    boxShadow: [
      { offsetX: 0, offsetY: 1, blurRadius: 0, color: glint, inset: true },
      { offsetX: 0, offsetY: 0, blurRadius: 0, spreadDistance: 1, color: rim, inset: true },
      ...(quiet ? [] : [
        {
          offsetX: 0,
          offsetY: floating ? 12 : 8,
          blurRadius: floating ? 30 : 22,
          color: `${shade}${isDark ? '66' : floating ? '2E' : '1C'}`,
        },
        { offsetX: 0, offsetY: 1, blurRadius: 4, color: `${shade}${isDark ? '33' : '12'}` },
      ]),
      ...(level === 'soft'
        ? [{ offsetX: 0, offsetY: 3, blurRadius: 12, color: `${shade}${isDark ? '40' : '14'}` }]
        : []),
    ],
  };
};
