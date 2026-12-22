import React from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { createConfigurationBackup } from '@/services/evesense/configurationBackup';
import { clearRouterKey, readRouterKey, routerKeyHint, saveRouterKey } from '@/services/ai/cloudRouter';
import { getNativeCrypto } from '@/services/security/nativeCrypto';
import { CloudRouterPanel } from '@/screens/EveSenseSettings/components/CloudRouterPanel/CloudRouterPanel';

const fs: { readdirSync(dir: string): string[]; readFileSync(file: string, encoding: 'utf8'): string } = require('fs');
const path: { join(...parts: string[]): string } = require('path');
const SECRET = 'sk-proj-secret-value-9876';
let view: TestRenderer.ReactTestRenderer;
const find = (id: string) => view.root.findAll(node => node.props.testID === id);
const press = async (id: string) => {
  await act(async () => { await find(id).find(node => typeof node.props.onPress === 'function')!.props.onPress(); });
};
const text = () => JSON.stringify(view.toJSON());

beforeEach(async () => {
  await i18n.changeLanguage('vi');
  useAppStore.setState({ storeHydrationStatus: 'ready', cloudRouterEnabled: false });
  await clearRouterKey();
});
afterEach(async () => {
  await act(async () => view?.unmount());
  await clearRouterKey();
  jest.restoreAllMocks();
});

test('the key is kept in the vault only: not in the app store, its persisted state, AsyncStorage or a backup', async () => {
  await saveRouterKey(`  ${SECRET}  `);
  expect(await getNativeCrypto()!.vaultGet('openai.routerKey')).toBe(SECRET);
  expect(await readRouterKey()).toBe(SECRET);
  useAppStore.getState().setCloudRouterEnabled(true);
  const state = useAppStore.getState();
  expect(JSON.stringify(state)).not.toContain(SECRET);
  const persisted = useAppStore.persist.getOptions().partialize!(state);
  expect(persisted).toMatchObject({ cloudRouterEnabled: true });
  expect(JSON.stringify(persisted)).not.toContain(SECRET);
  const keys = await AsyncStorage.getAllKeys();
  const stored = await Promise.all(keys.map(key => AsyncStorage.getItem(key)));
  expect(JSON.stringify(stored)).not.toContain(SECRET);
  const backup = createConfigurationBackup(state);
  expect(backup).not.toContain(SECRET);
  expect(backup).not.toContain('cloudRouter');
  expect(routerKeyHint(SECRET)).toBe('••••9876');
  await clearRouterKey();
  expect(await readRouterKey()).toBeUndefined();
});

test('settings: save shows only the last 4 characters, check reports ok / invalid / offline, remove clears it', async () => {
  const fetchMock = jest.spyOn(globalThis, 'fetch');
  await act(async () => { view = TestRenderer.create(<CloudRouterPanel />); });
  expect(text()).toContain(i18n.t('evesense.cloudRouter.noKey'));
  expect(text()).toContain(i18n.t('evesense.cloudRouter.whatSent'));
  expect(text()).toContain(i18n.t('evesense.cloudRouter.whenUsed'));
  const input = find('cloud-router-key').find(node => typeof node.props.onChangeText === 'function')!;
  expect(input.props.secureTextEntry).toBe(true);
  await act(async () => { input.props.onChangeText(SECRET); });
  await press('cloud-router-save-key');
  expect(await readRouterKey()).toBe(SECRET);
  expect(text()).toContain('••••9876');
  expect(text()).not.toContain(SECRET);

  fetchMock.mockResolvedValueOnce({ ok: true, status: 200 } as Response);
  await press('cloud-router-check-key');
  expect(fetchMock).toHaveBeenLastCalledWith('https://api.openai.com/v1/models/gpt-4o-mini', expect.objectContaining({ method: 'GET' }));
  expect(text()).toContain(i18n.t('evesense.cloudRouter.check.ok'));
  fetchMock.mockResolvedValueOnce({ ok: false, status: 401 } as Response);
  await press('cloud-router-check-key');
  expect(text()).toContain(i18n.t('evesense.cloudRouter.check.invalid_key'));
  fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
  await press('cloud-router-check-key');
  expect(text()).toContain(i18n.t('evesense.cloudRouter.check.network'));

  await act(async () => { find('cloud-router-enabled').find(node => typeof node.props.onValueChange === 'function')!.props.onValueChange(true); });
  expect(useAppStore.getState().cloudRouterEnabled).toBe(true);
  await press('cloud-router-clear-key');
  expect(await readRouterKey()).toBeUndefined();
  expect(text()).toContain(i18n.t('evesense.cloudRouter.noKey'));
});

test('router code never dispatches a capture', () => {
  const root = path.join((globalThis as unknown as { process: { cwd(): string } }).process.cwd(), 'src');
  const files = [
    ...fs.readdirSync(path.join(root, 'services/ai/cloudRouter')).map(name => path.join(root, 'services/ai/cloudRouter', name)),
    path.join(root, 'screens/EveSenseHome/components/MultimodalDialogueSheet/useCloudRouter.ts'),
    path.join(root, 'screens/EveSenseHome/components/MultimodalDialogueSheet/cloudRouterTasks.ts'),
  ];
  for (const file of files) expect(fs.readFileSync(file, 'utf8')).not.toMatch(/dispatch|onConfirmDispatch|sendCapture/i);
});
