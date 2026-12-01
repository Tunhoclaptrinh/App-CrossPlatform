/** Small colour helpers for EveSense product surfaces (hex in, hex/rgba out). */

const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

/**
 * Accepts `#RGB`, `#RRGGBB`, `#RRGGBBAA` and `rgb()/rgba()` (alpha ignored, so a
 * translucent glass surface is treated as its opaque colour). Anything else
 * (e.g. `transparent`) falls back to white.
 */
function parse(input: string): [number, number, number] {
  const rgb = input.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  const clean = input.replace('#', '');
  if (!/^[0-9a-fA-F]{3,8}$/.test(clean)) return [255, 255, 255];
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(char => char + char)
          .join('')
      : clean.slice(0, 6);
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

/** `#RRGGBB` + alpha (0–1) → `rgba(...)`. */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = parse(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Mix a colour toward white (amount > 0) or black (amount < 0), amount in -1…1. */
export function tint(hex: string, amount: number): string {
  const target = amount > 0 ? 255 : 0;
  const ratio = Math.abs(amount);
  const [r, g, b] = parse(hex).map(channel =>
    clamp(channel + (target - channel) * ratio),
  );
  return `#${[r, g, b].map(channel => channel.toString(16).padStart(2, '0')).join('')}`;
}

function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map(channel => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two opaque hex colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Opaque result of painting `color` at `alpha` over `background`. */
export function mix(color: string, alpha: number, background: string): string {
  const fg = parse(color);
  const bg = parse(background);
  return `#${fg
    .map((channel, index) =>
      clamp(channel * alpha + bg[index] * (1 - alpha))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/**
 * Darkest-needed shade of `color` that keeps white text (incl. 92% white on
 * 12% glass) at WCAG AA. Use as the lightest stop of any vivid surface.
 */
export function vividBase(color: string): string {
  let shade = color;
  for (let step = 0; step < 12; step += 1) {
    if (contrast('#FFFFFF', mix('#FFFFFF', 0.12, shade)) >= 5) return shade;
    shade = tint(color, -0.05 * (step + 1));
  }
  return shade;
}

/**
 * Text colour in the `color` hue that stays AA-readable on `background`:
 * darkened on light backgrounds, lightened on dark ones.
 */
export function readableHue(color: string, background: string): string {
  const direction = luminance(background) > 0.18 ? -1 : 1;
  let shade = color;
  for (let step = 0; step < 14; step += 1) {
    if (contrast(shade, background) >= 4.6) return shade;
    shade = tint(color, direction * 0.06 * (step + 1));
  }
  return shade;
}
