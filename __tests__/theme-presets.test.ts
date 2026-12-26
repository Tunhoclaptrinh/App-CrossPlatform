import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '@/hooks/useAppStore';
import { defaultThemePreset, eveSenseThemePreset } from '@/themes/presets';
import { resolveThemeColors } from '@/themes/core/resolveThemeColors';
import { Colors } from '@/constants/colors';

beforeEach(async () => {
  jest.restoreAllMocks();
  await AsyncStorage.clear();
  useAppStore.getState().applyThemePreset('default');
  useAppStore.getState().setLanguage('vi');
  useAppStore.getState().reset();
});
afterEach(() => jest.restoreAllMocks());

test('original base defaults retain the pre-EveSense light/glass/Aurora appearance', () => {
  expect(defaultThemePreset).toMatchObject({
    themeMode: 'light', themeStyle: 'apple-glass', meshVariant: 'aurora', radiusPreset: 'standard',
  });
  expect(useAppStore.getState()).toMatchObject({ themePreset: 'default', ...defaultThemePreset });
});

test('applying EveSense appearance clears previous overrides and preserves non-theme state', () => {
  const store = useAppStore.getState();
  store.setLanguage('en');
  store.increment();
  store.setHeaderTitleColor('#123456');
  store.setCustomCardRadius(70);
  store.applyThemePreset('evesense');
  expect(useAppStore.getState()).toMatchObject({
    ...eveSenseThemePreset, themePreset: 'evesense', language: 'en', counter: 1,
    headerTitleColor: undefined, customCardRadius: undefined,
  });
  expect(Object.keys(eveSenseThemePreset)).not.toContain('connections');
  expect(Object.keys(eveSenseThemePreset)).not.toContain('quickTasks');
});

test('reset restores the selected preset after custom controls change it', () => {
  const store = useAppStore.getState();
  store.applyThemePreset('evesense');
  store.setThemeMode('light');
  store.setThemeStyle('default');
  store.resetThemeSettings();
  expect(useAppStore.getState()).toMatchObject({ themeMode: 'dark', themeStyle: 'liquid' });
  store.applyThemePreset('default');
  store.setMeshVariant('minimal');
  store.resetThemeSettings();
  expect(useAppStore.getState().meshVariant).toBe('aurora');
});

test('both presets use one color resolver and retain opaque flat colors', () => {
  expect(resolveThemeColors(false, 'blue', 'default').background).toBe(Colors.light.background);
  expect(resolveThemeColors(true, 'blue', 'default').background).toBe(Colors.dark.background);
  expect(resolveThemeColors(false, 'blue', 'apple-glass').background).toBe('transparent');
  expect(resolveThemeColors(true, 'blue', 'liquid').background).toBe('transparent');
});

test('persisted custom preferences hydrate without importing product state or authenticating a user', async () => {
  await AsyncStorage.setItem('@universal-base/store-v1', JSON.stringify({
    version: 1, state: {
      themePreset: 'evesense', themeMode: 'light', accentColor: 'rose', language: 'en',
      counter: 4, user: { id: 'cached-user' }, connections: [{ id: 'product-only' }],
    },
  }));
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({
    themePreset: 'evesense', themeMode: 'light', accentColor: 'rose', language: 'en',
    counter: 4, user: null, storeHydrationStatus: 'ready',
  });
  expect(useAppStore.getState()).not.toHaveProperty('connections');
});

test('a hydration read error reports failure without overwriting the saved store', async () => {
  jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('read failed'));
  const write = jest.spyOn(AsyncStorage, 'setItem');
  write.mockClear();
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().storeHydrationStatus).toBe('error');
  expect(write).not.toHaveBeenCalled();
});

test('an unknown stored preset falls back to the original base', async () => {
  await AsyncStorage.setItem('@universal-base/store-v1', JSON.stringify({
    version: 1, state: { themePreset: 'missing' },
  }));
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({
    themePreset: 'default', themeMode: 'light', themeStyle: 'apple-glass',
  });
});
