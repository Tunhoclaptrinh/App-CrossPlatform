import type { ThemePreferences } from '../types';
import { defaultThemePreset } from './default';

/** EveSense appearance only: no tasks, accounts, endpoints or business state. */
export const eveSenseThemePreset: Readonly<ThemePreferences> = Object.freeze({
  ...defaultThemePreset,
  themeMode: 'dark', themeStyle: 'liquid', meshVariant: 'minimal', radiusPreset: 'smooth',
});
