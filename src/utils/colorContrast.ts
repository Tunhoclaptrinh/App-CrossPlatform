import type { ThemeColors } from '@/constants/colors';
import { Palette } from '@/constants/colors';

/** Relative luminance for opaque #RGB/#RRGGBB colors (sRGB, WCAG 2.2). */
export function relativeLuminance(color: string): number | null {
  const hex = color.replace(/^#/, '');
  const normalized = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex;
  if (!/^[\da-f]{6}$/i.test(normalized)) return null;
  const channels = [0, 2, 4].map(offset => {
    const value = parseInt(normalized.slice(offset, offset + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}
export function contrastRatio(
  foreground: string,
  background: string,
): number | null {
  const a = relativeLuminance(foreground),
    b = relativeLuminance(background);
  if (a === null || b === null) return null;
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
/** Retain white when AA-readable; bright solid fills use black. Transparent fills need compositing. */
export function readableOnColor(background: string): string {
  const whiteRatio = contrastRatio(Palette.white, background);
  return whiteRatio === null || whiteRatio >= 4.5
    ? Palette.white
    : Palette.black;
}

/** Preserve the accent hue while keeping small labels legible on its tonal surface. */
export function readableAccentColor(colors: Pick<ThemeColors, 'primary' | 'primaryLight' | 'primaryDark'>): string {
  if ((contrastRatio(colors.primary, colors.primaryLight) ?? 0) >= 4.5) return colors.primary;
  if ((contrastRatio(colors.primaryDark, colors.primaryLight) ?? 0) >= 4.5) return colors.primaryDark;
  return readableOnColor(colors.primaryLight);
}
