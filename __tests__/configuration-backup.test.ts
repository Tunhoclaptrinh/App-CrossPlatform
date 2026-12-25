import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '@/hooks/useAppStore';
import { createConfigurationBackup, MAX_BACKUP_LENGTH, parseConfigurationBackup } from '@/services/evesense/configurationBackup';

const initial = useAppStore.getState();
const storageKey = '@app/unified_store';
beforeEach(async () => {
  jest.restoreAllMocks();
  await useAppStore.persist.rehydrate();
  await useAppStore.setState({ ...initial, storeHydrationStatus: 'ready', connections: [], quickTasks: [] });
});
const backup = () => createConfigurationBackup(useAppStore.getState());

test('exports only configuration and excludes sessions, captured content and stale ping results', async () => {
  await useAppStore.getState().saveConnection({ id: 'private', name: 'Make', provider: 'make', webhookUrl: 'https://example.com/hook', authHeaderValue: 'private-token' });
  await useAppStore.setState({
    connections: useAppStore.getState().connections.map(c => ({
      ...c,
      lastTestStatus: 'success',
      lastTestMessage: 'stale result',
      accountOwner: { issuer: 'https://gateway.example.com', email: 'owner@gmail.com' },
    })),
  });
  const exported = backup();
  expect(exported).toContain('private-token');
  for (const field of ['assistantMessages', 'user', 'counter', 'securityConfig', 'lastTestStatus', 'accountOwner', 'owner@gmail.com', 'stale result']) {
    expect(exported).not.toContain(`"${field}"`);
  }
  expect(exported).not.toContain('owner@gmail.com');
  expect(exported).not.toContain('stale result');
});

test('restores linked tasks, connection secrets and all appearance preferences across rehydration', async () => {
  const store = useAppStore.getState();
  const id = await store.saveConnection({ id: 'conn-original', name: 'Original', provider: 'make', webhookUrl: 'https://example.com/hook', authHeaderValue: 'keep-private' });
  await store.saveQuickTask({ templateId: 'expense', settings: { name: 'My expense', pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, connectionId: id } });
  await useAppStore.setState({ fontScale: 'small', globalControlSize: 'sm', headerSize: 'sm', globalContrast: 'high', globalShadow: 'lg', globalControlVariant: 'outline', headerBgColor: undefined });
  const original = backup();
  await useAppStore.setState({ connections: [], quickTasks: [], fontScale: 'large', globalControlSize: 'lg', headerBgColor: '#ff0000' });
  await store.restoreConfiguration(original);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({ fontScale: 'small', globalControlSize: 'sm', headerSize: 'sm', globalContrast: 'high', globalShadow: 'lg', globalControlVariant: 'outline', headerBgColor: undefined });
  expect(useAppStore.getState().quickTasks[0].connectionId).toBe(id);
  expect(useAppStore.getState().connections[0].authHeaderValue).toBe('keep-private');
  expect(typeof useAppStore.getState().saveQuickTask).toBe('function');
});

test.each(['future', 'duplicate', 'dangling', 'header', 'url', 'mode', 'color'])(
  'rejects %s backup without writing or changing current configuration', async kind => {
    const document = JSON.parse(backup());
    const conn = { id: 'c', name: 'test', provider: 'make', webhookUrl: 'https://example.com/hook', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    if (kind === 'future') document.version = 99;
    if (kind === 'duplicate') document.configuration.connections = [conn, conn];
    if (kind === 'dangling') document.configuration.quickTasks = [{ id: 't', name: 'test', templateId: 'expense', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, connectionId: 'missing', createdAt: conn.createdAt, updatedAt: conn.updatedAt }];
    if (kind === 'header') document.configuration.connections = [{ ...conn, authHeaderValue: 'secret\r\nx-extra: injected' }];
    if (kind === 'url') document.configuration.connections = [{ ...conn, webhookUrl: 'file:///private' }];
    if (kind === 'mode') document.configuration.routingMode = 'unsupported';
    if (kind === 'color') document.configuration.headerBgColor = 'not-a-color';
    const writes = jest.mocked(AsyncStorage.setItem).mock.calls.length;
    const previous = useAppStore.getState();
    await expect(previous.restoreConfiguration(JSON.stringify(document))).rejects.toThrow();
    expect(useAppStore.getState()).toBe(previous);
    expect(jest.mocked(AsyncStorage.setItem).mock.calls).toHaveLength(writes);
  },
);

test('rolls all restored settings back after a write failure and preserves stored backup data', async () => {
  const target = JSON.parse(backup());
  target.configuration.fontScale = 'large'; target.configuration.globalContrast = 'high';
  target.configuration.connections = [{ id: 'new', name: 'new', provider: 'make', webhookUrl: 'https://example.com/new', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }];
  const before = parseConfigurationBackup(backup()).configuration;
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk full'));
  await expect(useAppStore.getState().restoreConfiguration(JSON.stringify(target))).rejects.toMatchObject({ code: 'storageUnavailable' });
  expect(parseConfigurationBackup(backup()).configuration).toEqual(before);
  expect(JSON.parse((await AsyncStorage.getItem(storageKey))!).state.fontScale).toBe(before.fontScale);
});

test('blocks restore during hydration failure and bounds oversized/unparseable input', async () => {
  const valid = backup();
  await useAppStore.setState({ storeHydrationStatus: 'error' });
  await expect(useAppStore.getState().restoreConfiguration(valid)).rejects.toMatchObject({ code: 'storageUnavailable' });
  expect(() => parseConfigurationBackup('x'.repeat(MAX_BACKUP_LENGTH + 1))).toThrow();
  expect(() => parseConfigurationBackup('{broken')).toThrow();
});

test('keeps changes queued after a restore instead of losing the newer task', async () => {
  const original = backup();
  await Promise.all([
    useAppStore.getState().restoreConfiguration(original),
    useAppStore.getState().saveConnection({ id: 'newer', name: 'Newer', provider: 'make', webhookUrl: 'https://example.com/newer' }),
  ]);
  expect(useAppStore.getState().connections.map(c => c.id)).toEqual(['newer']);
});
