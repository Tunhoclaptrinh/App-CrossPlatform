import React from 'react';
import { AppState, Dimensions, Share } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import type { AutomationConnection } from '@/types/evesense';
import { GIB } from '@/services/ai/onDevice/compatibility';
import { readDeviceAiSnapshot } from '@/services/ai/onDevice/deviceProbe';
import { readNativeRuntimeSnapshot } from '@/services/ai/onDevice/runtimeProbe';
import { createConfigurationBackup } from '@/services/evesense/configurationBackup';
import { encryptBackup } from '@/services/security';
import { ConnectionManager, matchesConnection } from '@/screens/EveSenseSettings/components/ConnectionManager';
import { ConfigurationBackupPanel } from '@/screens/EveSenseSettings/components/ConfigurationBackupPanel/ConfigurationBackupPanel';
import { OnDeviceAiPanel } from '@/screens/EveSenseSettings/components/OnDeviceAiPanel/OnDeviceAiPanel';
import { AdvancedSettingsScreen } from '@/screens/AdvancedSettings/AdvancedSettingsScreen';
import { useOutboxAutoSync } from '@/screens/EveSenseShared/useOutboxAutoSync';

const mockSecurity = {
  generateSecret: jest.fn(async () => 'fresh-secret'),
  saveConnectionSecrets: jest.fn(async (_id: string, secrets: Record<string, string>) =>
    Object.fromEntries(Object.entries(secrets).map(([key, value]) => [key, value ? '__vault__' : undefined]))),
  resolveConnection: jest.fn(async (conn: unknown) => conn),
  deleteConnectionSecrets: jest.fn(async (_id: string) => undefined),
  migrate: jest.fn(async (connections: unknown[]) => ({ changed: false, connections })),
};
jest.mock('@/services/security', () => ({
  ...jest.requireActual('@/services/security'),
  generateSecret: () => mockSecurity.generateSecret(),
  saveConnectionSecrets: (id: string, secrets: Record<string, string>) => mockSecurity.saveConnectionSecrets(id, secrets),
  resolveConnection: (conn: unknown) => mockSecurity.resolveConnection(conn),
  deleteConnectionSecrets: (id: string) => mockSecurity.deleteConnectionSecrets(id),
  migrateConnectionSecrets: (connections: unknown[]) => mockSecurity.migrate(connections),
}));
const mockPing = jest.fn();
const mockQueue = jest.fn(async (): Promise<unknown[]> => []);
const mockRunDue = jest.fn();
const mockOutbox: { listeners: Array<() => void> } = { listeners: [] };
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  testConnectionPing: (...args: unknown[]) => mockPing(...args),
  runDueDeliveries: (...args: unknown[]) => mockRunDue(...args),
  offlineQueue: { getQueue: () => mockQueue() },
  onOutboxChanged: (listener: () => void) => {
    mockOutbox.listeners.push(listener);
    return () => { mockOutbox.listeners = mockOutbox.listeners.filter(item => item !== listener); };
  },
}));
const mockHistory = jest.fn(async (): Promise<unknown[]> => []);
jest.mock('@/services/evesense/dispatchHistory', () => ({ dispatchHistory: { read: () => mockHistory() } }));
jest.mock('@/services/device', () => ({ ...jest.requireActual('@/services/device'), scanQrCode: jest.fn() }));
jest.mock('@/screens/EveSenseSettings/components/PairingSheet', () => ({ PairingSheet: () => null }));
jest.mock('@/services/ai/onDevice/deviceProbe', () => ({ readDeviceAiSnapshot: jest.fn() }));
jest.mock('@/services/ai/onDevice/runtimeProbe', () => ({ readNativeRuntimeSnapshot: jest.fn() }));
const mockModelSection: { props?: { onInstalledChange(value: boolean): void } } = {};
jest.mock('@/screens/EveSenseSettings/components/OnDeviceAiPanel/LocalModelSection', () => ({
  LocalModelSection: (props: { onInstalledChange(value: boolean): void }) => { mockModelSection.props = props; return null; },
}));
jest.mock('@react-navigation/native', () => {
  const { useEffect } = jest.requireActual('react');
  return {
    ...jest.requireActual('@react-navigation/native'),
    useFocusEffect: (effect: () => void | (() => void)) => useEffect(effect, [effect]),
  };
});

type Node = TestRenderer.ReactTestInstance;
const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
const NOW = '2026-12-12T00:00:00.000Z';
const conn = (id: string, overrides: Partial<AutomationConnection> = {}): AutomationConnection => ({
  id, name: `Hook ${id}`, provider: 'make', webhookUrl: `https://hook.eu1.make.com/${id}`, createdAt: NOW, updatedAt: NOW, ...overrides,
});
const store = {
  saveConnection: jest.fn(async (_input: unknown) => undefined),
  removeConnection: jest.fn(async (_id: string) => undefined),
  testConnection: jest.fn(async (_id: string) => ({ success: true, message: 'pong' })),
};
const defer = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
};

let view: TestRenderer.ReactTestRenderer | undefined;
let appListeners: Array<(state: string) => void>;
const all = (predicate: (props: Record<string, unknown>) => boolean) => view!.root.findAll(node => predicate(node.props));
const byId = (testID: string) => all(props => props.testID === testID && typeof props.onPress === 'function')[0];
const button = (title: string) => all(props => props.title === title && typeof props.onPress === 'function')[0];
const input = (label: string) => all(props => props.label === label && typeof props.onChangeText === 'function')[0];
const strings = () => view!.root.findAll(node => typeof node.props.children === 'string' || Array.isArray(node.props.children))
  .map(node => ([] as unknown[]).concat(node.props.children).filter(item => typeof item === 'string' || typeof item === 'number').join(''));
const settle = () => act(async () => { await new Promise<void>(resolve => setTimeout(() => resolve(), 0)); });
const press = async (node: Node) => { await act(async () => { await node.props.onPress(); }); await settle(); };
const type = async (node: Node, value: string) => { await act(async () => { node.props.onChangeText(value); }); };
async function render(element: React.ReactElement) {
  await act(async () => { view = TestRenderer.create(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>); });
  await settle();
}

beforeAll(async () => { await i18n.changeLanguage('en'); });
afterAll(async () => { await i18n.changeLanguage('vi'); });
beforeEach(() => {
  appListeners = [];
  mockOutbox.listeners = [];
  Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active', writable: true });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    const call = listener as (state: string) => void;
    appListeners.push(call);
    return { remove: () => { appListeners = appListeners.filter(item => item !== call); } };
  });
  useAppStore.setState({
    connections: [], quickTasks: [], reduceMotion: true, themeMode: 'dark', themeStyle: 'liquid', globalContrast: 'normal',
    storeHydrationStatus: 'ready', ...store,
  } as never);
});
afterEach(async () => {
  await act(async () => { view?.unmount(); });
  view = undefined;
  jest.clearAllMocks();
  jest.restoreAllMocks();
  jest.useRealTimers();
  mockQueue.mockImplementation(async () => []);
  mockHistory.mockImplementation(async () => []);
  mockSecurity.generateSecret.mockImplementation(async () => 'fresh-secret');
});

describe('ConnectionManager branches', () => {
  const sheet = () => all(props => props.subtitle === t('evesense.connections.subtitle') && 'visible' in props)[0];
  const pickProvider = (value: string) => act(async () => {
    all(props => Array.isArray(props.options) && typeof props.onChange === 'function'
      && (props.options as Array<{ value: string }>).some(option => option.value === 'gateway'))[0].props.onChange(value);
  });
  const field = (label: string) => input(t(label)).props.value;
  const mount = (connections: AutomationConnection[] = [], query?: string) => {
    useAppStore.setState({ connections });
    return render(<ConnectionManager query={query} />);
  };
  const health = (id: string) => all(props => props.testID === `connection-health-${id}`)[0]
    .findAll(node => typeof node.props.children === 'string').map(node => node.props.children as string);

  test('matchesConnection tolerates an unknown provider', () => {
    const odd = conn('x', { provider: 'mystery' as never, name: 'Ledger', webhookUrl: 'https://books.example.org/x' });
    expect(matchesConnection('ledger', odd)).toBe(true);
    expect(matchesConnection('make', odd)).toBe(false);
  });

  test('“Add connection” opens a blank Make form', async () => {
    await mount([conn('a')]);
    await press(button(t('evesense.connections.addConnection')));
    expect(sheet().props.visible).toBe(true);
    expect(sheet().props.title).toBe(t('evesense.connections.addConnection'));
    expect(field('evesense.connections.name')).toBe('');
    expect(field('evesense.connections.webhookUrl')).toBe('');
    expect(field('evesense.connections.authHeaderKey')).toBe('');
    await press(button(t('common.cancel')));
    expect(sheet().props.visible).toBe(false);
  });

  test('switching a blank form fills suggestions for every provider and sets up the gateway once', async () => {
    await mount([conn('a')]);
    await press(button(t('evesense.connections.addConnection')));
    await pickProvider('make');
    expect(field('evesense.connections.name')).toBe('Make.com Webhook');
    expect(field('evesense.connections.webhookUrl')).toBe('https://hook.eu1.make.com/');
    await pickProvider('zapier');
    expect(field('evesense.connections.name')).toBe('Zapier Catch Hook');
    expect(field('evesense.connections.webhookUrl')).toBe('https://hooks.zapier.com/hooks/catch/');
    mockSecurity.generateSecret.mockClear();
    mockSecurity.generateSecret.mockResolvedValueOnce('gateway-key');
    await pickProvider('gateway');
    await settle();
    expect(field('evesense.connections.name')).toBe('EveSense Gateway (Docker)');
    expect(field('evesense.connections.webhookUrl')).toBe('http://10.0.2.2:4000/v1/tasks/dispatch');
    expect(field('evesense.connections.authHeaderKey')).toBe('x-evesense-token');
    expect(field('evesense.connections.e2eeKey')).toBe('gateway-key');
    expect(all(props => props.testID === 'connection-multipart')).toHaveLength(0);
    await type(input(t('evesense.connections.authHeaderKey')), 'x-custom');
    await pickProvider('make');
    await pickProvider('gateway');
    await settle();
    expect(field('evesense.connections.authHeaderKey')).toBe('x-custom');
    expect(field('evesense.connections.e2eeKey')).toBe('gateway-key');
    expect(mockSecurity.generateSecret).toHaveBeenCalledTimes(1);
  });

  test('switching provider while editing keeps the saved name and URL', async () => {
    await mount([conn('a', { name: 'Books' })]);
    await press(byId('edit-connection-a'));
    await pickProvider('zapier');
    expect(field('evesense.connections.name')).toBe('Books');
    expect(field('evesense.connections.webhookUrl')).toBe('https://hook.eu1.make.com/a');
    expect(all(props => props.label === t('evesense.connections.e2eeKey'))).toHaveLength(0);
  });

  test('an http URL that cannot be parsed is invalid', async () => {
    await mount();
    await press(button('Make.com'));
    await type(input(t('evesense.connections.webhookUrl')), 'https://');
    await press(button(t('common.save')));
    expect(strings()).toContain(t('evesense.connections.urlInvalid'));
    expect(store.saveConnection).not.toHaveBeenCalled();
  });

  test('a phone-only destination saves without URL, signing secret or ping', async () => {
    await mount([conn('p', { provider: 'device', webhookUrl: '', name: 'This phone' })]);
    expect(strings()).toContain(t('evesense.connections.defaultDestination'));
    await press(byId('edit-connection-p'));
    expect(all(props => props.testID === 'connection-signing-secret')).toHaveLength(0);
    expect(all(props => props.testID === 'connection-multipart')).toHaveLength(0);
    await press(button(t('common.save')));
    expect(mockSecurity.saveConnectionSecrets).toHaveBeenCalledWith('p', { authHeaderValue: '', encryptionKey: '', signingSecret: '' });
    expect(store.saveConnection).toHaveBeenCalledWith(expect.objectContaining({ id: 'p', provider: 'device', authHeaderKey: undefined }));
    expect(store.testConnection).not.toHaveBeenCalled();
  });

  test('the ping after saving reports a thrown test as a plain error', async () => {
    store.testConnection.mockRejectedValueOnce(new Error('offline'));
    await mount();
    await press(button('Make.com'));
    await press(button(t('common.save')));
    expect(store.testConnection).toHaveBeenCalledTimes(1);
    expect(mockQueue.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  test('a form ping without a signing secret sends none, and shows a testing state meanwhile', async () => {
    mockSecurity.generateSecret.mockRejectedValue(new Error('cryptoUnavailable'));
    const ping = defer<{ success: boolean; message: string }>();
    mockPing.mockReturnValueOnce(ping.promise);
    await mount();
    await press(button('Make.com'));
    act(() => { button(t('evesense.connections.testPing')).props.onPress(); });
    const testing = button(t('evesense.connections.testing'));
    expect(testing.props.disabled).toBe(true);
    expect(mockPing).toHaveBeenCalledWith(expect.objectContaining({ signingSecret: undefined, authHeaderKey: undefined, authHeaderValue: undefined }));
    await act(async () => { ping.resolve({ success: false, message: 'HTTP 410' }); });
    expect(strings()).toContain('HTTP 410');
    expect(button(t('evesense.connections.testPing'))).toBeDefined();
  });

  test('confirming a delete with nothing selected does nothing', async () => {
    await mount([conn('a')]);
    const dialog = all(props => props.title === t('evesense.connections.deleteConfirm') && typeof props.onConfirm === 'function')[0];
    expect(dialog.props.visible).toBe(false);
    await act(async () => { await dialog.props.onConfirm(); });
    expect(store.removeConnection).not.toHaveBeenCalled();
    await press(byId('edit-connection-a'));
    await press(button(t('common.delete')));
    await act(async () => {
      all(props => props.title === t('evesense.connections.deleteConfirm') && typeof props.onCancel === 'function')[0].props.onCancel();
    });
    expect(all(props => props.title === t('evesense.connections.deleteConfirm') && 'visible' in props)[0].props.visible).toBe(false);
  });

  test('cards show the generic provider, an E2EE badge and a testing label', async () => {
    const pending = defer<{ success: boolean; message: string }>();
    store.testConnection.mockReturnValueOnce(pending.promise);
    await mount([conn('g', { provider: 'mystery' as never, encryptionEnabled: true, webhookUrl: 'https://gw.example.org/x' })]);
    const texts = strings();
    expect(texts).toContain('E2EE');
    expect(texts.some(value => value.endsWith(' · gw.example.org'))).toBe(true);
    act(() => { byId('test-connection-g').props.onPress(); });
    expect(byId('test-connection-g').props.title).toBe(t('evesense.connections.testing'));
    await act(async () => { pending.resolve({ success: true, message: 'ok' }); });
    expect(byId('test-connection-g').props.title).toBe(t('evesense.connections.testPing'));
  });

  test('health shows waiting items, the stored test message, or the generic state', async () => {
    mockQueue.mockImplementation(async () => [{ id: 'q1', taskId: 'none', status: 'pending' }, { id: 'q2', taskId: 'none', status: 'failed' }]);
    await mount([conn('a')]);
    expect(health('a')).toContain(t('evesense.connections.health.queued', { count: 2 }));
    await act(async () => { view!.unmount(); });
    mockQueue.mockImplementation(async () => []);
    mockHistory.mockImplementation(async () => [
      { destination: 'Hook c', timestamp: '2026-12-13T00:00:00.000Z', processingState: 'remote_error' },
    ]);
    await mount([
      conn('ok', { lastTestStatus: 'success', lastTestedAt: NOW, lastTestMessage: 'Reached Make' }),
      conn('bad', { lastTestStatus: 'failed', lastTestedAt: NOW, lastTestMessage: 'HTTP 500' }),
      conn('c', { lastTestStatus: 'success', lastTestedAt: NOW, lastTestMessage: 'Old success' }),
    ]);
    expect(health('ok')).toContain('Reached Make');
    expect(health('bad')).toContain('HTTP 500');
    expect(health('c')).toContain(t('evesense.connections.health.error'));
    expect(health('c')).not.toContain('Old success');
  });
});

describe('ConfigurationBackupPanel branches', () => {
  const onClose = jest.fn();
  const restore = jest.fn(async (_text: string) => undefined);
  const sheet = () => all(props => props.title === t('evesense.backup.title') && typeof props.onClose === 'function')[0];
  const dialog = () => all(props => props.title === t('evesense.backup.restoreTitle') && typeof props.onConfirm === 'function')[0];
  const backup = () => createConfigurationBackup({
    ...useAppStore.getState(),
    connections: [conn('m', { name: 'Books' }), conn('d', { provider: 'device', webhookUrl: '', name: 'Phone' })],
  });
  const mount = async () => {
    useAppStore.setState({ restoreConfiguration: restore } as never);
    await render(<ConfigurationBackupPanel visible onClose={onClose} />);
  };
  const importPassword = () => all(props => props.testID === 'backup-import-password' && typeof props.onChangeText === 'function')[0];
  const openImport = async (text: string) => {
    await press(byId('open-configuration-import'));
    await type(input(t('evesense.backup.pasteLabel')), text);
  };
  const ready = async () => {
    await act(async () => { all(props => props.testID === 'backup-sensitive-consent' && typeof props.onValueChange === 'function')[0].props.onValueChange(true); });
    await type(input(t('evesense.backup.passwordLabel')), 'correct horse');
  };

  beforeEach(() => { onClose.mockClear(); restore.mockClear(); });

  test('closing forgets the form and tells the parent', async () => {
    await mount();
    await type(input(t('evesense.backup.passwordLabel')), 'secret-pass');
    await act(async () => { sheet().props.onClose(); });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(input(t('evesense.backup.passwordLabel')).props.value).toBe('');
  });

  test('closing while an export runs is ignored, and a dismissed share says so', async () => {
    const shared = defer<{ action: string }>();
    jest.spyOn(Share, 'share').mockReturnValue(shared.promise as never);
    await mount(); await ready();
    act(() => { byId('export-configuration').props.onPress(); });
    await settle();
    await act(async () => { sheet().props.onClose(); });
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => { shared.resolve({ action: Share.dismissedAction }); });
    expect(strings()).toContain(t('evesense.backup.shareCancelled'));
  });

  test('an encrypted import needs its password, rejects a wrong one and previews with the right one', async () => {
    const encrypted = await encryptBackup(backup(), 'correct horse');
    await mount();
    await openImport(encrypted);
    expect(importPassword()).toBeDefined();
    expect(byId('inspect-configuration').props.disabled).toBe(true);
    await type(importPassword(), 'wrong horse');
    expect(byId('inspect-configuration').props.disabled).toBe(false);
    await press(byId('inspect-configuration'));
    expect(strings()).toContain(t('evesense.backup.wrongPassword'));
    expect(all(props => props.accessibilityRole === 'alert' && props.accessibilityLiveRegion === 'polite')).not.toHaveLength(0);
    await type(importPassword(), 'correct horse');
    await press(byId('inspect-configuration'));
    const preview = strings().join('\n');
    expect(preview).toContain(`Books · make · https://hook.eu1.make.com`);
    expect(preview).toContain(`Phone · device · ${t('evesense.router.localDestination')}`);
  });

  test('restoring moves migrated secrets into the store and cancel is ignored while busy', async () => {
    const migrated = [conn('m', { name: 'Books', authHeaderValue: '__vault__' })];
    mockSecurity.migrate.mockResolvedValueOnce({ changed: true, connections: migrated });
    const running = defer<undefined>();
    restore.mockReturnValueOnce(running.promise);
    await mount();
    await openImport(backup());
    await press(byId('inspect-configuration'));
    await press(byId('request-configuration-restore'));
    expect(dialog().props.visible).toBe(true);
    act(() => { dialog().props.onConfirm(); });
    await act(async () => { dialog().props.onCancel(); });
    expect(dialog().props.visible).toBe(true);
    await act(async () => { running.resolve(undefined); });
    await settle();
    expect(JSON.parse(restore.mock.calls[0][0]).configuration.connections.map((item: AutomationConnection) => item.name)).toEqual(['Books', 'Phone']);
    expect(useAppStore.getState().connections).toEqual(migrated);
    expect(strings()).toContain(t('evesense.backup.restored'));
    expect(dialog().props.visible).toBe(false);
  });

  test('a restore without a preview does nothing and cancel closes the dialog', async () => {
    await mount();
    await act(async () => { await dialog().props.onConfirm(); });
    expect(restore).not.toHaveBeenCalled();
    await openImport(backup());
    await press(byId('inspect-configuration'));
    await press(byId('request-configuration-restore'));
    await act(async () => { dialog().props.onCancel(); });
    expect(dialog().props.visible).toBe(false);
  });
});

describe('OnDeviceAiPanel branches', () => {
  const probe = jest.mocked(readDeviceAiSnapshot);
  const runtime = jest.mocked(readNativeRuntimeSnapshot);
  const snapshot = (overrides = {}) => ({
    platform: 'android' as const, deviceName: 'QA', totalMemoryBytes: 8 * GIB, availableMemoryBytes: 4 * GIB,
    freeDiskBytes: 16 * GIB, measuredAt: Date.now(), ...overrides,
  });
  const status = () => all(props => props.testID === 'local-ai-runtime-status')[0].props.children;

  beforeEach(() => {
    mockModelSection.props = undefined;
    probe.mockResolvedValue(snapshot());
    runtime.mockResolvedValue({ status: 'ready', version: '1.2.3', backendCount: 1 });
  });

  test('an installed model changes the runtime line', async () => {
    await render(<OnDeviceAiPanel />);
    expect(status()).toBe(t('evesense.localAi.runtimeLinked', { version: '1.2.3' }));
    await act(async () => { mockModelSection.props!.onInstalledChange(true); });
    expect(status()).toBe(t('evesense.localAi.runtimeLinkedWithModel', { version: '1.2.3' }));
  });

  test('a missing runtime result counts as unavailable', async () => {
    runtime.mockResolvedValue(undefined as never);
    await render(<OnDeviceAiPanel />);
    expect(status()).toBe(t('evesense.localAi.runtimeUnavailable'));
    expect(mockModelSection.props).toBeUndefined();
  });

  test('unknown measurements are labelled as needing a check', async () => {
    probe.mockResolvedValue(snapshot({ availableMemoryBytes: undefined }));
    await render(<OnDeviceAiPanel />);
    const memory = all(props => props.testID === 'device-ai-memory')[0];
    expect(memory.props.accessibilityLabel).toContain(t('evesense.localAi.unknown'));
    // A missing measurement shows the unknown label on the tile too, never "NaN GiB".
    expect(strings()).not.toContain('NaN GiB');
    const tileText = memory.findAll(node => typeof node.props.children === 'string').map(node => node.props.children);
    expect(tileText).toContain(t('evesense.localAi.unknown'));
  });

  test('returning to the foreground re-probes; other states do not', async () => {
    await render(<OnDeviceAiPanel />);
    expect(probe).toHaveBeenCalledTimes(1);
    await act(async () => { appListeners.forEach(listener => listener('background')); });
    expect(probe).toHaveBeenCalledTimes(1);
    await act(async () => { appListeners.forEach(listener => listener('active')); });
    expect(probe).toHaveBeenCalledTimes(2);
  });

  test('a stale probe result and a probe finishing after unmount are ignored', async () => {
    const first = defer<ReturnType<typeof snapshot>>();
    const late = defer<ReturnType<typeof snapshot>>();
    probe.mockReturnValueOnce(first.promise).mockResolvedValueOnce(snapshot({ totalMemoryBytes: 2 * GIB }));
    await render(<OnDeviceAiPanel />);
    await press(byId('recheck-local-ai'));
    const label = all(props => props.testID === 'device-ai-memory')[0].props.accessibilityLabel;
    expect(label).toContain('2.00 GiB');
    await act(async () => { first.resolve(snapshot({ totalMemoryBytes: 12 * GIB })); });
    expect(all(props => props.testID === 'device-ai-memory')[0].props.accessibilityLabel).toBe(label);
    probe.mockReturnValueOnce(late.promise);
    act(() => { byId('recheck-local-ai').props.onPress(); });
    await act(async () => { view!.unmount(); });
    view = undefined;
    await act(async () => { late.reject(new Error('gone')); });
    expect(probe).toHaveBeenCalledTimes(3);
  });

  test('a stale failure is ignored', async () => {
    const first = defer<ReturnType<typeof snapshot>>();
    probe.mockReturnValueOnce(first.promise);
    await render(<OnDeviceAiPanel />);
    await press(byId('recheck-local-ai'));
    await act(async () => { first.reject(new Error('old')); });
    expect(strings()).not.toContain(t('evesense.localAi.probeFailed'));
    expect(all(props => props.testID === 'device-ai-memory').length).toBeGreaterThan(0);
  });
});

describe('AdvancedSettingsScreen branches', () => {
  const navigation = (canGoBack: boolean) => ({ canGoBack: () => canGoBack, goBack: jest.fn() });
  const header = () => all(props => Boolean(props.header) && typeof (props.header as { onSearchChange?: unknown }).onSearchChange === 'function')[0]
    .props.header as { showBack: boolean; onBack?: () => void; onSearchToggle(next: boolean): void; onSearchChange(value: string): void; searchValue: string };
  const mount = async (canGoBack = false) => {
    const nav = navigation(canGoBack);
    await render(<AdvancedSettingsScreen navigation={nav as never} route={{ key: 'a', name: 'AdvancedSettings' } as never} />);
    return nav;
  };
  const search = async (value: string) => { await act(async () => { header().onSearchChange(value); }); };
  const has = (testID: string) => all(props => props.testID === testID).length > 0;
  const emptyAction = () => all(props => props.title === t('evesense.settings.noResults') && typeof props.onActionPress === 'function')[0];

  test('back is offered only when there is somewhere to go', async () => {
    await mount(false);
    expect(header()).toMatchObject({ showBack: false, onBack: undefined });
    await act(async () => { view!.unmount(); });
    const nav = await mount(true);
    expect(header().showBack).toBe(true);
    header().onBack!();
    expect(nav.goBack).toHaveBeenCalledTimes(1);
  });

  test('a search with no match shows an empty state whose action clears it', async () => {
    await mount();
    await search('zzqqxx');
    expect(emptyAction()).toBeDefined();
    expect(all(props => props.testID === 'toggle-extensions')).toHaveLength(0);
    await act(async () => { emptyAction().props.onActionPress(); });
    expect(header().searchValue).toBe('');
    expect(emptyAction()).toBeUndefined();
  });

  test('closing search clears the query; keeping it open does not', async () => {
    await mount();
    await act(async () => { header().onSearchToggle(true); });
    await search('zzqqxx');
    await act(async () => { header().onSearchToggle(true); });
    expect(header().searchValue).toBe('zzqqxx');
    await act(async () => { header().onSearchToggle(false); });
    expect(header().searchValue).toBe('');
  });

  test('a connection name alone shows the connections section', async () => {
    useAppStore.setState({ connections: [conn('k', { name: 'Kitchen printer' })] });
    await mount();
    await search('kitchen printer');
    expect(has('edit-connection-k')).toBe(true);
    expect(emptyAction()).toBeUndefined();
    expect(has('toggle-on-device-ai')).toBe(false);
  });

  test('a workflow-only search shows just the workflow row', async () => {
    await mount();
    await search('Bundled with the app');
    expect(has('toggle-workflows')).toBe(true);
    expect(has('toggle-on-device-ai')).toBe(false);
    expect(has('toggle-extensions')).toBe(false);
  });

  test('a module search lists the module directly instead of the collapsed row', async () => {
    await mount();
    await search('Shake for a quick action');
    expect(has('toggle-extensions')).toBe(false);
    expect(has('toggle-workflows')).toBe(false);
    expect(all(props => props.title === 'Shake for a quick action' && 'subtitle' in props)).not.toHaveLength(0);
  });

  test('large text moves a module badge under the complete description', async () => {
    const originalDimensions = Dimensions.get.bind(Dimensions);
    const dimensions = jest.spyOn(Dimensions, 'get').mockImplementation(key =>
      key === 'window' ? { ...originalDimensions(key), width: 400, fontScale: 1.3 } : originalDimensions(key),
    );
    try {
      await mount();
      await search('Shake for a quick action');

      const [row] = all(props => props.title === 'Shake for a quick action' && 'subtitle' in props);
      expect(row.props.trailing).toBeUndefined();
      expect(row.props.numberOfLinesTitle).toBe(0);
      expect(strings()).toContain(t('evesense.advanced.module.ext-shake-sensor.description'));
      expect(strings()).toContain(t('evesense.advanced.runtimeLocal'));
    } finally {
      dimensions.mockRestore();
    }
  });
});

describe('useOutboxAutoSync branches', () => {
  function Probe() { useOutboxAutoSync(); return null; }
  const mount = async () => { await act(async () => { view = TestRenderer.create(<Probe />); }); };
  const advance = async (ms: number) => { await act(async () => { jest.advanceTimersByTime(ms); }); };

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-12T10:00:00Z'));
    mockRunDue.mockResolvedValue({ nextDueAt: Date.now() + 5000 });
  });

  test('waits for the store to hydrate', async () => {
    useAppStore.setState({ storeHydrationStatus: 'loading' } as never);
    await mount();
    expect(mockRunDue).not.toHaveBeenCalled();
    await act(async () => { useAppStore.setState({ storeHydrationStatus: 'ready' }); });
    expect(mockRunDue).toHaveBeenCalledTimes(1);
  });

  test('runs again when the next item is due, never sooner than a second', async () => {
    mockRunDue.mockResolvedValueOnce({ nextDueAt: Date.now() - 60000 });
    await mount();
    expect(mockRunDue).toHaveBeenCalledTimes(1);
    await advance(999);
    expect(mockRunDue).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(mockRunDue).toHaveBeenCalledTimes(2);
  });

  test('backgrounding cancels the wake-up and foregrounding runs at once', async () => {
    await mount();
    await act(async () => { appListeners.forEach(listener => listener('background')); });
    await advance(10000);
    expect(mockRunDue).toHaveBeenCalledTimes(1);
    await act(async () => { appListeners.forEach(listener => listener('background')); });
    await act(async () => { appListeners.forEach(listener => listener('active')); });
    expect(mockRunDue).toHaveBeenCalledTimes(2);
  });

  test('a foreground run replaces a pending wake-up', async () => {
    await mount();
    await act(async () => { appListeners.forEach(listener => listener('active')); });
    expect(mockRunDue).toHaveBeenCalledTimes(2);
    await advance(5000);
    expect(mockRunDue).toHaveBeenCalledTimes(3);
  });

  test('outbox changes are debounced and a failed run schedules nothing', async () => {
    mockRunDue.mockRejectedValue(new Error('offline'));
    await mount();
    await act(async () => { mockOutbox.listeners.forEach(listener => listener()); mockOutbox.listeners.forEach(listener => listener()); });
    await advance(1499);
    expect(mockRunDue).toHaveBeenCalledTimes(1);
    await advance(1);
    expect(mockRunDue).toHaveBeenCalledTimes(2);
    await advance(60000);
    expect(mockRunDue).toHaveBeenCalledTimes(2);
  });

  test('unmount clears the wake-up and the debounce', async () => {
    await mount();
    await act(async () => { mockOutbox.listeners.forEach(listener => listener()); });
    await act(async () => { view!.unmount(); });
    view = undefined;
    await advance(60000);
    expect(mockRunDue).toHaveBeenCalledTimes(1);
    expect(appListeners).toHaveLength(0);
    expect(mockOutbox.listeners).toHaveLength(0);
  });
});
