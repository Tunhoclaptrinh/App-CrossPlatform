import { Platform } from 'react-native';
import { bundledWorkflowCatalog } from '@/services/evesense/workflows/catalog';
import { blueprintFile, saveBlueprint } from '@/services/evesense/workflows/blueprints';

const mockWrite = jest.fn(async () => undefined);
const mockCopy = jest.fn(async () => undefined);
jest.mock('react-native-file-access', () => ({
  Dirs: { CacheDir: '/cache' },
  FileSystem: {
    writeFile: (...args: unknown[]) => mockWrite(...(args as [])),
    cpExternal: (...args: unknown[]) => mockCopy(...(args as [])),
    unlink: jest.fn(async () => undefined),
  },
}));

test('every workflow with a file carries that file in the app', () => {
  const withFile = bundledWorkflowCatalog().workflows.filter(item => item.artifact);
  expect(withFile.length).toBeGreaterThan(0);
  for (const item of withFile) {
    const blueprint = blueprintFile(item.id);
    expect(item.artifact!.path.endsWith(`/${blueprint.file}`)).toBe(true);
    expect(() => JSON.parse(blueprint.text)).not.toThrow();
  }
});

test('saving puts the file in Downloads and reports a refusal', async () => {
  Platform.OS = 'android';
  await expect(saveBlueprint('ai-split-bill')).resolves.toBe('done');
  expect(mockCopy).toHaveBeenCalledWith('/cache/evesense_ai_split_bill.json', 'evesense_ai_split_bill.json', 'downloads');
  mockCopy.mockRejectedValueOnce(new Error('denied'));
  await expect(saveBlueprint('ai-split-bill')).resolves.toBe('failed');
  await expect(saveBlueprint('local-journal')).resolves.toBe('failed');
});
