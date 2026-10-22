import AsyncStorage from '@react-native-async-storage/async-storage';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { useAppStore } from '@/hooks/useAppStore';
import { parseStoredQuickTasks } from '@/utils/evesense';
import type { EveSenseTemplateId } from '@/types/evesense';

const storageKey = '@app/unified_store';
const settings = (
  name: string,
  templateId: EveSenseTemplateId = 'expense',
) => ({
  templateId,
  settings: {
    ...EVE_SENSE_TEMPLATES.find(template => template.id === templateId)!
      .defaults,
    name,
  },
});

beforeEach(async () => {
  jest.restoreAllMocks();
  await useAppStore.persist.rehydrate();
  await useAppStore.setState({ quickTasks: [], storeHydrationStatus: 'ready' });
});

test('installs the same template independently and restores edits, pins and order from storage', async () => {
  const first = await useAppStore
    .getState()
    .saveQuickTask(settings('Personal'));
  const second = await useAppStore.getState().saveQuickTask(settings('Work'));
  expect(first).not.toBe(second);
  const created = useAppStore.getState().quickTasks[0].createdAt;
  await useAppStore
    .getState()
    .saveQuickTask({ ...settings('  Updated  '), taskId: first });
  await useAppStore.getState().moveQuickTask(second, -1);
  await useAppStore.getState().setQuickTaskPinned(first, false);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().quickTasks.map(task => task.id)).toEqual([
    second,
    first,
  ]);
  expect(useAppStore.getState().quickTasks[1]).toMatchObject({
    name: 'Updated',
    pinned: false,
    createdAt: created,
  });
  expect(useAppStore.getState().quickTasks[0].name).toBe('Work');
});

test('migrates base version 0 preferences without inventing tasks or losing existing settings', async () => {
  await AsyncStorage.setItem(
    storageKey,
    JSON.stringify({
      version: 0,
      state: { themeMode: 'dark', language: 'en', counter: 7 },
    }),
  );
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({
    themeMode: 'dark',
    language: 'en',
    counter: 7,
    quickTasks: [],
    storeHydrationStatus: 'ready',
  });
  expect(typeof useAppStore.getState().saveQuickTask).toBe('function');
  expect(JSON.parse((await AsyncStorage.getItem(storageKey))!).version).toBe(1);
});

test('rejects invalid names, incompatible template settings and mismatched edits before writing', async () => {
  const writes = jest.mocked(AsyncStorage.setItem).mock.calls.length;
  await expect(
    useAppStore.getState().saveQuickTask(settings('   ')),
  ).rejects.toMatchObject({ code: 'invalidSettings' });
  const calendar = settings('Meeting', 'calendar');
  await expect(
    useAppStore.getState().saveQuickTask({
      ...calendar,
      settings: { ...calendar.settings, reviewBeforeRun: false },
    }),
  ).rejects.toMatchObject({ code: 'invalidSettings' });
  expect(jest.mocked(AsyncStorage.setItem).mock.calls).toHaveLength(writes);
  const id = await useAppStore.getState().saveQuickTask(settings('Receipt'));
  await expect(
    useAppStore.getState().saveQuickTask({ ...calendar, taskId: id }),
  ).rejects.toMatchObject({ code: 'notFound' });
});

test('does not confirm a mutation before AsyncStorage finishes writing', async () => {
  let releaseWrite!: () => void;
  jest.mocked(AsyncStorage.setItem).mockImplementationOnce(
    () =>
      new Promise<void>(resolve => {
        releaseWrite = resolve;
      }),
  );
  let confirmed = false;
  const operation = useAppStore
    .getState()
    .saveQuickTask(settings('Delayed'))
    .then(() => {
      confirmed = true;
    });
  await Promise.resolve();
  await Promise.resolve();
  expect(confirmed).toBe(false);
  releaseWrite();
  await operation;
  expect(confirmed).toBe(true);
});

test('rolls back a failed write and serializes the following mutation without losing it', async () => {
  jest
    .mocked(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('Disk full'));
  const failed = useAppStore.getState().saveQuickTask(settings('Not saved'));
  const next = useAppStore.getState().saveQuickTask(settings('Saved'));
  const results = await Promise.allSettled([failed, next]);
  expect(results[0]).toMatchObject({
    status: 'rejected',
    reason: { code: 'storageUnavailable' },
  });
  expect(results[1].status).toBe('fulfilled');
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().quickTasks.map(task => task.name)).toEqual([
    'Saved',
  ]);
});

test('moves tasks within their pinned group and removes only the selected configuration', async () => {
  const first = await useAppStore.getState().saveQuickTask(settings('First'));
  const other = await useAppStore.getState().saveQuickTask(settings('Other'));
  const last = await useAppStore.getState().saveQuickTask(settings('Last'));
  await useAppStore.getState().setQuickTaskPinned(other, false);
  await useAppStore.getState().moveQuickTask(last, -1);
  expect(useAppStore.getState().quickTasks.map(task => task.id)).toEqual([
    last,
    other,
    first,
  ]);
  await useAppStore.getState().removeQuickTask(other);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().quickTasks.map(task => task.id)).toEqual([
    last,
    first,
  ]);
});

test('keeps malformed persisted data intact and blocks changes until hydration succeeds', async () => {
  const raw = JSON.stringify({
    version: 1,
    state: { quickTasks: [{ id: 'broken' }] },
  });
  await AsyncStorage.setItem(storageKey, raw);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().storeHydrationStatus).toBe('error');
  await expect(
    useAppStore.getState().saveQuickTask(settings('New')),
  ).rejects.toMatchObject({ code: 'storageUnavailable' });
  expect(await AsyncStorage.getItem(storageKey)).toBe(raw);
  // Restore valid storage for the next test without editing through a failed hydrate.
  await AsyncStorage.removeItem(storageKey);
});

test('never persists hydration state or credentials supplied outside the configuration schema', async () => {
  const extraSettings = {
    ...settings('Receipt').settings,
    secret: 'must-not-persist',
  };
  await useAppStore.getState().saveQuickTask({
    ...settings('Receipt'),
    settings: extraSettings,
  });
  const raw = (await AsyncStorage.getItem(storageKey))!;
  expect(raw).not.toContain('must-not-persist');
  expect(raw).not.toContain('storeHydrationStatus');
  const task = useAppStore.getState().quickTasks[0];
  expect(() => parseStoredQuickTasks([task, task])).toThrow();
});

test('a read failure does not write defaults over saved tasks and can be retried', async () => {
  await useAppStore.getState().saveQuickTask(settings('Keep this'));
  const raw = await AsyncStorage.getItem(storageKey);
  const writeCount = jest.mocked(AsyncStorage.setItem).mock.calls.length;
  jest
    .mocked(AsyncStorage.getItem)
    .mockRejectedValueOnce(new Error('Storage unavailable'));
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().storeHydrationStatus).toBe('error');
  expect(jest.mocked(AsyncStorage.setItem).mock.calls).toHaveLength(writeCount);
  expect(await AsyncStorage.getItem(storageKey)).toBe(raw);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().storeHydrationStatus).toBe('ready');
  expect(useAppStore.getState().quickTasks[0].name).toBe('Keep this');
});
