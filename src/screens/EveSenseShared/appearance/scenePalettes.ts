import type { AccentColor } from '@/constants/colors';
import type { HomeScene } from '@/types/appearance';

export interface ScenePalette {
  sky: string;
  glow: string;
  orb: string;
  far: string;
  mid: string;
  near: string;
  petal: string;
}

export type PaintedScene = Exclude<HomeScene, 'none'>;

export const SCENE_ACCENTS: Record<PaintedScene, AccentColor> = {
  peach: 'rose',
  jade: 'cyan',
  moon: 'violet',
};

export const SCENE_PALETTES: Record<PaintedScene, { light: ScenePalette; dark: ScenePalette }> = {
  peach: {
    light: { sky: '#FFC9D6', glow: '#FFF0E4', orb: '#FFF4C2', far: '#E9B7D6', mid: '#B8A4E3', near: '#8FD3C4', petal: '#FF8FAB' },
    dark: { sky: '#3B2142', glow: '#2A1B33', orb: '#FFE3C0', far: '#6B3A64', mid: '#4B3470', near: '#2F5C62', petal: '#FF9DB8' },
  },
  jade: {
    light: { sky: '#AEE6F2', glow: '#EFFFF6', orb: '#FFF8D0', far: '#A9E4D0', mid: '#6CCFB6', near: '#3FAF9C', petal: '#6FC996' },
    dark: { sky: '#0F2F3D', glow: '#10252A', orb: '#E9F6D8', far: '#1F5C57', mid: '#1B4B49', near: '#163B3A', petal: '#8EDBB0' },
  },
  moon: {
    light: { sky: '#C9C2FF', glow: '#F3EFFF', orb: '#FFF3C4', far: '#B6A8EE', mid: '#917FDB', near: '#6F5FC0', petal: '#D99BF5' },
    dark: { sky: '#251C55', glow: '#33245F', orb: '#FFEFB8', far: '#4D3F8C', mid: '#372D6B', near: '#251E4D', petal: '#E9A8FF' },
  },
};
