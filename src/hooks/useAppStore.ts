import { create } from 'zustand';
import type { StateCreator } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { changeLanguage } from '@/i18n';
import type { User } from '@/types';
import type {
  AutomationConnection,
  QuickTask,
  SaveConnectionInput,
  SaveQuickTaskInput,
  VoiceSettings,
  GestureSettings,
  AssistantMessage,
  RoutingMode,
  EvidenceArchiveEntry,
} from '@/types/evesense';
import {
  DEFAULT_VOICE_SETTINGS,
  DEFAULT_GESTURE_SETTINGS,
  ROUTING_MODES,
} from '@/types/evesense';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { generateId } from '@/utils/id';
import {
  QuickTaskError,
  moveQuickTask as reorderQuickTask,
  parseStoredConnections,
  parseStoredQuickTasks,
  parseStoredEvidenceArchiveEntries,
  quickTaskSchema,
} from '@/utils/evesense';
import { testConnectionPing } from '@/services/evesense';
import { isGatewayRefusal, onGatewayRevoked } from '@/services/evesense/deviceRevocation';
import { includeUnusedGatewayRoots, isGatewayAccountDestination, setGatewayWorkflowAccessReader } from '@/services/evesense/gatewayWorkflowAccess';
import { accountForGateway, gatewayAccountBase, gatewayAccountSessions } from '@/services/evesense/gatewayAccount';
import { gatewayAdminBase } from '@/services/evesense/gatewayAdmin';
import type { GatewayAccount, GatewayAccountDevice } from '@/services/evesense/gatewayAccount';
import {
  exchangeAccountConnections, needsGatewayAccount, ownerForAccount, parseAccountConnectionChanges, partitionAccountConnections,
  queueAccountConnectionChange, sameConnectionOwner,
} from '@/services/evesense/accountConnections';
import type { AccountConnectionChange, AccountConnectionProfile } from '@/services/evesense/accountConnections';
import { parseConfigurationBackup, pickConfiguration } from '@/services/evesense/configurationBackup';
import { deleteConnectionSecrets } from '@/services/security/connectionSecrets';
import type { AccentColor } from '@/constants/colors';
import { DEFAULT_HOME_APPEARANCE, parseHomeAppearance, type HomeAppearance } from '@/types/appearance';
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
export type ThemeStyle = 'default' | 'apple-glass' | 'liquid';

/** Every style except the flat one paints translucent glass surfaces. */
export const isGlassStyle = (style: ThemeStyle) => style !== 'default';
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
  restoreConfiguration: (backup: string) => Promise<void>;
  routingMode: RoutingMode;
  setRoutingMode: (mode: RoutingMode) => Promise<void>;
  /** The GPT-4o mini intake router is on (its key lives in the vault, not here). */
  cloudRouterEnabled: boolean;
  setCloudRouterEnabled: (enabled: boolean) => void;
  storeHydrationStatus: 'loading' | 'ready' | 'error';
  quickTasks: QuickTask[];
  evidenceArchiveEntries: EvidenceArchiveEntry[];
  replaceEvidenceArchiveEntries: (entries: EvidenceArchiveEntry[]) => Promise<void>;
  saveQuickTask: (input: SaveQuickTaskInput) => Promise<string>;
  setQuickTaskPinned: (id: string, pinned: boolean) => Promise<void>;
  moveQuickTask: (id: string, direction: -1 | 1) => Promise<void>;
  removeQuickTask: (id: string) => Promise<void>;

  // Automation Connections (Make.com, n8n, Zapier, Custom, Device)
  connections: AutomationConnection[];
  parkedConnections: AutomationConnection[];
  hiddenGatewayWorkflows: string[];
  hideGatewayWorkflow: (dispatchUrls: string[]) => Promise<void>;
  accountConnectionChanges: AccountConnectionChange[];
  accountConnectionProfiles: AccountConnectionProfile[];
  syncAccountConnections: () => Promise<void>;
  saveConnection: (input: SaveConnectionInput) => Promise<string>;
  removeConnection: (id: string) => Promise<void>;
  testConnection: (id: string) => Promise<{ success: boolean; message: string }>;
  /** A paired Gateway device was refused (401/403): keep the connection, flag it. */
  markConnectionRevoked: (id: string) => Promise<void>;

  // Theme & Appearance
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleTheme: () => void;
  themeStyle: ThemeStyle;
  /** Marks storage written after Liquid became the default surface style. */
  surfaceRevision: number;
  /** Header pill floats over scrolling content, like the tab bar. */
  headerFloating: boolean;
  setHeaderFloating: (floating: boolean) => void;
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
  homeAppearance: HomeAppearance;
  setHomeAppearance: (patch: Partial<HomeAppearance>) => void;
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

  // First-run introduction (false shows it on Capture again)
  introSeen: boolean;
  setIntroSeen: (seen: boolean) => void;

  // Authentication & User Session
  user: User | null;
  gatewayAccount: GatewayAccount | null;
  setGatewayAccount: (account: AppStoreState['gatewayAccount'], devices?: GatewayAccountDevice[]) => void;
  signOutGatewayAccount: (account: GatewayAccount, devices: GatewayAccountDevice[]) => Promise<void>;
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

  // Gestures & Voice Interaction
  voiceSettings: VoiceSettings;
  setVoiceSettings: (settings: Partial<VoiceSettings>) => void;
  resetVoiceSettings: () => void;
  gestureSettings: GestureSettings;
  setGestureSettings: (settings: Partial<GestureSettings>) => void;
  resetGestureSettings: () => void;

  // Multimodal AI Interactive Assistant Session
  assistantMessages: AssistantMessage[];
  addAssistantMessage: (message: AssistantMessage) => void;
  clearAssistantMessages: () => void;
}

const parseHiddenGatewayWorkflows = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  const unique = new Set<string>();
  for (const item of value) {
    if (typeof item === 'string' && item.trim() && item.length <= 2048) {
      unique.add(item.trim());
      if (unique.size >= 200) break;
    }
  }
  return [...unique];
};

// A request already holding a connection snapshot must stop after sign-out removes it.
const removedGatewayConnections = new Set<string>();

const initializeAppStore: StateCreator<
  AppStoreState,
  [],
  [['zustand/persist', Partial<AppStoreState>]]
> = (setStore, getStore, api) => {
  // Serialize store mutations so failed writes cannot roll back a newer edit.
  let storeWrites: Promise<unknown> = Promise.resolve();
  let migratedGatewayIds = new Set<string>();
  const accountSyncs = new Map<string, Promise<void>>();
  const mutateStore = <T,>(
    mutation: () => { nextState: Partial<AppStoreState>; result: T; rollbackState?: Partial<AppStoreState> },
  ): Promise<T> => {
    const operation = storeWrites.then(async () => {
      if (getStore().storeHydrationStatus !== 'ready') {
        throw new QuickTaskError('storageUnavailable');
      }
      const previousTasks = getStore().quickTasks;
      const previousConnections = getStore().connections;
      const previousParkedConnections = getStore().parkedConnections;
      const previousHiddenGatewayWorkflows = getStore().hiddenGatewayWorkflows;
      const previousAccountChanges = getStore().accountConnectionChanges;
      const previousAccountProfiles = getStore().accountConnectionProfiles;
      const previousAccount = getStore().gatewayAccount;
      const previousRoutingMode = getStore().routingMode;
      const { nextState, result, rollbackState } = mutation();
      try {
        await api.setState(nextState);
      } catch {
        try {
          const current = getStore();
          const account = current.gatewayAccount ?? rollbackState?.gatewayAccount ?? null;
          const restored = partitionAccountConnections([...previousConnections, ...previousParkedConnections], ownerForAccount(account));
          await api.setState({ routingMode: previousRoutingMode, ...rollbackState, gatewayAccount: account, quickTasks: previousTasks,
            ...restored, hiddenGatewayWorkflows: previousHiddenGatewayWorkflows, accountConnectionChanges: previousAccountChanges,
            accountConnectionProfiles: previousAccount?.token === account?.token ? previousAccountProfiles : current.accountConnectionProfiles });
        } catch {
          // In-memory rollback already happened; report original write failure.
        }
        throw new QuickTaskError('storageUnavailable');
      }
      return result;
    });
    storeWrites = operation.catch(() => undefined);
    return operation;
  };

  const mutateTasks = <T,>(
    mutation: (tasks: QuickTask[]) => { tasks: QuickTask[]; result: T },
  ): Promise<T> => {
    return mutateStore(() => {
      const res = mutation(getStore().quickTasks);
      return { nextState: { quickTasks: res.tasks }, result: res.result };
    });
  };

  return persist<AppStoreState, [], [], Partial<AppStoreState>>(
    (set, get) => ({
      restoreConfiguration: async backup => {
        await mutateStore(() => {
          const nextState = parseConfigurationBackup(backup).configuration;
          const incomingIds = new Set(nextState.connections.map(connection => connection.id));
          const parked = getStore().parkedConnections.filter(item => !incomingIds.has(item.id));
          const partitioned = partitionAccountConnections([...nextState.connections, ...parked], ownerForAccount(getStore().gatewayAccount));
          return { nextState: { ...nextState, ...partitioned }, result: undefined, rollbackState: pickConfiguration(getStore()) };
        });
        await changeLanguage(getStore().language);
      },
      routingMode: 'hybrid_auto',
      cloudRouterEnabled: false,
      setCloudRouterEnabled: (enabled: boolean) => set({ cloudRouterEnabled: enabled }),
      setRoutingMode: mode => mutateStore(() => {
        if (!ROUTING_MODES.includes(mode)) throw new QuickTaskError('invalidSettings');
        return { nextState: { routingMode: mode }, result: undefined };
      }),
      storeHydrationStatus: 'loading',
      quickTasks: [],
      evidenceArchiveEntries: [],
      // Called only by the archive service after its private-file transaction is ready.
      replaceEvidenceArchiveEntries: entries => mutateStore(() => ({
        nextState: { evidenceArchiveEntries: parseStoredEvidenceArchiveEntries(entries) },
        rollbackState: { evidenceArchiveEntries: getStore().evidenceArchiveEntries },
        result: undefined,
      })),
      connections: [],
      parkedConnections: [],
      hiddenGatewayWorkflows: [],
      hideGatewayWorkflow: dispatchUrls => mutateStore(() => {
        const next = parseHiddenGatewayWorkflows([...getStore().hiddenGatewayWorkflows, ...dispatchUrls]);
        return { nextState: { hiddenGatewayWorkflows: next }, result: undefined };
      }),
      accountConnectionChanges: [],
      accountConnectionProfiles: [],
      syncAccountConnections: () => {
        const account = getStore().gatewayAccount;
        const owner = ownerForAccount(account);
        if (!account || !owner || getStore().storeHydrationStatus !== 'ready') return Promise.resolve();
        const running = accountSyncs.get(account.token);
        if (running) return running;
        const sync = async () => {
          let changes = getStore().accountConnectionChanges.filter(change => sameConnectionOwner(change.owner, owner)).slice(0, 200);
          do {
            let profiles: AccountConnectionProfile[];
            try {
              profiles = await exchangeAccountConnections(account, changes);
            } catch {
              return;
            }
            const confirmed = new Set(changes);
            changes = await mutateStore(() => {
              const current = getStore();
              if (current.gatewayAccount?.token !== account.token) return { nextState: {}, result: [] };
              const pending = confirmed.size
                ? current.accountConnectionChanges.filter(change => !confirmed.has(change))
                : current.accountConnectionChanges;
              const ownPending = pending.filter(change => sameConnectionOwner(change.owner, owner));
              const profilesById = new Map(profiles.map(profile => [profile.id, profile]));
              for (const change of ownPending) {
                if (change.profile) profilesById.set(change.id, change.profile);
                else profilesById.delete(change.id);
              }
              return { nextState: { accountConnectionChanges: pending,
                accountConnectionProfiles: [...profilesById.values()] }, result: ownPending.slice(0, 200) };
            });
          } while (changes.length && getStore().gatewayAccount?.token === account.token);
        };
        const operation = sync().catch(() => undefined).finally(() => { accountSyncs.delete(account.token); });
        accountSyncs.set(account.token, operation);
        return operation;
      },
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

      saveConnection: input => mutateStore(() => {
        const now = new Date().toISOString();
        const id = input.id || generateId('conn');
        const existingIndex = getStore().connections.findIndex(c => c.id === id);
        const previous = getStore().connections[existingIndex];
        const owner = ownerForAccount(getStore().gatewayAccount);
        const scopedAccount = accountForGateway(getStore().gatewayAccount, gatewayAdminBase(input.webhookUrl.trim()));
        if (needsGatewayAccount({ ...input, webhookUrl: input.webhookUrl.trim() }) && !scopedAccount) {
          throw new QuickTaskError('invalidSettings');
        }
        if (getStore().parkedConnections.some(item => item.id === id) ||
          (previous?.accountOwner && !sameConnectionOwner(previous.accountOwner, owner))) {
          throw new QuickTaskError('invalidSettings');
        }
        const activeAccount = input.gatewayAccountId && accountForGateway(getStore().gatewayAccount, gatewayAdminBase(input.webhookUrl));
        if (input.pairedAt && input.gatewayAccountId && (!activeAccount || input.provider !== 'gateway' ||
          activeAccount.user.id !== input.gatewayAccountId)) {
          throw new QuickTaskError('invalidSettings');
        }
        const updatedConn: AutomationConnection = {
          id,
          name: input.name.trim(),
          provider: input.provider,
          webhookUrl: input.webhookUrl.trim(),
          authHeaderKey: input.authHeaderKey?.trim() || undefined,
          authHeaderValue: input.authHeaderValue?.trim() || undefined,
          encryptionEnabled: input.encryptionEnabled ?? (existingIndex >= 0 ? getStore().connections[existingIndex].encryptionEnabled : false),
          encryptionKey: input.encryptionKey?.trim() || (existingIndex >= 0 ? getStore().connections[existingIndex].encryptionKey : undefined),
          signingSecret: input.signingSecret?.trim() || (existingIndex >= 0 ? getStore().connections[existingIndex].signingSecret : undefined),
          payloadFormat: input.payloadFormat ?? (existingIndex >= 0 ? getStore().connections[existingIndex].payloadFormat : undefined),
          deviceId: input.deviceId?.trim() || (existingIndex >= 0 ? getStore().connections[existingIndex].deviceId : undefined),
          deviceName: input.deviceName?.trim() || (existingIndex >= 0 ? getStore().connections[existingIndex].deviceName : undefined),
          pairedAt: input.pairedAt || (existingIndex >= 0 ? getStore().connections[existingIndex].pairedAt : undefined),
          gatewayAccountId: input.pairedAt ? input.gatewayAccountId : previous?.gatewayAccountId,
          gatewaySignedOut: input.pairedAt ? undefined : previous?.gatewaySignedOut,
          accountOwner: previous?.accountOwner ?? (!previous || input.pairedAt || scopedAccount ? owner : undefined),
          // A fresh pairing replaces the refused device credentials.
          revokedAt: input.pairedAt || existingIndex < 0 ? undefined : getStore().connections[existingIndex].revokedAt,
          createdAt: existingIndex >= 0 ? getStore().connections[existingIndex].createdAt : now,
          updatedAt: now,
          lastTestedAt: existingIndex >= 0 ? getStore().connections[existingIndex].lastTestedAt : undefined,
          lastTestStatus: existingIndex >= 0 ? getStore().connections[existingIndex].lastTestStatus : undefined,
          lastTestCode: existingIndex >= 0 ? getStore().connections[existingIndex].lastTestCode : undefined,
          lastTestHttpStatus: existingIndex >= 0 ? getStore().connections[existingIndex].lastTestHttpStatus : undefined,
          lastTestMessage: existingIndex >= 0 ? getStore().connections[existingIndex].lastTestMessage : undefined,
        };
        const nextConnections = existingIndex >= 0
          ? getStore().connections.map((c, i) => (i === existingIndex ? updatedConn : c))
          : [...getStore().connections, updatedConn];
        const nextHidden = updatedConn.provider === 'gateway'
          ? getStore().hiddenGatewayWorkflows.filter(url => url !== updatedConn.webhookUrl)
          : getStore().hiddenGatewayWorkflows;
        return {
          nextState: { connections: nextConnections, hiddenGatewayWorkflows: nextHidden,
            accountConnectionChanges: queueAccountConnectionChange(getStore().accountConnectionChanges, updatedConn) },
          result: id,
        };
      }),

      removeConnection: id => mutateStore(() => {
        const state = getStore();
        const nextConnections = state.connections.filter(c => c.id !== id);
        const profile = state.accountConnectionProfiles.find(item => item.id === id);
        const deleted = state.connections.find(connection => connection.id === id) ??
          (profile && { ...profile, webhookUrl: '', accountOwner: ownerForAccount(state.gatewayAccount) });
        const nextTasks = state.quickTasks.map(t =>
          t.connectionId === id ? { ...t, connectionId: undefined } : t,
        );
        return {
          nextState: { connections: nextConnections, quickTasks: nextTasks,
            accountConnectionProfiles: state.accountConnectionProfiles.filter(item => item.id !== id),
            accountConnectionChanges: deleted
              ? queueAccountConnectionChange(state.accountConnectionChanges, deleted, true)
              : state.accountConnectionChanges },
          result: undefined,
        };
      }),

      testConnection: async id => {
        const connection = getStore().connections.find(c => c.id === id);
        if (!connection) {
          return { success: false, message: 'Không tìm thấy kết nối' };
        }
        const result = await testConnectionPing(connection);
        const now = new Date().toISOString();
        const refused = isGatewayRefusal(connection, result.status);
        const nextConnections = getStore().connections.map(c =>
          c.id === id
            ? {
                ...c,
                lastTestedAt: now,
                lastTestStatus: result.success ? ('success' as const) : ('failed' as const),
                // Stored as a code so the text follows the current language.
                lastTestCode: result.code,
                lastTestHttpStatus: result.status,
                // Only a result without a code keeps the sentence (shown as is).
                lastTestMessage: result.code ? undefined : result.message,
                revokedAt: refused ? c.revokedAt ?? now : result.success ? undefined : c.revokedAt,
              }
            : c,
        );
        await api.setState({ connections: nextConnections });
        return result;
      },
      markConnectionRevoked: async id => {
        const current = getStore().connections;
        if (!current.some(c => c.id === id && !c.revokedAt)) return;
        const now = new Date().toISOString();
        await api.setState({
          connections: current.map(c => (c.id === id ? { ...c, revokedAt: now } : c)),
        });
      },
      themeMode: 'dark',
      setThemeMode: (mode: ThemeMode) => set({ themeMode: mode }),
      toggleTheme: () => {
        const current = get().themeMode;
        const next: ThemeMode = current === 'dark' ? 'light' : 'dark';
        set({ themeMode: next });
      },

      themeStyle: 'liquid',
      surfaceRevision: 1,
      headerFloating: true,
      setHeaderFloating: (headerFloating: boolean) => set({ headerFloating }),
      setThemeStyle: (style: ThemeStyle) => set({ themeStyle: style }),
      toggleThemeStyle: () => {
        const current = get().themeStyle;
        set({ themeStyle: current === 'default' ? 'liquid' : 'default' });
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

      homeAppearance: DEFAULT_HOME_APPEARANCE,
      setHomeAppearance: (patch: Partial<HomeAppearance>) =>
        set(state => ({ homeAppearance: { ...state.homeAppearance, ...patch } })),

      radiusPreset: 'smooth',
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
          homeAppearance: DEFAULT_HOME_APPEARANCE,
          accentColor: 'blue',
          radiusPreset: 'smooth',
          themeStyle: 'liquid',
          headerFloating: true,
          themeMode: 'dark',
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

      introSeen: false,
      setIntroSeen: (introSeen: boolean) => set({ introSeen }),

      user: null,
      gatewayAccount: null,
      setGatewayAccount: (gatewayAccount, devices = []) => set(state => {
        const owner = ownerForAccount(gatewayAccount);
        const sessions = owner && gatewayAccount ? gatewayAccountSessions(gatewayAccount) : [];
        let changes = state.accountConnectionChanges;
        const connections = [...state.connections, ...state.parkedConnections].map(connection => {
          const knownDevice = connection.gatewayAccountId
            ? sessions.some(session => connection.gatewayAccountId === session.user.id && isGatewayAccountDestination(connection, session.base))
            : connection.deviceId && connection.provider === 'gateway' && devices.some(device =>
              device.deviceId === connection.deviceId && device.dispatchUrl === connection.webhookUrl);
          if (!owner || connection.accountOwner || !knownDevice) {
            return connection;
          }
          const adopted = { ...connection, accountOwner: owner, gatewaySignedOut: undefined };
          changes = queueAccountConnectionChange(changes, adopted);
          return adopted;
        });
        return { gatewayAccount, ...partitionAccountConnections(connections, owner), accountConnectionChanges: changes,
          accountConnectionProfiles: sameConnectionOwner(ownerForAccount(state.gatewayAccount), owner)
            ? state.accountConnectionProfiles : [] };
      }),
      signOutGatewayAccount: (account, devices) => mutateStore(() => {
        const state = getStore();
        const current = state.gatewayAccount;
        if (current?.token !== account.token || current.base !== account.base) return { nextState: {}, result: undefined };
        const owner = { issuer: current.base, email: current.user.email.toLowerCase() };
        const sessions = gatewayAccountSessions(current);
        const takingOffline = new Set<string>();
        const connections = [...state.connections, ...state.parkedConnections];
        for (const connection of connections) {
          if (connection.accountOwner) {
            if (sameConnectionOwner(connection.accountOwner, owner)) takingOffline.add(connection.id);
            continue;
          }
          const session = sessions.find(entry => isGatewayAccountDestination(connection, entry.base));
          if (!session) continue;
          const owned = connection.gatewayAccountId
            ? connection.gatewayAccountId === session.user.id
            : devices.some(device => device.deviceId === connection.deviceId && device.dispatchUrl === connection.webhookUrl);
          if (owned) takingOffline.add(connection.id);
        }
        includeUnusedGatewayRoots(connections, takingOffline, new Set(sessions.map(session => session.base)));
        let changes = state.accountConnectionChanges;
        const saved = connections.map(connection => {
          if (!takingOffline.has(connection.id) || connection.accountOwner) return connection;
          const adopted = { ...connection, accountOwner: owner, gatewaySignedOut: undefined };
          changes = queueAccountConnectionChange(changes, adopted);
          return adopted;
        });
        return {
          nextState: { gatewayAccount: null, ...partitionAccountConnections(saved), accountConnectionProfiles: [],
            accountConnectionChanges: changes },
          rollbackState: { gatewayAccount: current },
          result: undefined,
        };
      }),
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

      // Gestures & Voice Interaction
      voiceSettings: DEFAULT_VOICE_SETTINGS,
      setVoiceSettings: (settings) =>
        set((state) => ({ voiceSettings: { ...state.voiceSettings, ...settings } })),
      resetVoiceSettings: () => set({ voiceSettings: DEFAULT_VOICE_SETTINGS }),

      gestureSettings: DEFAULT_GESTURE_SETTINGS,
      setGestureSettings: (settings) =>
        set((state) => ({ gestureSettings: { ...state.gestureSettings, ...settings } })),
      resetGestureSettings: () => set({ gestureSettings: DEFAULT_GESTURE_SETTINGS }),

      // Multimodal AI Interactive Assistant Session
      assistantMessages: [],
      addAssistantMessage: (msg) =>
        set((state) => ({ assistantMessages: [...state.assistantMessages, msg] })),
      clearAssistantMessages: () => set({ assistantMessages: [] }),
    }),
    {
      name: '@app/unified_store',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        if (version > 3) throw new QuickTaskError('storageUnavailable');
        const state = persistedState as Partial<AppStoreState>;
        if (!state || typeof state !== 'object' || Array.isArray(state)) return state;
        const connections = parseStoredConnections(state.connections);
        const removed = new Set<string>();
        const bases = new Set<string>();
        for (const connection of connections) {
          if (connection.provider !== 'gateway' || !connection.gatewaySignedOut) continue;
          removed.add(connection.id);
          const scope = gatewayAdminBase(connection.webhookUrl);
          if (scope) bases.add(gatewayAccountBase(scope));
        }
        if (!removed.size) return state;
        includeUnusedGatewayRoots(connections, removed, bases);
        migratedGatewayIds = removed;
        return { ...state, connections: connections.filter(connection => !removed.has(connection.id)) };
      },
      merge: (persistedState, currentState) => {
        if (persistedState === undefined) return currentState;
        if (!persistedState || typeof persistedState !== 'object' || Array.isArray(persistedState)) {
          throw new QuickTaskError('storageUnavailable');
        }
        const stored = persistedState as Partial<AppStoreState>;
        if (stored.routingMode !== undefined && !ROUTING_MODES.includes(stored.routingMode)) {
          throw new QuickTaskError('storageUnavailable');
        }
        return {
          ...currentState,
          ...stored,
          gatewayAccount: currentState.gatewayAccount,
          // Installs that only ever had the old default move to Liquid once.
          themeStyle:
            stored.surfaceRevision === undefined && stored.themeStyle === 'apple-glass'
              ? 'liquid'
              : stored.themeStyle ?? currentState.themeStyle,
          surfaceRevision: 1,
          routingMode: stored.routingMode ?? 'hybrid_auto',
          cloudRouterEnabled: stored.cloudRouterEnabled === true,
          quickTasks: parseStoredQuickTasks(stored.quickTasks),
          evidenceArchiveEntries: parseStoredEvidenceArchiveEntries(stored.evidenceArchiveEntries),
          ...partitionAccountConnections(parseStoredConnections(stored.connections), ownerForAccount(currentState.gatewayAccount)),
          hiddenGatewayWorkflows: parseHiddenGatewayWorkflows(stored.hiddenGatewayWorkflows),
          accountConnectionChanges: parseAccountConnectionChanges(stored.accountConnectionChanges),
          accountConnectionProfiles: currentState.accountConnectionProfiles,
          voiceSettings: { ...DEFAULT_VOICE_SETTINGS, ...(stored.voiceSettings || {}) },
          gestureSettings: { ...DEFAULT_GESTURE_SETTINGS, ...(stored.gestureSettings || {}) },
          assistantMessages: stored.assistantMessages || [],
          homeAppearance: parseHomeAppearance(stored.homeAppearance),
          introSeen: stored.introSeen === true,
          storeHydrationStatus: currentState.storeHydrationStatus,
        };
      },
      partialize: (state) => ({
        routingMode: state.routingMode,
        cloudRouterEnabled: state.cloudRouterEnabled,
        quickTasks: state.quickTasks,
        evidenceArchiveEntries: state.evidenceArchiveEntries,
        connections: [...state.connections, ...state.parkedConnections],
        hiddenGatewayWorkflows: state.hiddenGatewayWorkflows,
        accountConnectionChanges: state.accountConnectionChanges,
        voiceSettings: state.voiceSettings,
        gestureSettings: state.gestureSettings,
        assistantMessages: state.assistantMessages,
        themeMode: state.themeMode,
        themeStyle: state.themeStyle,
        surfaceRevision: state.surfaceRevision,
        headerFloating: state.headerFloating,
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
        homeAppearance: state.homeAppearance,
        accentColor: state.accentColor,
        radiusPreset: state.radiusPreset,
        globalControlSize: state.globalControlSize,
        fontScale: state.fontScale,
        globalContrast: state.globalContrast,
        globalShadow: state.globalShadow,
        globalControlVariant: state.globalControlVariant,
        reduceMotion: state.reduceMotion,
        hapticsEnabled: state.hapticsEnabled,
        language: state.language,
        introSeen: state.introSeen,
        user: state.user,
        counter: state.counter,
        securityConfig: state.securityConfig,
      }),
      onRehydrateStorage: () => {
        if (getStore()) setStore({ storeHydrationStatus: 'loading' });
        return (state, error) => {
          // Ephemeral hydration status must not overwrite storage after a read error.
          setStore({ storeHydrationStatus: error ? 'error' : 'ready' });
          const migrated = migratedGatewayIds;
          migratedGatewayIds = new Set<string>();
          if (!error && migrated.size) {
            const removed = [...migrated].filter(id => !getStore().connections.some(connection => connection.id === id));
            for (const id of removed) removedGatewayConnections.add(id);
            Promise.allSettled(removed.map(id => deleteConnectionSecrets(id)));
          }
          if (state?.language) changeLanguage(state.language);
        };
      },
    }
  )(setStore, getStore, api);
};

export const useAppStore = create<AppStoreState>()(initializeAppStore);

setGatewayWorkflowAccessReader(id => {
  const { connections, parkedConnections, gatewayAccount } = useAppStore.getState();
  const connection = connections.find(item => item.id === id);
  if (!connection) return removedGatewayConnections.has(id) || parkedConnections.some(item => item.id === id);
  if (needsGatewayAccount(connection) && !accountForGateway(gatewayAccount, gatewayAdminBase(connection.webhookUrl))) return true;
  if (!connection.accountOwner) return false;
  if (!sameConnectionOwner(connection.accountOwner, ownerForAccount(gatewayAccount))) return true;
  return connection.provider === 'gateway' && !!connection.gatewayAccountId &&
    !accountForGateway(gatewayAccount, gatewayAdminBase(connection.webhookUrl));
});

// A send refused by the Gateway (401/403) flags the paired device in Settings.
onGatewayRevoked(id => {
  useAppStore.getState().markConnectionRevoked(id).catch(() => undefined);
});
