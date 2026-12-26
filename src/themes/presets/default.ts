import type { ThemePreferences } from '../types';

/** Defaults from archive/base/pre-evesense (089f2b7); current UI implementations remain. */
export const defaultThemePreset: Readonly<ThemePreferences> = Object.freeze({
  themeMode: 'light', themeStyle: 'apple-glass', headerFloating: true,
  meshVariant: 'aurora', headerVariant: 'floating-pill', customCardRadius: undefined,
  headerBackStyle: 'glass-capsule', headerActionStyle: 'capsule',
  headerTitleAlign: 'center', headerSize: 'md', headerTitleColor: undefined,
  headerSubtitleColor: undefined, headerTintColor: undefined, headerBgColor: undefined,
  headerBorderRadius: undefined, globalContrast: 'normal', globalShadow: 'none',
  globalControlVariant: 'standard', accentColor: 'blue', radiusPreset: 'standard',
  globalControlSize: 'md', fontScale: 'standard', reduceMotion: false, hapticsEnabled: true,
});
