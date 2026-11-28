/** Small colour helpers for EveSense product surfaces (hex in, hex/rgba out). */

const clamp = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

function parse(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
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
