import { create } from 'zustand';
import type { StateCreator } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { changeLanguage } from '@/i18n';
import type { User } from '@/types';
import type { SecurityConfig, CryptoPacket } from '@/screens/Auth/types';
import { themePresets } from '@/themes/presets';
import type { ThemePreferences, ThemePresetId } from '@/themes/types';
export type { ThemeMode, ThemeStyle, FontScale } from '@/themes/types';
export type { MeshVariant } from '@/components/common/AppleMeshBackground/types';
export type { AppHeaderVariant as HeaderVariant } from '@/components/common/AppHeader/types';

export type Language = 'vi' | 'en';
export const isGlassStyle = (style: ThemePreferences['themeStyle']) => style !== 'default';
export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  cipherAlgorithm: 'AES-256-GCM',
  keyDerivation: 'PBKDF2-100k',
  secretPepper: 'React_Native_Enterprise_Sec_Pepper_#2026',
  requireBiometrics: false,
  enableZeroKnowledgeHash: true,
  simulatedLatencyMs: 600,
  autoEnrollBiometrics: true,
};

export interface AppStoreState extends ThemePreferences {
  setThemeMode: (value: ThemePreferences['themeMode']) => void;
  setThemeStyle: (value: ThemePreferences['themeStyle']) => void;
  setHeaderFloating: (value: ThemePreferences['headerFloating']) => void;
  setMeshVariant: (value: ThemePreferences['meshVariant']) => void;
  setHeaderVariant: (value: ThemePreferences['headerVariant']) => void;
  setCustomCardRadius: (value: ThemePreferences['customCardRadius']) => void;
  setHeaderBackStyle: (value: ThemePreferences['headerBackStyle']) => void;
  setHeaderActionStyle: (value: ThemePreferences['headerActionStyle']) => void;
  setHeaderTitleAlign: (value: ThemePreferences['headerTitleAlign']) => void;
  setHeaderSize: (value: ThemePreferences['headerSize']) => void;
  setHeaderTitleColor: (value: ThemePreferences['headerTitleColor']) => void;
  setHeaderSubtitleColor: (value: ThemePreferences['headerSubtitleColor']) => void;
  setHeaderTintColor: (value: ThemePreferences['headerTintColor']) => void;
  setHeaderBgColor: (value: ThemePreferences['headerBgColor']) => void;
  setHeaderBorderRadius: (value: ThemePreferences['headerBorderRadius']) => void;
  setGlobalContrast: (value: ThemePreferences['globalContrast']) => void;
  setGlobalShadow: (value: ThemePreferences['globalShadow']) => void;
  setGlobalControlVariant: (value: ThemePreferences['globalControlVariant']) => void;
  setAccentColor: (value: ThemePreferences['accentColor']) => void;
  setRadiusPreset: (value: ThemePreferences['radiusPreset']) => void;
  setGlobalControlSize: (value: ThemePreferences['globalControlSize']) => void;
  setFontScale: (value: ThemePreferences['fontScale']) => void;
  setReduceMotion: (value: ThemePreferences['reduceMotion']) => void;
  setHapticsEnabled: (value: ThemePreferences['hapticsEnabled']) => void;
  themePreset: ThemePresetId;
  applyThemePreset: (preset: ThemePresetId) => void;
  toggleTheme: () => void;
  toggleThemeStyle: () => void;
  toggleHeaderVariant: () => void;
  resetThemeSettings: () => void;
  storeHydrationStatus: 'loading' | 'ready' | 'error';
  language: Language;
  setLanguage: (language: Language) => void;
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;
  counter: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;
  securityConfig: SecurityConfig;
  setSecurityConfig: (config: SecurityConfig) => void;
  resetSecurityConfig: () => void;
  latestCryptoPacket: CryptoPacket | null;
  setLatestCryptoPacket: (packet: CryptoPacket | null) => void;
}

function pickThemePreferences(state: ThemePreferences): ThemePreferences {
  return {
    themeMode: state.themeMode,
    themeStyle: state.themeStyle,
    headerFloating: state.headerFloating,
    meshVariant: state.meshVariant,
    headerVariant: state.headerVariant,
    customCardRadius: state.customCardRadius,
    headerBackStyle: state.headerBackStyle,
    headerActionStyle: state.headerActionStyle,
    headerTitleAlign: state.headerTitleAlign,
    headerSize: state.headerSize,
    headerTitleColor: state.headerTitleColor,
    headerSubtitleColor: state.headerSubtitleColor,
    headerTintColor: state.headerTintColor,
    headerBgColor: state.headerBgColor,
    headerBorderRadius: state.headerBorderRadius,
    globalContrast: state.globalContrast,
    globalShadow: state.globalShadow,
    globalControlVariant: state.globalControlVariant,
    accentColor: state.accentColor,
    radiusPreset: state.radiusPreset,
    globalControlSize: state.globalControlSize,
    fontScale: state.fontScale,
    reduceMotion: state.reduceMotion,
    hapticsEnabled: state.hapticsEnabled,
  };
}

const initialize: StateCreator<AppStoreState, [], [['zustand/persist', Partial<AppStoreState>]]> =
  (setStore, getStore, api) => persist<AppStoreState, [], [], Partial<AppStoreState>>(
    (set, get) => ({
      ...themePresets.default,
      setThemeMode: (themeMode: ThemePreferences['themeMode']) => set({ themeMode }),
      setThemeStyle: (themeStyle: ThemePreferences['themeStyle']) => set({ themeStyle }),
      setHeaderFloating: (headerFloating: ThemePreferences['headerFloating']) => set({ headerFloating }),
      setMeshVariant: (meshVariant: ThemePreferences['meshVariant']) => set({ meshVariant }),
      setHeaderVariant: (headerVariant: ThemePreferences['headerVariant']) => set({ headerVariant }),
      setCustomCardRadius: (customCardRadius: ThemePreferences['customCardRadius']) => set({ customCardRadius }),
      setHeaderBackStyle: (headerBackStyle: ThemePreferences['headerBackStyle']) => set({ headerBackStyle }),
      setHeaderActionStyle: (headerActionStyle: ThemePreferences['headerActionStyle']) => set({ headerActionStyle }),
      setHeaderTitleAlign: (headerTitleAlign: ThemePreferences['headerTitleAlign']) => set({ headerTitleAlign }),
      setHeaderSize: (headerSize: ThemePreferences['headerSize']) => set({ headerSize }),
      setHeaderTitleColor: (headerTitleColor: ThemePreferences['headerTitleColor']) => set({ headerTitleColor }),
      setHeaderSubtitleColor: (headerSubtitleColor: ThemePreferences['headerSubtitleColor']) => set({ headerSubtitleColor }),
      setHeaderTintColor: (headerTintColor: ThemePreferences['headerTintColor']) => set({ headerTintColor }),
      setHeaderBgColor: (headerBgColor: ThemePreferences['headerBgColor']) => set({ headerBgColor }),
      setHeaderBorderRadius: (headerBorderRadius: ThemePreferences['headerBorderRadius']) => set({ headerBorderRadius }),
      setGlobalContrast: (globalContrast: ThemePreferences['globalContrast']) => set({ globalContrast }),
      setGlobalShadow: (globalShadow: ThemePreferences['globalShadow']) => set({ globalShadow }),
      setGlobalControlVariant: (globalControlVariant: ThemePreferences['globalControlVariant']) => set({ globalControlVariant }),
      setAccentColor: (accentColor: ThemePreferences['accentColor']) => set({ accentColor }),
      setRadiusPreset: (radiusPreset: ThemePreferences['radiusPreset']) => set({ radiusPreset }),
      setGlobalControlSize: (globalControlSize: ThemePreferences['globalControlSize']) => set({ globalControlSize }),
      setFontScale: (fontScale: ThemePreferences['fontScale']) => set({ fontScale }),
      setReduceMotion: (reduceMotion: ThemePreferences['reduceMotion']) => set({ reduceMotion }),
      setHapticsEnabled: (hapticsEnabled: ThemePreferences['hapticsEnabled']) => set({ hapticsEnabled }),
      themePreset: 'default',
      applyThemePreset: preset => set({ ...themePresets[preset], themePreset: preset }),
      toggleTheme: () => set({ themeMode: get().themeMode === 'dark' ? 'light' : 'dark' }),
      toggleThemeStyle: () => set({ themeStyle: get().themeStyle === 'default' ? themePresets[get().themePreset].themeStyle : 'default' }),
      toggleHeaderVariant: () => set({ headerVariant: get().headerVariant === 'standard' ? 'frosted-capsule' : 'standard' }),
      resetThemeSettings: () => set({ ...themePresets[get().themePreset] }),
      storeHydrationStatus: 'loading',
      language: 'vi',
      setLanguage: language => { changeLanguage(language); set({ language }); },
      user: null,
      setUser: user => set({ user }),
      logout: () => set({ user: null }),
      counter: 0,
      increment: () => set(state => ({ counter: state.counter + 1 })),
      decrement: () => set(state => ({ counter: Math.max(0, state.counter - 1) })),
      reset: () => set({ counter: 0 }),
      securityConfig: DEFAULT_SECURITY_CONFIG,
      setSecurityConfig: securityConfig => set({ securityConfig }),
      resetSecurityConfig: () => set({ securityConfig: DEFAULT_SECURITY_CONFIG }),
      latestCryptoPacket: null,
      setLatestCryptoPacket: latestCryptoPacket => set({ latestCryptoPacket }),
    }),
    {
      // Isolated from the product store, so a template clone never loads a user's EveSense state.
      name: '@universal-base/store-v1',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persisted, current) => {
        const saved = persisted && typeof persisted === 'object' && !Array.isArray(persisted)
          ? persisted as Partial<AppStoreState> : {};
        const themePreset = saved.themePreset === 'evesense' ? 'evesense' : 'default';
        const preferences = pickThemePreferences({ ...themePresets[themePreset], ...saved });
        return {
          ...current, ...preferences, themePreset,
          language: saved.language === 'en' ? 'en' : 'vi',
          counter: typeof saved.counter === 'number' && Number.isFinite(saved.counter) ? Math.max(0, saved.counter) : 0,
          // A saved profile cannot authenticate a runtime session.
          user: current.user,
          storeHydrationStatus: current.storeHydrationStatus,
        };
      },
      partialize: state => ({
        ...pickThemePreferences(state), themePreset: state.themePreset,
        language: state.language, counter: state.counter,
      }),
      onRehydrateStorage: () => {
        setStore({ storeHydrationStatus: 'loading' });
        return (state, error) => {
          // Use the original setter: a read error must not overwrite persisted preferences.
          setStore({ storeHydrationStatus: error ? 'error' : 'ready' });
          if (!error && state?.language) changeLanguage(state.language);
        };
      },
    },
  )(setStore, getStore, api);

export const useAppStore = create<AppStoreState>()(initialize);
