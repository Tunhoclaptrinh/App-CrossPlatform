import { create } from 'zustand';
import type { StateCreator } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { changeLanguage } from '@/i18n';
import type { User } from '@/types';
import type { QuickTask, SaveQuickTaskInput } from '@/types/evesense';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { generateId } from '@/utils/id';
import {
  QuickTaskError,
  moveQuickTask as reorderQuickTask,
  parseStoredQuickTasks,
  quickTaskSchema,
} from '@/utils/evesense';
import type { AccentColor } from '@/constants/colors';
import type { RadiusPreset, ControlSizeKey } from '@/constants/theme';
import type {
  ControlContrast,
  ControlShadow,
  ControlVariant,
} from '@/components/common/surfaceUtils';
import type { MeshVariant } from '@/components/common/AppleMeshBackground/types';
import type {
  AppHeaderVariant,
  AppHeaderBackStyle,
  AppHeaderActionStyle,
  HeaderTitleAlign,
  AppHeaderSize,
} from '@/components/common/AppHeader/types';

export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeStyle = 'default' | 'apple-glass';
export type HeaderVariant = AppHeaderVariant;
export type Language = 'vi' | 'en';
export type FontScale = 'small' | 'standard' | 'large';
export type { MeshVariant };
import type { SecurityConfig, CryptoPacket } from '@/screens/Auth/types';

export const DEFAULT_SECURITY_CONFIG: SecurityConfig = {
  cipherAlgorithm: 'AES-256-GCM',
  keyDerivation: 'PBKDF2-100k',
  secretPepper: 'React_Native_Enterprise_Sec_Pepper_#2026',
  requireBiometrics: false,
  enableZeroKnowledgeHash: true,
  simulatedLatencyMs: 600,
  autoEnrollBiometrics: true,
};

export interface AppStoreState {
  storeHydrationStatus: 'loading' | 'ready' | 'error';
  quickTasks: QuickTask[];
  saveQuickTask: (input: SaveQuickTaskInput) => Promise<string>;
  setQuickTaskPinned: (id: string, pinned: boolean) => Promise<void>;
  moveQuickTask: (id: string, direction: -1 | 1) => Promise<void>;
  removeQuickTask: (id: string) => Promise<void>;

  // Theme & Appearance
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  themeStyle: ThemeStyle;
  setThemeStyle: (style: ThemeStyle) => void;
  toggleThemeStyle: () => void;
  headerVariant: HeaderVariant;
  setHeaderVariant: (variant: HeaderVariant) => void;
  toggleHeaderVariant: () => void;

  // Global Dynamic Mesh Wallpaper & Background
  meshVariant: MeshVariant;
  setMeshVariant: (variant: MeshVariant) => void;

  // Surface & Contrast Engine Controls
  globalContrast: ControlContrast;
  setGlobalContrast: (contrast: ControlContrast) => void;
  globalShadow: ControlShadow;
  setGlobalShadow: (shadow: ControlShadow) => void;
  globalControlVariant: ControlVariant;
  setGlobalControlVariant: (variant: ControlVariant) => void;

  // Global Surface Radius Override
  customCardRadius: number | undefined;
  setCustomCardRadius: (radius: number | undefined) => void;

  // Global Header Styling
  headerBackStyle: AppHeaderBackStyle;
  setHeaderBackStyle: (style: AppHeaderBackStyle) => void;
  headerActionStyle: AppHeaderActionStyle;
  setHeaderActionStyle: (style: AppHeaderActionStyle) => void;
  headerTitleAlign: HeaderTitleAlign;
  setHeaderTitleAlign: (align: HeaderTitleAlign) => void;
  headerSize: AppHeaderSize;
  setHeaderSize: (size: AppHeaderSize) => void;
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

  // Dynamic UI Customizations
  accentColor: AccentColor;
  setAccentColor: (accent: AccentColor) => void;
  radiusPreset: RadiusPreset;
  setRadiusPreset: (preset: RadiusPreset) => void;
  globalControlSize: ControlSizeKey;
  setGlobalControlSize: (size: ControlSizeKey) => void;
  fontScale: FontScale;
  setFontScale: (scale: FontScale) => void;
  reduceMotion: boolean;
  setReduceMotion: (enabled: boolean) => void;
  hapticsEnabled: boolean;
  setHapticsEnabled: (enabled: boolean) => void;
  resetThemeSettings: () => void;

  // Localization & Language
  language: Language;
  setLanguage: (lang: Language) => void;

  // Authentication & User Session
  user: User | null;
  setUser: (user: User | null) => void;
  logout: () => void;

  // Global Metrics / Counter
  counter: number;
  increment: () => void;
  decrement: () => void;
  reset: () => void;

  // Enterprise Cryptography & Security Settings
  securityConfig: SecurityConfig;
  setSecurityConfig: (config: SecurityConfig) => void;
  resetSecurityConfig: () => void;
  latestCryptoPacket: CryptoPacket | null;
  setLatestCryptoPacket: (pkt: CryptoPacket | null) => void;
}

const initializeAppStore: StateCreator<
  AppStoreState,
  [],
  [['zustand/persist', Partial<AppStoreState>]]
> = (setStore, getStore, api) => {
  // Serialize task mutations so failed writes cannot roll back a newer edit.
  let taskWrites: Promise<unknown> = Promise.resolve();
  const mutateTasks = <T,>(
    mutation: (tasks: QuickTask[]) => { tasks: QuickTask[]; result: T },
  ): Promise<T> => {
    const operation = taskWrites.then(async () => {
      if (getStore().storeHydrationStatus !== 'ready') {
        throw new QuickTaskError('storageUnavailable');
      }
      const previous = getStore().quickTasks;
      const next = mutation(previous);
      try {
        // Zustand persist returns the storage promise from setState.
        await api.setState({ quickTasks: next.tasks });
      } catch {
        try {
          await api.setState({ quickTasks: previous });
        } catch {
          // In-memory rollback already happened; report the original write failure.
        }
        throw new QuickTaskError('storageUnavailable');
      }
      return next.result;
    });
    taskWrites = operation.catch(() => undefined);
    return operation;
  };

  return persist<AppStoreState, [], [], Partial<AppStoreState>>(
    (set, get) => ({
      storeHydrationStatus: 'loading',
      quickTasks: [],
      saveQuickTask: input => mutateTasks(tasks => {
        const template = getEveSenseTemplate(input.templateId);
        const existing = input.taskId ? tasks.find(task => task.id === input.taskId) : undefined;
        if (!template || (input.taskId && (!existing || existing.templateId !== template.id))) {
          throw new QuickTaskError('notFound');
        }
        const now = new Date().toISOString();
        const parsed = quickTaskSchema.safeParse({
          ...input.settings,
          id: existing?.id ?? generateId('task'),
          templateId: template.id,
          templateVersion: existing?.templateVersion ?? template.version,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
        if (!parsed.success) throw new QuickTaskError('invalidSettings');
        return {
          tasks: existing
            ? tasks.map(task => task.id === existing.id ? parsed.data : task)
            : [...tasks, parsed.data],
          result: parsed.data.id,
        };
      }),
      setQuickTaskPinned: (id, pinned) => mutateTasks(tasks => {
        if (!tasks.some(task => task.id === id)) throw new QuickTaskError('notFound');
        return {
          tasks: tasks.map(task => task.id === id
            ? { ...task, pinned, updatedAt: new Date().toISOString() }
            : task),
          result: undefined,
        };
      }),
      moveQuickTask: (id, direction) => mutateTasks(tasks => ({
        tasks: reorderQuickTask(tasks, id, direction),
        result: undefined,
      })),
      removeQuickTask: id => mutateTasks(tasks => {
        if (!tasks.some(task => task.id === id)) throw new QuickTaskError('notFound');
        return { tasks: tasks.filter(task => task.id !== id), result: undefined };
      }),
      themeMode: 'light',
      setThemeMode: (mode: ThemeMode) => set({ themeMode: mode }),
      toggleTheme: () => {
        const current = get().themeMode;
        const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
        set({ themeMode: next });
      },

      themeStyle: 'apple-glass',
      setThemeStyle: (style: ThemeStyle) => set({ themeStyle: style }),
      toggleThemeStyle: () => {
        const current = get().themeStyle;
        set({ themeStyle: current === 'apple-glass' ? 'default' : 'apple-glass' });
      },

      meshVariant: 'minimal',
      setMeshVariant: (variant: MeshVariant) => set({ meshVariant: variant }),

      headerVariant: 'floating-pill',
      setHeaderVariant: (variant: HeaderVariant) => set({ headerVariant: variant }),
      toggleHeaderVariant: () => {
        const current = get().headerVariant;
        set({ headerVariant: current === 'standard' ? 'frosted-capsule' : 'standard' });
      },

      customCardRadius: undefined,
      setCustomCardRadius: (radius: number | undefined) => set({ customCardRadius: radius }),

      headerBackStyle: 'glass-capsule',
      setHeaderBackStyle: (style: AppHeaderBackStyle) => set({ headerBackStyle: style }),
      headerActionStyle: 'capsule',
      setHeaderActionStyle: (style: AppHeaderActionStyle) => set({ headerActionStyle: style }),
      headerTitleAlign: 'center',
      setHeaderTitleAlign: (align: HeaderTitleAlign) => set({ headerTitleAlign: align }),
      headerSize: 'md',
      setHeaderSize: (size: AppHeaderSize) => set({ headerSize: size }),
      headerTitleColor: undefined,
      setHeaderTitleColor: (color: string | undefined) => set({ headerTitleColor: color }),
      headerSubtitleColor: undefined,
      setHeaderSubtitleColor: (color: string | undefined) => set({ headerSubtitleColor: color }),
      headerTintColor: undefined,
      setHeaderTintColor: (color: string | undefined) => set({ headerTintColor: color }),
      headerBgColor: undefined,
      setHeaderBgColor: (color: string | undefined) => set({ headerBgColor: color }),
      headerBorderRadius: undefined,
      setHeaderBorderRadius: (radius: number | undefined) => set({ headerBorderRadius: radius }),

      globalContrast: 'normal',
      setGlobalContrast: (contrast: ControlContrast) => set({ globalContrast: contrast }),

      globalShadow: 'none',
      setGlobalShadow: (shadow: ControlShadow) => set({ globalShadow: shadow }),

      globalControlVariant: 'standard',
      setGlobalControlVariant: (variant: ControlVariant) => set({ globalControlVariant: variant }),

      accentColor: 'blue',
      setAccentColor: (accent: AccentColor) => set({ accentColor: accent }),

      radiusPreset: 'standard',
      setRadiusPreset: (preset: RadiusPreset) => set({ radiusPreset: preset }),

      globalControlSize: 'md',
      setGlobalControlSize: (size: ControlSizeKey) => set({ globalControlSize: size }),

      fontScale: 'standard',
      setFontScale: (scale: FontScale) => set({ fontScale: scale }),

      reduceMotion: false,
      setReduceMotion: (enabled: boolean) => set({ reduceMotion: enabled }),

      hapticsEnabled: true,
      setHapticsEnabled: (enabled: boolean) => set({ hapticsEnabled: enabled }),

      resetThemeSettings: () =>
        set({
          accentColor: 'blue',
          radiusPreset: 'standard',
          themeStyle: 'apple-glass',
          themeMode: 'light',
          meshVariant: 'minimal',
          customCardRadius: undefined,
          headerVariant: 'floating-pill',
          headerBackStyle: 'glass-capsule',
          headerActionStyle: 'capsule',
          headerTitleAlign: 'center',
          headerSize: 'md',
          headerTitleColor: undefined,
          headerSubtitleColor: undefined,
          headerTintColor: undefined,
          headerBgColor: undefined,
          headerBorderRadius: undefined,
          globalContrast: 'normal',
          globalShadow: 'none',
          globalControlVariant: 'standard',
          globalControlSize: 'md',
          fontScale: 'standard',
          reduceMotion: false,
          hapticsEnabled: true,
        }),

      language: 'vi',
      setLanguage: (lang: Language) => {
        changeLanguage(lang);
        set({ language: lang });
      },

      user: null,
      setUser: (user: User | null) => set({ user }),
      logout: () => set({ user: null }),

      counter: 0,
      increment: () => set((state) => ({ counter: state.counter + 1 })),
      decrement: () => set((state) => ({ counter: Math.max(0, state.counter - 1) })),
      reset: () => set({ counter: 0 }),

      securityConfig: DEFAULT_SECURITY_CONFIG,
      setSecurityConfig: (config: SecurityConfig) => set({ securityConfig: config }),
      resetSecurityConfig: () => set({ securityConfig: DEFAULT_SECURITY_CONFIG }),
      latestCryptoPacket: null,
      setLatestCryptoPacket: (pkt: CryptoPacket | null) => set({ latestCryptoPacket: pkt }),
    }),
    {
      name: '@app/unified_store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        if (version > 1) throw new QuickTaskError('storageUnavailable');
        return persistedState as Partial<AppStoreState>;
      },
      merge: (persistedState, currentState) => {
        if (persistedState === undefined) return currentState;
        if (!persistedState || typeof persistedState !== 'object' || Array.isArray(persistedState)) {
          throw new QuickTaskError('storageUnavailable');
        }
        const stored = persistedState as Partial<AppStoreState>;
        return {
          ...currentState,
          ...stored,
          quickTasks: parseStoredQuickTasks(stored.quickTasks),
          storeHydrationStatus: currentState.storeHydrationStatus,
        };
      },
      partialize: (state) => ({
        quickTasks: state.quickTasks,
        themeMode: state.themeMode,
        themeStyle: state.themeStyle,
        meshVariant: state.meshVariant,
        customCardRadius: state.customCardRadius,
        headerVariant: state.headerVariant,
        headerBackStyle: state.headerBackStyle,
        headerActionStyle: state.headerActionStyle,
        headerTitleAlign: state.headerTitleAlign,
        headerSize: state.headerSize,
        headerTitleColor: state.headerTitleColor,
        headerSubtitleColor: state.headerSubtitleColor,
        headerTintColor: state.headerTintColor,
        headerBgColor: state.headerBgColor,
        headerBorderRadius: state.headerBorderRadius,
        accentColor: state.accentColor,
        radiusPreset: state.radiusPreset,
        globalControlSize: state.globalControlSize,
        fontScale: state.fontScale,
        reduceMotion: state.reduceMotion,
        hapticsEnabled: state.hapticsEnabled,
        language: state.language,
        user: state.user,
        counter: state.counter,
        securityConfig: state.securityConfig,
      }),
      onRehydrateStorage: () => {
        if (getStore()) setStore({ storeHydrationStatus: 'loading' });
        return (state, error) => {
          // Ephemeral hydration status must not overwrite storage after a read error.
          setStore({ storeHydrationStatus: error ? 'error' : 'ready' });
          if (state?.language) changeLanguage(state.language);
        };
      },
    }
  )(setStore, getStore, api);
};

export const useAppStore = create<AppStoreState>()(initializeAppStore);
