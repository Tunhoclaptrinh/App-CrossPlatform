import { remoteStateSchema } from '@/storage/validation';
import type { RemoteState } from '@/api/types';
import { remoteBridge } from '@/services/study/remoteBridge';
import { generateId } from '@/utils/id';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { changeLanguage } from '@/i18n';
import type { User } from '@/types';
import type { StudentProfile, StudentEdit } from '@/types/study';
import { STUDENT } from '@/data/study';
import type {
  StudyBackup,
  StudyData,
  StudyEntityKind,
  StudyEntityMap,
  StudyTerm,
} from '@/types/study';
import {
  seedStudyData,
  saveEntity,
  deleteEntity,
  parseStudyData,
  parseStudyBackup,
  termSchema,
} from '@/utils/studyData';
import {
  studentEditSchema,
  gradeTotal,
  getGradeClassification,
} from '@/utils/study';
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
  // Study data shares the existing persisted store; drafts stay in screens.
  studyRemote: RemoteState;
  studentProfile: StudentProfile;
  studyData: StudyData;
  saveStudyEntity: <K extends StudyEntityKind>(
    kind: K,
    value: StudyEntityMap[K],
  ) => Promise<void>;
  deleteStudyEntity: (kind: StudyEntityKind, id: string) => Promise<void>;
  updateStudyTerm: (term: StudyTerm) => Promise<void>;
  restoreStudyBackup: (backup: StudyBackup) => Promise<void>;
  resetStudyData: (mode: 'empty' | 'sample') => Promise<void>;
  assignmentCompletion: Record<string, boolean>;
  studyHydrated: boolean;
  studyHydrationFailed: boolean;
  updateStudentProfile: (edit: StudentEdit) => Promise<void>;
  setAssignmentCompleted: (id: string, completed: boolean) => Promise<void>;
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

export const useAppStore = create<AppStoreState>()(
  persist(
    (set, get) => ({
      studyRemote: {
        enabled: false,
        online: true,
        loading: false,
        refreshing: false,
        syncing: false,
        error: null,
        notice: null,
        cache: {},
        outbox: [],
      },
      studentProfile: STUDENT,
      studyData: seedStudyData(),
      assignmentCompletion: {},
      studyHydrated: false,
      studyHydrationFailed: false,
      updateStudentProfile: edit =>
        commitStudyMutation(state => ({
          studentProfile: {
            ...state.studentProfile,
            ...studentEditSchema.parse(edit),
          },
        })),
      setAssignmentCompleted: (id, completed) =>
        commitStudyMutation(state => {
          if (!state.studyData.assignments.some(item => item.id === id))
            throw new Error('Unknown assignment');
          return {
            assignmentCompletion: {
              ...state.assignmentCompletion,
              [id]: completed,
            },
          };
        }),
      saveStudyEntity: (kind, value) =>
        commitStudyMutation(state => {
          if (
            kind === 'assignment' &&
            state.studyRemote.enabled &&
            !state.studyData.assignments.some(a => a.id === value.id) &&
            Date.parse((value as import('@/types/study').Assignment).dueAt) <=
              Date.now()
          )
            throw new Error('Hạn nộp phải ở tương lai.');
          const completion = { ...state.assignmentCompletion };
          if (kind === 'assignment') delete completion[value.id];
          return {
            studyData: saveEntity(state.studyData, kind, value),
            assignmentCompletion: completion,
          };
        }),
      deleteStudyEntity: (kind, id) =>
        commitStudyMutation(state => {
          const data = deleteEntity(state.studyData, kind, id);
          return {
            studyData: data,
            assignmentCompletion: Object.fromEntries(
              Object.entries(state.assignmentCompletion).filter(([key]) =>
                data.assignments.some(item => item.id === key),
              ),
            ),
          };
        }),
      updateStudyTerm: term =>
        commitStudyMutation(state => {
          const valid = termSchema.parse(term);
          return {
            studyData: parseStudyData({
              ...state.studyData,
              term: valid,
              courses: state.studyData.courses.map(course =>
                course.active ? { ...course, semester: valid.label } : course,
              ),
              isSample: false,
            }),
          };
        }),
      restoreStudyBackup: backup =>
        commitStudyMutation(() => {
          const valid = parseStudyBackup(JSON.stringify(backup));
          return {
            studentProfile: valid.studentProfile,
            studyData: valid.data,
            assignmentCompletion: {},
            studyHydrated: true,
            studyHydrationFailed: false,
          };
        }, true),
      resetStudyData: mode =>
        commitStudyMutation(state => ({
          studyData:
            mode === 'sample'
              ? seedStudyData()
              : {
                  ...state.studyData,
                  courses: [],
                  sessions: [],
                  assignments: [],
                  grades: [],
                  isSample: false,
                },
          assignmentCompletion: {},
        })),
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
        set({
          themeStyle: current === 'apple-glass' ? 'default' : 'apple-glass',
        });
      },

      meshVariant: 'aurora',
      setMeshVariant: (variant: MeshVariant) => set({ meshVariant: variant }),

      headerVariant: 'floating-pill',
      setHeaderVariant: (variant: HeaderVariant) =>
        set({ headerVariant: variant }),
      toggleHeaderVariant: () => {
        const current = get().headerVariant;
        set({
          headerVariant:
            current === 'standard' ? 'frosted-capsule' : 'standard',
        });
      },

      customCardRadius: undefined,
      setCustomCardRadius: (radius: number | undefined) =>
        set({ customCardRadius: radius }),

      headerBackStyle: 'glass-capsule',
      setHeaderBackStyle: (style: AppHeaderBackStyle) =>
        set({ headerBackStyle: style }),
      headerActionStyle: 'capsule',
      setHeaderActionStyle: (style: AppHeaderActionStyle) =>
        set({ headerActionStyle: style }),
      headerTitleAlign: 'center',
      setHeaderTitleAlign: (align: HeaderTitleAlign) =>
        set({ headerTitleAlign: align }),
      headerSize: 'md',
      setHeaderSize: (size: AppHeaderSize) => set({ headerSize: size }),
      headerTitleColor: undefined,
      setHeaderTitleColor: (color: string | undefined) =>
        set({ headerTitleColor: color }),
      headerSubtitleColor: undefined,
      setHeaderSubtitleColor: (color: string | undefined) =>
        set({ headerSubtitleColor: color }),
      headerTintColor: undefined,
      setHeaderTintColor: (color: string | undefined) =>
        set({ headerTintColor: color }),
      headerBgColor: undefined,
      setHeaderBgColor: (color: string | undefined) =>
        set({ headerBgColor: color }),
      headerBorderRadius: undefined,
      setHeaderBorderRadius: (radius: number | undefined) =>
        set({ headerBorderRadius: radius }),

      globalContrast: 'normal',
      setGlobalContrast: (contrast: ControlContrast) =>
        set({ globalContrast: contrast }),

      globalShadow: 'none',
      setGlobalShadow: (shadow: ControlShadow) => set({ globalShadow: shadow }),

      globalControlVariant: 'standard',
      setGlobalControlVariant: (variant: ControlVariant) =>
        set({ globalControlVariant: variant }),

      accentColor: 'blue',
      setAccentColor: (accent: AccentColor) => set({ accentColor: accent }),

      radiusPreset: 'standard',
      setRadiusPreset: (preset: RadiusPreset) => set({ radiusPreset: preset }),

      globalControlSize: 'md',
      setGlobalControlSize: (size: ControlSizeKey) =>
        set({ globalControlSize: size }),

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
          meshVariant: 'aurora',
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
      increment: () => set(state => ({ counter: state.counter + 1 })),
      decrement: () =>
        set(state => ({ counter: Math.max(0, state.counter - 1) })),
      reset: () => set({ counter: 0 }),

      securityConfig: DEFAULT_SECURITY_CONFIG,
      setSecurityConfig: (config: SecurityConfig) =>
        set({ securityConfig: config }),
      resetSecurityConfig: () =>
        set({ securityConfig: DEFAULT_SECURITY_CONFIG }),
      latestCryptoPacket: null,
      setLatestCryptoPacket: (pkt: CryptoPacket | null) =>
        set({ latestCryptoPacket: pkt }),
    }),
    {
      name: '@app/unified_store',
      storage: createJSONStorage(() => ({
        getItem: async name => {
          try {
            const value = await AsyncStorage.getItem(name);
            if (value !== null) JSON.parse(value);
            return value;
          } catch {
            // Let persist hydrate through its normal path without overwriting
            // unreadable data. The study UI offers a retry before any edits.
            return JSON.stringify({
              state: { studyHydrationFailed: true },
              version: 0,
            });
          }
        },
        setItem: (name, value) => AsyncStorage.setItem(name, value),
        removeItem: name => AsyncStorage.removeItem(name),
      })),
      merge: (persisted, current) => {
        const saved =
          persisted && typeof persisted === 'object'
            ? (persisted as Partial<AppStoreState>)
            : {};
        const profile = studentEditSchema.safeParse(saved.studentProfile);
        let data = current.studyData;
        let failed =
          saved.studyHydrationFailed === true ||
          (saved.studentProfile !== undefined && !profile.success);
        if (saved.studyData !== undefined) {
          try {
            data = parseStudyData(saved.studyData);
          } catch {
            failed = true;
          }
        }
        const remoteValid =
          saved.studyRemote === undefined ||
          remoteStateSchema.safeParse(saved.studyRemote).success;
        if (!remoteValid) failed = true;
        const completion = Object.fromEntries(
          Object.entries(saved.assignmentCompletion ?? {}).filter(
            ([id, value]) =>
              data.assignments.some(item => item.id === id) &&
              typeof value === 'boolean',
          ),
        );
        return {
          ...current,
          ...saved,
          studyData: data,
          studyRemote:
            remoteValid && saved.studyRemote
              ? {
                  ...current.studyRemote,
                  ...saved.studyRemote,
                  enabled: false,
                  loading: false,
                  refreshing: false,
                  syncing: false,
                }
              : current.studyRemote,
          studentProfile: profile.success
            ? { ...STUDENT, ...profile.data }
            : current.studentProfile,
          assignmentCompletion: completion,
          studyHydrated: true,
          studyHydrationFailed: failed,
        };
      },
      partialize: state => ({
        studyRemote: {
          ...state.studyRemote,
          enabled: false,
          loading: false,
          refreshing: false,
          syncing: false,
          error: null,
          notice: null,
        },
        studentProfile: state.studentProfile,
        studyData: state.studyData,
        assignmentCompletion: state.assignmentCompletion,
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
      onRehydrateStorage: () => state => {
        if (state?.language) {
          changeLanguage(state.language);
        }
      },
    },
  ),
);
// Serialize domain writes so a failed async save cannot roll back a later edit.
let studyWrites: Promise<void> = Promise.resolve();
function commitStudyMutation(
  change: (state: AppStoreState) => Partial<AppStoreState>,
  recovery = false,
): Promise<void> {
  const next = studyWrites.then(async () => {
    const state = useAppStore.getState();
    if (!recovery && (!state.studyHydrated || state.studyHydrationFailed))
      throw new Error('Storage is not ready');
    const before = {
      studentProfile: state.studentProfile,
      studyData: state.studyData,
      assignmentCompletion: state.assignmentCompletion,
      studyRemote: state.studyRemote,
      studyHydrated: state.studyHydrated,
      studyHydrationFailed: state.studyHydrationFailed,
    };
    const patch = change(state);
    try {
      const actions: import('@/api/types').OutboxAction[] = [];
      if (state.studyRemote.enabled && remoteBridge.mutate) {
        const action = (
          resource: import('@/api/types').Resource,
          entityId: string,
          method: 'POST' | 'PATCH' | 'DELETE',
          body?: Record<string, unknown>,
        ) =>
          actions.push({
            id: generateId('change'),
            resource,
            entityId,
            method,
            url: `/${resource}${
              method === 'POST' ? '' : '/' + encodeURIComponent(entityId)
            }`,
            body,
            createdAt: new Date().toISOString(),
          });
        if (patch.studentProfile) {
          const { studentId, ...profile } = patch.studentProfile;
          action('students', '1', 'PATCH', {
            ...profile,
            studentCode: studentId,
            updatedAt: new Date().toISOString(),
          });
        }
        if (patch.assignmentCompletion)
          for (const [id, completed] of Object.entries(
            patch.assignmentCompletion,
          )) {
            if (completed !== state.assignmentCompletion[id])
              action('assignments', id, 'PATCH', {
                status: completed ? 'done' : 'todo',
                updatedAt: new Date().toISOString(),
              });
          }
        if (patch.studyData) {
          const old = state.studyData;
          for (const a of patch.studyData.assignments) {
            const previous = old.assignments.find(item => item.id === a.id);
            if (JSON.stringify(previous) !== JSON.stringify(a)) {
              action('assignments', a.id, previous ? 'PATCH' : 'POST', {
                id: a.id,
                courseId: a.courseId,
                title: a.title,
                description: a.description,
                dueDate: a.dueAt,
                status: a.completed ? 'done' : 'todo',
                updatedAt: new Date().toISOString(),
              });
            }
          }
          for (const a of old.assignments)
            if (!patch.studyData.assignments.some(item => item.id === a.id))
              action('assignments', a.id, 'DELETE');
          for (const kind of ['courses', 'sessions', 'grades'] as const) {
            for (const row of patch.studyData[kind]) {
              const previous = old[kind].find(item => item.id === row.id);
              if (JSON.stringify(previous) === JSON.stringify(row)) continue;
              let body: Record<string, unknown> = { ...row };
              if (kind === 'sessions') {
                const item = row as import('@/types/study').ClassSession;
                body = {
                  ...item,
                  dayOfWeek: item.weekday + 2,
                  note: item.note ?? '',
                };
              }
              if (kind === 'grades') {
                const item = row as import('@/types/study').CourseGrade;
                body = {
                  ...item,
                  total: gradeTotal(item),
                  letter: getGradeClassification(gradeTotal(item)).letter,
                  semester: patch.studyData.courses.find(
                    c => c.id === item.courseId,
                  )?.semester,
                  attendance: item.components[0]?.score ?? null,
                  midterm: item.components[1]?.score ?? null,
                  final: item.components[2]?.score ?? null,
                };
              }
              action(kind, row.id, previous ? 'PATCH' : 'POST', body);
            }
            for (const row of old[kind])
              if (!patch.studyData[kind].some(item => item.id === row.id))
                action(kind, row.id, 'DELETE');
          }
        }
      }
      await useAppStore.setState({
        ...patch,
        ...(actions.length
          ? {
              studyRemote: {
                ...state.studyRemote,
                outbox: [...state.studyRemote.outbox, ...actions],
              },
            }
          : {}),
      });
      if (actions.length && remoteBridge.mutate)
        await remoteBridge.mutate(actions[0]);
    } catch (error) {
      await Promise.resolve(useAppStore.setState(before)).catch(
        () => undefined,
      );
      throw error;
    }
  });
  studyWrites = next.catch(() => undefined);
  return next;
}
