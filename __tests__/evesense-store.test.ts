import AsyncStorage from '@react-native-async-storage/async-storage';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { useAppStore } from '@/hooks/useAppStore';
import { parseStoredQuickTasks } from '@/utils/evesense';
import type { EveSenseTemplateId } from '@/types/evesense';
import type { EvidenceArchiveEntry } from '@/types/evesense';
import { createConfigurationBackup } from '@/services/evesense/configurationBackup';

const storageKey = '@app/unified_store';
const archiveEntry: EvidenceArchiveEntry = {
  id: 'session-12345678', revisionId: 'rev-12345678', eventId: 'qa-event', title: 'Private content title',
  createdAt: '2026-11-05T03:00:00.000Z', updatedAt: '2026-11-05T03:00:00.000Z',
  status: 'cloud_pending', bytes: 1024, fileCount: 1,
};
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
  await useAppStore.setState({ quickTasks: [], evidenceArchiveEntries: [], storeHydrationStatus: 'ready' });
});

test('version 1 migrates to 2 preserving linked tasks, connections and display settings', async () => {
  const id = await useAppStore.getState().saveQuickTask(settings('Legacy task'));
  const previous = useAppStore.getState().quickTasks;
  await AsyncStorage.setItem(storageKey, JSON.stringify({ version: 1, state: {
    quickTasks: previous, connections: [], themeMode: 'dark', language: 'vi',
    fontScale: 'small', globalControlSize: 'sm', headerSize: 'sm',
  } }));
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState()).toMatchObject({ themeMode: 'dark', fontScale: 'small', globalControlSize: 'sm', headerSize: 'sm', evidenceArchiveEntries: [] });
  expect(useAppStore.getState().quickTasks[0]).toMatchObject({ id, name: 'Legacy task' });
  expect(useAppStore.getState().quickTasks[0].archive).toBeUndefined();
  expect(JSON.parse((await AsyncStorage.getItem(storageKey))!).version).toBe(2);
});

test('installs on the old default surface move to Liquid once, later choices are kept', async () => {
  await AsyncStorage.setItem(storageKey, JSON.stringify({ version: 2, state: { themeStyle: 'apple-glass' } }));
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().themeStyle).toBe('liquid');
  await useAppStore.setState({ themeStyle: 'apple-glass' });
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().themeStyle).toBe('apple-glass');
});

test('all four new templates install with archive OFF, both suggested and explicit review', async () => {
  for (const id of ['expense_evidence', 'conversation_journal', 'document_archive', 'field_report'] as const) {
    await useAppStore.getState().saveQuickTask(settings(id, id));
  }
  expect(useAppStore.getState().quickTasks).toHaveLength(4);
  for (const task of useAppStore.getState().quickTasks) {
    expect(task.archive).toMatchObject({ enabled: false, destination: 'both' });
    expect(task.reviewBeforeRun).toBe(true);
  }
});

test('archive metadata survives rehydration and rolls back failed persistence', async () => {
  await useAppStore.getState().replaceEvidenceArchiveEntries([archiveEntry]);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().evidenceArchiveEntries).toEqual([archiveEntry]);
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('full'));
  await expect(useAppStore.getState().replaceEvidenceArchiveEntries([])).rejects.toMatchObject({ code: 'storageUnavailable' });
  expect(useAppStore.getState().evidenceArchiveEntries).toEqual([archiveEntry]);
  await useAppStore.persist.rehydrate();
  expect(useAppStore.getState().evidenceArchiveEntries).toEqual([archiveEntry]);
});

test('configuration backup keeps archive settings but excludes session metadata and body', async () => {
  const preset = settings('Evidence', 'expense_evidence');
  await useAppStore.getState().saveQuickTask({ ...preset, settings: { ...preset.settings, archive: { ...preset.settings.archive!, enabled: true } } });
  await useAppStore.getState().replaceEvidenceArchiveEntries([archiveEntry]);
  const backup = createConfigurationBackup(useAppStore.getState());
  expect(backup).toContain('expense-evidence-v1');
  expect(backup).not.toContain('evidenceArchiveEntries');
  expect(backup).not.toContain('Private content title');
});

test('invalid metadata paths and future store versions are rejected without data loss', async () => {
  await useAppStore.getState().replaceEvidenceArchiveEntries([archiveEntry]);
  await expect(useAppStore.getState().replaceEvidenceArchiveEntries([{ ...archiveEntry, revisionId: '../other' }])).rejects.toThrow();
  expect(useAppStore.getState().evidenceArchiveEntries).toEqual([archiveEntry]);
  const migrate = useAppStore.persist.getOptions().migrate!;
  await expect(Promise.resolve().then(() => migrate({}, 3))).rejects.toMatchObject({ code: 'storageUnavailable' });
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
  expect(JSON.parse((await AsyncStorage.getItem(storageKey))!).version).toBe(2);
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
