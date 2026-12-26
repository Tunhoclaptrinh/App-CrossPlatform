import type { AccentColor } from '@/constants/colors';
import type { RadiusPreset, ControlSizeKey } from '@/constants/theme';
import type { MeshVariant } from '@/components/common/AppleMeshBackground/types';
import type { AppHeaderVariant, AppHeaderBackStyle, AppHeaderActionStyle, HeaderTitleAlign, AppHeaderSize } from '@/components/common/AppHeader/types';
import type { ControlContrast, ControlShadow, ControlVariant } from '@/components/common/surfaceUtils';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeStyle = 'default' | 'apple-glass' | 'liquid';
export type ThemePresetId = 'default' | 'evesense';
export type FontScale = 'small' | 'standard' | 'large';

export interface ThemePreferences {
  themeMode: ThemeMode;
  themeStyle: ThemeStyle;
  headerFloating: boolean;
  meshVariant: MeshVariant;
  headerVariant: AppHeaderVariant;
  customCardRadius: number | undefined;
  headerBackStyle: AppHeaderBackStyle;
  headerActionStyle: AppHeaderActionStyle;
  headerTitleAlign: HeaderTitleAlign;
  headerSize: AppHeaderSize;
  headerTitleColor: string | undefined;
  headerSubtitleColor: string | undefined;
  headerTintColor: string | undefined;
  headerBgColor: string | undefined;
  headerBorderRadius: number | undefined;
  globalContrast: ControlContrast;
  globalShadow: ControlShadow;
  globalControlVariant: ControlVariant;
  accentColor: AccentColor;
  radiusPreset: RadiusPreset;
  globalControlSize: ControlSizeKey;
  fontScale: FontScale;
  reduceMotion: boolean;
  hapticsEnabled: boolean;
}
