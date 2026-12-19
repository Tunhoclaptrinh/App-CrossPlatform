import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore, DEFAULT_SECURITY_CONFIG } from '@/hooks/useAppStore';
import { DEFAULT_GESTURE_SETTINGS, DEFAULT_VOICE_SETTINGS, type AutomationConnection } from '@/types/evesense';
import { DEFAULT_HOME_APPEARANCE } from '@/types/appearance';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';

const mockPing = jest.fn();
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  testConnectionPing: (connection: unknown) => mockPing(connection),
}));
const mockChangeLanguage = jest.fn();
jest.mock('@/i18n', () => {
  const actual = jest.requireActual('@/i18n');
  return { __esModule: true, ...actual, default: actual.default, changeLanguage: (lng: string) => mockChangeLanguage(lng) };
});

const KEY = '@app/unified_store';
const store = () => useAppStore.getState();
const NOW = '2026-12-01T00:00:00.000Z';
const connection = (id: string): AutomationConnection => ({ id, name: id, provider: 'make', webhookUrl: `https://hook.eu1.make.com/${id}`, createdAt: NOW, updatedAt: NOW });

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  await useAppStore.setState({ quickTasks: [], connections: [], storeHydrationStatus: 'ready' });
});

describe('routing mode', () => {
  it('starts on hybrid auto', () => {
    expect(store().routingMode).toBe('hybrid_auto');
  });

  it.each(['cloud_ai', 'edge_local', 'hybrid_auto'] as const)('accepts %s', async mode => {
    await store().setRoutingMode(mode);
    expect(store().routingMode).toBe(mode);
  });

  it('rejects an unknown mode without changing anything', async () => {
    await store().setRoutingMode('edge_local');
    await expect(store().setRoutingMode('turbo' as never)).rejects.toMatchObject({ code: 'invalidSettings' });
    expect(store().routingMode).toBe('edge_local');
  });

  it('waits for storage to load', async () => {
    useAppStore.setState({ storeHydrationStatus: 'loading' });
    await expect(store().setRoutingMode('cloud_ai')).rejects.toMatchObject({ code: 'storageUnavailable' });
  });
});

describe('quick tasks', () => {
  const save = async (name: string) => {
    const template = EVE_SENSE_TEMPLATES.find(item => item.id === 'expense')!;
    return store().saveQuickTask({ templateId: 'expense', settings: { ...template.defaults, name } });
  };

  it('pins and unpins a task', async () => {
    const id = await save('Lunch');
    await store().setQuickTaskPinned(id, true);
    expect(store().quickTasks[0].pinned).toBe(true);
    await store().setQuickTaskPinned(id, false);
    expect(store().quickTasks[0].pinned).toBe(false);
  });

  it('refuses to pin a missing task', async () => {
    await expect(store().setQuickTaskPinned('nope', true)).rejects.toMatchObject({ code: 'notFound' });
  });

  it('refuses to remove a missing task', async () => {
    await save('Lunch');
    await expect(store().removeQuickTask('nope')).rejects.toMatchObject({ code: 'notFound' });
    expect(store().quickTasks).toHaveLength(1);
  });
});

describe('connections', () => {
  it('unlinks tasks from a removed connection', async () => {
    useAppStore.setState({
      connections: [connection('a'), connection('b')],
      quickTasks: [{ id: 't1', connectionId: 'a' }, { id: 't2', connectionId: 'b' }] as never,
    });
    await store().removeConnection('a');
    expect(store().connections.map(item => item.id)).toEqual(['b']);
    expect(store().quickTasks.map(task => task.connectionId)).toEqual([undefined, 'b']);
  });

  it('records a successful test', async () => {
    mockPing.mockResolvedValue({ success: true, message: 'OK 200' });
    useAppStore.setState({ connections: [connection('a')] });
    await expect(store().testConnection('a')).resolves.toEqual({ success: true, message: 'OK 200' });
    expect(store().connections[0]).toMatchObject({ lastTestStatus: 'success', lastTestMessage: 'OK 200', lastTestedAt: expect.any(String) });
  });

  it('records a failed test', async () => {
    mockPing.mockResolvedValue({ success: false, message: 'HTTP 404' });
    useAppStore.setState({ connections: [connection('a'), connection('b')] });
    await store().testConnection('b');
    expect(store().connections[1]).toMatchObject({ lastTestStatus: 'failed', lastTestMessage: 'HTTP 404' });
    expect(store().connections[0].lastTestStatus).toBeUndefined();
  });

  it('reports a missing connection without pinging', async () => {
    await expect(store().testConnection('ghost')).resolves.toMatchObject({ success: false });
    expect(mockPing).not.toHaveBeenCalled();
  });
});

describe('appearance', () => {
  it('toggles light and dark', () => {
    store().setThemeMode('light');
    store().toggleTheme();
    expect(store().themeMode).toBe('dark');
    store().toggleTheme();
    expect(store().themeMode).toBe('light');
  });

  it('toggles the surface style', () => {
    store().setThemeStyle('default');
    store().toggleThemeStyle();
    expect(store().themeStyle).toBe('liquid');
    store().toggleThemeStyle();
    expect(store().themeStyle).toBe('default');
  });

  it('toggles the header variant between standard and capsule', () => {
    store().setHeaderVariant('standard');
    store().toggleHeaderVariant();
    expect(store().headerVariant).toBe('frosted-capsule');
    store().toggleHeaderVariant();
    expect(store().headerVariant).toBe('standard');
  });

  it('merges home appearance changes', () => {
    store().setHomeAppearance({ showGreeting: false } as never);
    expect(store().homeAppearance).toEqual({ ...DEFAULT_HOME_APPEARANCE, showGreeting: false });
  });

  it('sets every display option', () => {
    const s = store();
    s.setHeaderFloating(false);
    s.setMeshVariant('vivid' as never);
    s.setCustomCardRadius(12);
    s.setHeaderBackStyle('text');
    s.setHeaderActionStyle('individual');
    s.setHeaderTitleAlign('left');
    s.setHeaderSize('lg');
    s.setHeaderTitleColor('#111');
    s.setHeaderSubtitleColor('#222');
    s.setHeaderTintColor('#333');
    s.setHeaderBgColor('#444');
    s.setHeaderBorderRadius(8);
    s.setGlobalContrast('high');
    s.setGlobalShadow('md');
    s.setGlobalControlVariant('glass' as never);
    s.setAccentColor('green' as never);
    s.setRadiusPreset('sharp' as never);
    s.setGlobalControlSize('lg');
    s.setFontScale('large');
    s.setReduceMotion(true);
    s.setHapticsEnabled(false);
    expect(store()).toMatchObject({
      headerFloating: false,
      meshVariant: 'vivid',
      customCardRadius: 12,
      headerBackStyle: 'text',
      headerActionStyle: 'individual',
      headerTitleAlign: 'left',
      headerSize: 'lg',
      headerTitleColor: '#111',
      headerSubtitleColor: '#222',
      headerTintColor: '#333',
      headerBgColor: '#444',
      headerBorderRadius: 8,
      globalContrast: 'high',
      globalShadow: 'md',
      globalControlVariant: 'glass',
      accentColor: 'green',
      radiusPreset: 'sharp',
      globalControlSize: 'lg',
      fontScale: 'large',
      reduceMotion: true,
      hapticsEnabled: false,
    });
  });

  it('resets every display option to the defaults', () => {
    const s = store();
    s.setThemeMode('light');
    s.setThemeStyle('default');
    s.setHeaderVariant('standard');
    s.setHeaderTintColor('#333');
    s.setReduceMotion(true);
    s.setHapticsEnabled(false);
    s.setFontScale('large');
    s.setHomeAppearance({ showGreeting: false } as never);
    s.resetThemeSettings();
    expect(store()).toMatchObject({
      themeMode: 'dark',
      themeStyle: 'liquid',
      headerVariant: 'floating-pill',
      headerTintColor: undefined,
      reduceMotion: false,
      hapticsEnabled: true,
      fontScale: 'standard',
      homeAppearance: DEFAULT_HOME_APPEARANCE,
    });
  });
});

describe('language and session', () => {
  it('switches the app language', () => {
    store().setLanguage('en');
    expect(store().language).toBe('en');
    expect(mockChangeLanguage).toHaveBeenCalledWith('en');
  });

  it('remembers the intro was seen', () => {
    store().setIntroSeen(true);
    expect(store().introSeen).toBe(true);
  });

  it('signs a user in and out', () => {
    store().setUser({ id: 'u1', name: 'A' } as never);
    expect(store().user).toMatchObject({ id: 'u1' });
    store().logout();
    expect(store().user).toBeNull();
  });

  it('counts without going below zero', () => {
    store().reset();
    store().increment();
    store().increment();
    store().decrement();
    expect(store().counter).toBe(1);
    store().decrement();
    store().decrement();
    expect(store().counter).toBe(0);
  });

  it('sets and resets the security config', () => {
    store().setSecurityConfig({ ...DEFAULT_SECURITY_CONFIG, biometricEnabled: true } as never);
    expect(store().securityConfig).not.toEqual(DEFAULT_SECURITY_CONFIG);
    store().resetSecurityConfig();
    expect(store().securityConfig).toEqual(DEFAULT_SECURITY_CONFIG);
    store().setLatestCryptoPacket({ id: 'p' } as never);
    expect(store().latestCryptoPacket).toEqual({ id: 'p' });
  });
});

describe('voice, gestures and assistant', () => {
  it('merges and resets voice settings', () => {
    const [key] = Object.keys(DEFAULT_VOICE_SETTINGS) as (keyof typeof DEFAULT_VOICE_SETTINGS)[];
    const changed = typeof DEFAULT_VOICE_SETTINGS[key] === 'boolean' ? !DEFAULT_VOICE_SETTINGS[key] : 'changed';
    store().setVoiceSettings({ [key]: changed } as never);
    expect(store().voiceSettings).toEqual({ ...DEFAULT_VOICE_SETTINGS, [key]: changed });
    store().resetVoiceSettings();
    expect(store().voiceSettings).toEqual(DEFAULT_VOICE_SETTINGS);
  });

  it('merges and resets gesture settings', () => {
    const [key] = Object.keys(DEFAULT_GESTURE_SETTINGS) as (keyof typeof DEFAULT_GESTURE_SETTINGS)[];
    const changed = typeof DEFAULT_GESTURE_SETTINGS[key] === 'boolean' ? !DEFAULT_GESTURE_SETTINGS[key] : 'changed';
    store().setGestureSettings({ [key]: changed } as never);
    expect(store().gestureSettings).toEqual({ ...DEFAULT_GESTURE_SETTINGS, [key]: changed });
    store().resetGestureSettings();
    expect(store().gestureSettings).toEqual(DEFAULT_GESTURE_SETTINGS);
  });

  it('keeps assistant messages in order and clears them', () => {
    store().clearAssistantMessages();
    store().addAssistantMessage({ id: '1', role: 'user', content: 'hi', timestamp: NOW });
    store().addAssistantMessage({ id: '2', role: 'assistant', content: 'hello', timestamp: NOW });
    expect(store().assistantMessages.map(message => message.id)).toEqual(['1', '2']);
    store().clearAssistantMessages();
    expect(store().assistantMessages).toEqual([]);
  });
});

describe('loading saved data', () => {
  const load = async (state: unknown, version = 2) => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ version, state }));
    await useAppStore.persist.rehydrate();
  };

  it('fills missing voice and gesture fields with defaults', async () => {
    await load({ voiceSettings: {}, gestureSettings: {} });
    expect(store().voiceSettings).toEqual(DEFAULT_VOICE_SETTINGS);
    expect(store().gestureSettings).toEqual(DEFAULT_GESTURE_SETTINGS);
    expect(store().storeHydrationStatus).toBe('ready');
  });

  it('restores the saved language', async () => {
    await load({ language: 'en' });
    expect(mockChangeLanguage).toHaveBeenCalledWith('en');
  });

  it('treats only a real true as intro seen', async () => {
    await load({ introSeen: 'yes' });
    expect(store().introSeen).toBe(false);
    await load({ introSeen: true });
    expect(store().introSeen).toBe(true);
  });

  it('keeps assistant messages', async () => {
    await load({ assistantMessages: [{ id: 'm', role: 'user', content: 'x', timestamp: NOW }] });
    expect(store().assistantMessages).toHaveLength(1);
  });

  it.each([
    ['an array', []],
    ['an unknown routing mode', { routingMode: 'turbo' }],
  ])('flags %s as unreadable', async (_label, state) => {
    await load(state);
    expect(store().storeHydrationStatus).toBe('error');
  });

  it('flags a newer storage version as unreadable', async () => {
    await load({}, 3);
    expect(store().storeHydrationStatus).toBe('error');
  });

  it('saves only configuration, never hydration state', async () => {
    await store().setRoutingMode('cloud_ai');
    const saved = JSON.parse((await AsyncStorage.getItem(KEY))!).state;
    expect(saved.routingMode).toBe('cloud_ai');
    expect(saved).not.toHaveProperty('storeHydrationStatus');
    expect(saved).not.toHaveProperty('latestCryptoPacket');
  });
});
