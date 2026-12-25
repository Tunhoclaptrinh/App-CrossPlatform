import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore, DEFAULT_SECURITY_CONFIG } from '@/hooks/useAppStore';
import { DEFAULT_GESTURE_SETTINGS, DEFAULT_VOICE_SETTINGS, type AutomationConnection } from '@/types/evesense';
import { DEFAULT_HOME_APPEARANCE } from '@/types/appearance';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { testConnectionPing } from '@/services/evesense/dispatcher';
import { pickResendConnection } from '@/services/evesense/queueSync';
import { deleteConnectionSecrets } from '@/services/security/connectionSecrets';
import { ACCOUNT_GATEWAY_URL } from '@/screens/Auth/accountGatewayConfig';

jest.mock('@/services/security/connectionSecrets', () => ({
  ...jest.requireActual('@/services/security/connectionSecrets'),
  deleteConnectionSecrets: jest.fn(async () => undefined),
}));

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
  await useAppStore.setState({ quickTasks: [], connections: [], parkedConnections: [], accountConnectionChanges: [],
    accountConnectionProfiles: [], gatewayAccount: null, storeHydrationStatus: 'ready' });
});

it('hides signed-out Gateway connections and restores them for the same Gmail', async () => {
  const base = 'https://gateway.example';
  const account = { base, token: 'session-a', expiresAt: Date.now() + 60_000,
    user: { id: 'alice', email: 'alice@gmail.com', name: 'Alice', owner: false } };
  const paired = (id: string, gatewayAccountId?: string, origin = base): AutomationConnection => ({
    ...connection(id), provider: 'gateway', webhookUrl: origin + '/v1/tasks/dispatch', deviceId: id, gatewayAccountId,
  });
  const savedConnections = [paired('alice-known', 'alice'), paired('alice-legacy'), paired('bob-known', 'bob'),
    paired('other-gateway', 'alice', 'https://other.example'), paired('unknown'),
    { ...paired('independent-gateway'), deviceId: undefined }, connection('make')];
  await useAppStore.setState({ connections: savedConnections });
  store().setGatewayAccount(account);
  const template = EVE_SENSE_TEMPLATES.find(item => item.id === 'expense')!;
  await store().saveQuickTask({ templateId: 'expense', settings: { ...template.defaults, name: 'Expense', connectionId: 'alice-known' } });
  const beforeLogout = store().quickTasks[0];
  await store().signOutGatewayAccount(account, [{ deviceId: 'alice-legacy', dispatchUrl: base + '/v1/tasks/dispatch' }]);

  expect(store().gatewayAccount).toBeNull();
  expect(store().connections).toEqual(savedConnections.slice(4));
  expect(deleteConnectionSecrets).not.toHaveBeenCalled();
  expect(store().parkedConnections.map(item => item.id)).toEqual(expect.arrayContaining(['alice-known', 'alice-legacy']));
  expect(store().quickTasks[0].connectionId).toBe('alice-known');
  expect(pickResendConnection(savedConnections, beforeLogout)).toBeUndefined();
  expect(pickResendConnection(store().connections, beforeLogout)).toBeUndefined();
  expect(pickResendConnection(store().connections)?.id).toBe('make');
  await expect(testConnectionPing(savedConnections[0])).resolves.toMatchObject({ success: false, code: 'gatewaySignedOut' });
  await expect(store().saveConnection({ ...savedConnections[0], pairedAt: NOW })).rejects.toMatchObject({ code: 'invalidSettings' });
  await useAppStore.persist.rehydrate();
  expect(store().connections).toEqual(savedConnections.slice(4));
  store().setGatewayAccount({ ...account, token: 'session-b', user: { ...account.user, id: 'another-provider-id' } });
  expect(pickResendConnection(store().connections, beforeLogout)?.id).toBe('alice-known');
  store().setGatewayAccount(null);
});

it('hides the unused Gateway root on sign-out while keeping independent connections', async () => {
  const base = 'https://gateway.example/team';
  const account = { base, token: 'session-root', expiresAt: Date.now() + 60_000,
    user: { id: 'alice', email: 'alice@gmail.com', name: 'Alice', owner: false } };
  const root: AutomationConnection = { ...connection('unused-root'), provider: 'gateway', webhookUrl: base, lastTestStatus: 'failed' };
  const paired = { ...root, id: 'owned-pairing', webhookUrl: base + '/v1/tasks/dispatch', deviceId: 'phone', gatewayAccountId: 'alice' };
  const independent = { ...root, id: 'with-credentials', authHeaderValue: '__vault__' };
  const used = { ...root, id: 'successful', lastTestStatus: 'success' as const };
  const other = { ...root, id: 'other-base', webhookUrl: 'https://gateway.example/other/v1/tasks/dispatch' };
  const personal = [independent, used, other, connection('personal-make')];
  await useAppStore.setState({ connections: [root, paired, ...personal] });
  store().setGatewayAccount(account);

  await store().signOutGatewayAccount(account, []);

  expect(store().connections).toEqual(personal);
  expect(deleteConnectionSecrets).not.toHaveBeenCalled();
  store().setGatewayAccount(account);
  expect(store().connections.map(item => item.id)).toEqual(expect.arrayContaining(['owned-pairing', 'unused-root']));
  store().setGatewayAccount(null);
});

it('keeps old account Gateway credentials parked until the signed-in account proves ownership', async () => {
  const dispatchUrl = ACCOUNT_GATEWAY_URL + '/v1/tasks/dispatch';
  const legacy = { ...connection('legacy'), provider: 'gateway' as const, webhookUrl: dispatchUrl, deviceId: 'phone' };
  const account = {
    base: ACCOUNT_GATEWAY_URL, token: 'session', expiresAt: Date.now() + 60_000,
    user: { id: 'alice', email: 'alice@gmail.com', name: 'Alice', owner: false },
  };
  await useAppStore.setState({ connections: [legacy] });
  store().setGatewayAccount(account);
  expect(store().connections).toEqual([]);
  store().setGatewayAccount(account, [{ deviceId: 'phone', dispatchUrl }]);
  expect(store().connections.map(item => item.id)).toEqual(['legacy']);
  await store().signOutGatewayAccount(account, []);
  expect(store().gatewayAccount).toBeNull();
  expect(store().connections).toEqual([]);
  expect(store().parkedConnections.map(item => item.id)).toEqual(['legacy']);
  store().setGatewayAccount({ ...account, token: 'other', user: { ...account.user, email: 'bob@gmail.com', id: 'bob' } });
  expect(store().connections).toEqual([]);
});

it('pairs and signs out across Gateways linked to the same account session', async () => {
  const user = { id: 'linked-user', email: 'linked@gmail.com', name: 'Linked', owner: false };
  const expiresAt = Date.now() + 60_000;
  const base = 'https://primary.example';
  const peer = 'https://linked.example/team';
  const account = { base, token: 'root', expiresAt, user, peerAccounts: [
    { base: peer, token: 'peer', expiresAt, user },
  ] };
  const personal = connection('personal-linked-test');
  await useAppStore.setState({ connections: [personal] });
  store().setGatewayAccount(account);
  for (const [index, gateway] of [base, peer].entries()) {
    await store().saveConnection({ id: 'linked-' + index, name: 'Linked', provider: 'gateway',
      webhookUrl: gateway + '/v1/tasks/dispatch', gatewayAccountId: user.id, deviceId: 'device-' + index, pairedAt: NOW });
  }
  expect(store().connections).toHaveLength(3);
  await store().signOutGatewayAccount(account, []);
  expect(store().connections).toEqual([personal]);
  expect(store().gatewayAccount).toBeNull();
  store().setGatewayAccount(account);
  expect(store().connections.map(item => item.id)).toEqual(['personal-linked-test', 'linked-0', 'linked-1']);
  store().setGatewayAccount(null);
});

it('keeps a saved connection private to its Gmail and syncs metadata without its URL or secret', async () => {
  const user = { id: 'alice', email: 'alice@gmail.com', name: 'Alice', owner: false };
  const account = { base: 'https://directory.example', token: 'session', expiresAt: Date.now() + 60_000, user };
  const fetchMock = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true, json: async () => ({ connections: [{ id: 'account-make', name: 'Expenses', provider: 'make' }] }),
  } as Response);
  try {
    store().setGatewayAccount(account);
    await store().saveConnection({ id: 'account-make', name: 'Expenses', provider: 'make',
      webhookUrl: 'https://hooks.example/private-path', authHeaderValue: '__vault__' });
    await store().syncAccountConnections();
    const [, request] = fetchMock.mock.calls[0];
    expect(JSON.parse(String(request?.body))).toEqual({ changes: [{
      id: 'account-make', profile: { id: 'account-make', name: 'Expenses', provider: 'make' },
    }] });
    expect(store().accountConnectionChanges).toHaveLength(0);
    await store().signOutGatewayAccount(account, []);
    expect(store().connections).toHaveLength(0);
    store().setGatewayAccount({ ...account, token: 'other', user: { ...user, email: 'bob@gmail.com' } });
    expect(store().connections).toHaveLength(0);
    expect(store().accountConnectionProfiles).toHaveLength(0);
    store().setGatewayAccount(account);
    expect(store().connections[0]).toMatchObject({ id: 'account-make', authHeaderValue: '__vault__' });
    await store().removeConnection('account-make');
    expect(store().accountConnectionChanges[0]).toMatchObject({ id: 'account-make', profile: null });
    await useAppStore.setState({ gatewayAccount: null, connections: [], parkedConnections: [], accountConnectionChanges: [] });
    store().setGatewayAccount(account);
    await store().syncAccountConnections();
    expect(store().connections).toHaveLength(0);
    expect(store().accountConnectionProfiles[0]).toMatchObject({ id: 'account-make', provider: 'make' });
  } finally {
    fetchMock.mockRestore();
    store().setGatewayAccount(null);
  }
});

it('cleans previously signed-out workflows and their unused root when loading version 2', async () => {
  const base = 'https://gateway.example/team';
  const root: AutomationConnection = { ...connection('old-root'), provider: 'gateway', webhookUrl: base, lastTestStatus: 'failed' };
  const paused = { ...root, id: 'paused', deviceId: 'phone', gatewayAccountId: 'alice', gatewaySignedOut: true,
    webhookUrl: base + '/v1/tasks/dispatch' };
  const personal = connection('personal');
  await AsyncStorage.setItem(KEY, JSON.stringify({ version: 2, state: { connections: [root, paused, personal] } }));

  await useAppStore.persist.rehydrate();

  expect(store().connections).toEqual([personal]);
  expect(JSON.parse((await AsyncStorage.getItem(KEY))!)).toMatchObject({
    version: 3, state: { connections: [personal] },
  });
  expect(jest.mocked(deleteConnectionSecrets).mock.calls).toEqual([['paused'], ['old-root']]);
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
  const load = async (state: unknown, version = 3) => {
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
    await load({}, 4);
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
