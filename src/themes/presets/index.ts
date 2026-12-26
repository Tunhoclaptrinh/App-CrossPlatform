import { defaultThemePreset } from './default';
import { eveSenseThemePreset } from './evesense';

export { defaultThemePreset, eveSenseThemePreset };
export const themePresets = Object.freeze({
  default: defaultThemePreset,
  evesense: eveSenseThemePreset,
});
