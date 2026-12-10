import { useMemo } from 'react';
import { useColorScheme as useDeviceColorScheme } from 'react-native';
import {
  Colors,
  ThemeColors,
  AccentColor,
  AccentPalettes,
} from '@/constants/colors';
import {
  RadiusPreset,
  RadiusPresets,
  RadiusPresetConfig,
  BorderRadius,
  ControlSizeKey,
} from '@/constants/theme';
import { useAppStore, isGlassStyle, ThemeMode, ThemeStyle, FontScale } from './useAppStore';
import { LIQUID_CARD_RADIUS } from '@/constants/liquid';

export interface ThemeState {
  theme: ThemeColors;
  mode: ThemeMode;
  isDark: boolean;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;

  // Dynamic Theme Accents & Styling
  accentColor: AccentColor;
  setAccentColor: (accent: AccentColor) => void;
  radiusPreset: RadiusPreset;
  setRadiusPreset: (preset: RadiusPreset) => void;
  radiusTokens: RadiusPresetConfig;
  borderRadius: typeof BorderRadius;

  // Surfaces & Feedback
  themeStyle: ThemeStyle;
  setThemeStyle: (style: ThemeStyle) => void;
  toggleThemeStyle: () => void;
  isGlassTheme: boolean;
  isLiquid: boolean;

  // Global Dynamic Mesh Wallpaper & Background
  meshVariant: import('./useAppStore').MeshVariant;
  setMeshVariant: (variant: import('./useAppStore').MeshVariant) => void;

  // Custom Surface Radius Override
  customCardRadius: number | undefined;
  setCustomCardRadius: (radius: number | undefined) => void;

  // Global Header Styling
  headerVariant: import('@/components/common/AppHeader/types').AppHeaderVariant;
  setHeaderVariant: (variant: import('@/components/common/AppHeader/types').AppHeaderVariant) => void;
  headerBackStyle: import('@/components/common/AppHeader/types').AppHeaderBackStyle;
  setHeaderBackStyle: (style: import('@/components/common/AppHeader/types').AppHeaderBackStyle) => void;
  headerActionStyle: import('@/components/common/AppHeader/types').AppHeaderActionStyle;
  setHeaderActionStyle: (style: import('@/components/common/AppHeader/types').AppHeaderActionStyle) => void;
  headerTitleAlign: import('@/components/common/AppHeader/types').HeaderTitleAlign;
  setHeaderTitleAlign: (align: import('@/components/common/AppHeader/types').HeaderTitleAlign) => void;
  headerSize: import('@/components/common/AppHeader/types').AppHeaderSize;
  setHeaderSize: (size: import('@/components/common/AppHeader/types').AppHeaderSize) => void;
  headerTitleColor: string | undefined;
  setHeaderTitleColor: (color: string | undefined) => void;
  headerSubtitleColor: string | undefined;
  setHeaderSubtitleColor: (color: string | undefined) => void;
  headerTintColor: string | undefined;
  setHeaderTintColor: (color: string | undefined) => void;
  headerBgColor: string | undefined;
  setHeaderBgColor: (color: string | undefined) => void;
  headerBorderRadius: number | undefined;
  setHeaderBorderRadius: (radius: number | undefined) => void;

  globalContrast: import('@/components/common/surfaceUtils').ControlContrast;
  setGlobalContrast: (contrast: import('@/components/common/surfaceUtils').ControlContrast) => void;
  globalShadow: import('@/components/common/surfaceUtils').ControlShadow;
  setGlobalShadow: (shadow: import('@/components/common/surfaceUtils').ControlShadow) => void;
  globalControlVariant: import('@/components/common/surfaceUtils').ControlVariant;
  setGlobalControlVariant: (variant: import('@/components/common/surfaceUtils').ControlVariant) => void;
  globalControlSize: ControlSizeKey;
  setGlobalControlSize: (size: ControlSizeKey) => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  reduceMotion: boolean;
  setReduceMotion: (enabled: boolean) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (enabled: boolean) => void;
  resetThemeSettings: () => void;
}

/**
 * Hook quản lý và ghi nhớ chế độ Sáng / Tối, màu chủ đạo (Accent Color),
 * cấp độ bo góc (Border Radius Presets), phong cách bề mặt, tỷ lệ chữ và kích thước điều khiển.
 */
export function useThemeMode(): ThemeState {
  const deviceScheme = useDeviceColorScheme();
  const {
    themeMode,
    setThemeMode,
    toggleTheme,
    accentColor,
    setAccentColor,
    radiusPreset,
    setRadiusPreset,
    themeStyle,
    setThemeStyle,
    toggleThemeStyle,
    meshVariant,
    setMeshVariant,
    customCardRadius,
    setCustomCardRadius,
    headerVariant,
    setHeaderVariant,
    headerBackStyle,
    setHeaderBackStyle,
    headerActionStyle,
    setHeaderActionStyle,
    headerTitleAlign,
    setHeaderTitleAlign,
    headerSize,
    setHeaderSize,
    headerTitleColor,
    setHeaderTitleColor,
    headerSubtitleColor,
    setHeaderSubtitleColor,
    headerTintColor,
    setHeaderTintColor,
    headerBgColor,
    setHeaderBgColor,
    headerBorderRadius,
    setHeaderBorderRadius,
    globalContrast,
    setGlobalContrast,
    globalShadow,
    setGlobalShadow,
    globalControlVariant,
    setGlobalControlVariant,
    globalControlSize,
    setGlobalControlSize,
    fontScale,
    setFontScale,
    reduceMotion,
    setReduceMotion,
    hapticsEnabled,
    setHapticsEnabled,
    resetThemeSettings,
  } = useAppStore();

  const isDark = themeMode === 'system' ? deviceScheme === 'dark' : themeMode === 'dark';

  const theme = useMemo<ThemeColors>(() => {
    const baseColors = isDark ? Colors.dark : Colors.light;
    const activeAccent = AccentPalettes[accentColor] || AccentPalettes.blue;
    const accentMode = isDark ? activeAccent.dark : activeAccent.light;

    const colors: ThemeColors = {
      ...baseColors,
      primary: accentMode.primary,
      primaryLight: accentMode.primaryLight,
      primaryDark: accentMode.primaryDark,
    };

    if (isGlassStyle(themeStyle)) {
      return {
        ...colors,
        background: 'transparent',
        card: isDark ? 'rgba(24, 27, 38, 0.72)' : 'rgba(255, 255, 255, 0.72)',
        surface: isDark ? 'rgba(30, 35, 48, 0.65)' : 'rgba(255, 255, 255, 0.65)',
        surfaceSubtle: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.45)',
        border: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.82)',
        borderLight: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(255, 255, 255, 0.90)',
        borderStrong: isDark ? 'rgba(255, 255, 255, 0.28)' : 'rgba(226, 232, 240, 0.90)',
      };
    }

    return colors;
  }, [isDark, accentColor, themeStyle]);

  const isLiquid = themeStyle === 'liquid';
  const radiusTokens = useMemo(() => {
    const preset = RadiusPresets[radiusPreset] || RadiusPresets.standard;
    // Liquid rounds cards further unless the user chose one of the tighter presets.
    const roomy = preset.id === 'standard' || preset.id === 'smooth';
    return isLiquid && roomy ? { ...preset, card: LIQUID_CARD_RADIUS } : preset;
  }, [radiusPreset, isLiquid]);

  return {
    theme,
    mode: themeMode,
    isDark,
    setThemeMode,
    toggleTheme,
    accentColor,
    setAccentColor,
    radiusPreset,
    setRadiusPreset,
    radiusTokens,
    borderRadius: BorderRadius,
    themeStyle,
    setThemeStyle,
    toggleThemeStyle,
    isGlassTheme: isGlassStyle(themeStyle),
    isLiquid,
    meshVariant,
    setMeshVariant,
    customCardRadius,
    setCustomCardRadius,
    headerVariant,
    setHeaderVariant,
    headerBackStyle,
    setHeaderBackStyle,
    headerActionStyle,
    setHeaderActionStyle,
    headerTitleAlign,
    setHeaderTitleAlign,
    headerSize,
    setHeaderSize,
    headerTitleColor,
    setHeaderTitleColor,
    headerSubtitleColor,
    setHeaderSubtitleColor,
    headerTintColor,
    setHeaderTintColor,
    headerBgColor,
    setHeaderBgColor,
    headerBorderRadius,
    setHeaderBorderRadius,
    globalContrast,
    setGlobalContrast,
    globalShadow,
    setGlobalShadow,
    globalControlVariant,
    setGlobalControlVariant,
    globalControlSize,
    setGlobalControlSize,
    fontScale,
    setFontScale,
    reduceMotion,
    setReduceMotion,
    hapticsEnabled,
    setHapticsEnabled,
    resetThemeSettings,
  };
}