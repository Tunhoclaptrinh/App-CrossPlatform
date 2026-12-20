import AsyncStorage from '@react-native-async-storage/async-storage';
import { customTemplates, pickTemplateFile, type CustomTemplate } from '@/services/evesense/workflows/customTemplates';
import { MAX_TEMPLATE_CHARS } from '@/services/evesense/workflows/sanitizeBlueprint';
import { pickBannerPhoto, removeBannerPhoto } from '@/screens/EveSenseShared/appearance/bannerPhoto';

let mockIdCounter = 0;
function mockId(n: number) {
  return `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
}
jest.mock('@/utils/id', () => ({ generateId: () => mockId(++mockIdCounter) }));
const ID1 = mockId(1);

const mockFs = {
  exists: jest.fn(),
  unlink: jest.fn(),
  readFile: jest.fn(),
  cp: jest.fn(),
};
jest.mock('react-native-file-access', () => ({
  Dirs: { DocumentDir: '/data/docs', CacheDir: '/data/cache' },
  FileSystem: {
    exists: (...args: unknown[]) => mockFs.exists(...args),
    unlink: (...args: unknown[]) => mockFs.unlink(...args),
    readFile: (...args: unknown[]) => mockFs.readFile(...args),
    cp: (...args: unknown[]) => mockFs.cp(...args),
  },
}));

const mockPicker = {
  pick: jest.fn(),
  keepLocalCopy: jest.fn(),
  types: { json: 'application/json', plainText: 'text/plain' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: (error: unknown) =>
    Boolean(error && typeof (error as { code?: unknown }).code === 'string'),
};
jest.mock('@react-native-documents/picker', () => ({
  pick: (...args: unknown[]) => mockPicker.pick(...args),
  keepLocalCopy: (...args: unknown[]) => mockPicker.keepLocalCopy(...args),
  types: { json: 'application/json', plainText: 'text/plain' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: (error: unknown) => mockPicker.isErrorWithCode(error),
}));

const mockImagePicker = { launchImageLibrary: jest.fn() };
jest.mock('react-native-image-picker', () => ({
  launchImageLibrary: (...args: unknown[]) => mockImagePicker.launchImageLibrary(...args),
}));

const KEY = '@evesense_custom_templates_v1';
const SIMPLE = '{"flow": [{"module": "json:ParseJSON"}]}';
const NAMED = JSON.stringify({ name: 'Receipt flow', flow: [{ module: 'json:ParseJSON' }] });

const entry = (id: string): CustomTemplate => ({
  id,
  name: id,
  provider: 'make',
  text: '{}',
  removed: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
});
const seed = (value: unknown) => AsyncStorage.setItem(KEY, typeof value === 'string' ? value : JSON.stringify(value));

beforeEach(async () => {
  mockIdCounter = 0;
  Object.values(mockFs).forEach(fn => fn.mockReset());
  mockPicker.pick.mockReset();
  mockPicker.keepLocalCopy.mockReset();
  mockImagePicker.launchImageLibrary.mockReset();
  await AsyncStorage.clear();
  (AsyncStorage.setItem as jest.Mock).mockClear();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('customTemplates.list', () => {
  it('is empty when nothing is stored', async () => {
    await expect(customTemplates.list()).resolves.toEqual([]);
  });

  it('is empty for corrupt JSON', async () => {
    await seed('{not json');
    await expect(customTemplates.list()).resolves.toEqual([]);
  });

  it('is empty when the stored value is not an array', async () => {
    await seed({ id: 'a', text: 'x' });
    await expect(customTemplates.list()).resolves.toEqual([]);
  });

  it('drops entries without a string id or text', async () => {
    await seed([entry('ok'), null, 5, { id: 1, text: 'x' }, { id: 'no-text' }, { id: 'n', text: null }, entry('ok2')]);
    const list = await customTemplates.list();
    expect(list.map(item => item.id)).toEqual(['ok', 'ok2']);
  });
});

describe('customTemplates.add', () => {
  it('stores the sanitised entry with generated id and timestamp', async () => {
    jest.useFakeTimers({ now: new Date('2026-05-06T07:08:09.000Z'), doNotFake: ['nextTick', 'setImmediate'] });
    const added = await customTemplates.add(NAMED, 'Fallback');
    expect(added).toMatchObject({ id: ID1, name: 'Receipt flow', provider: 'make', removed: 0, createdAt: '2026-05-06T07:08:09.000Z' });
    expect(JSON.parse(added.text)).toEqual(JSON.parse(NAMED));
    expect(JSON.parse((await AsyncStorage.getItem(KEY)) as string)).toEqual([added]);
  });

  it('uses the fallback name when the template has none', async () => {
    await expect(customTemplates.add(SIMPLE, 'Imported 1')).resolves.toMatchObject({ name: 'Imported 1' });
  });

  it('rejects an invalid template without writing', async () => {
    await expect(customTemplates.add('not json', 'x')).rejects.toThrow('invalidTemplate');
    expect(AsyncStorage.setItem).not.toHaveBeenCalledWith(KEY, expect.anything());
    await expect(customTemplates.list()).resolves.toEqual([]);
  });

  it('puts the newest entry first and keeps valid stored entries', async () => {
    await seed([entry('old'), { broken: true }]);
    const added = await customTemplates.add(SIMPLE, 'New');
    expect((await customTemplates.list()).map(item => item.id)).toEqual([added.id, 'old']);
  });

  it('allows the 20th entry but refuses the 21st', async () => {
    await seed(Array.from({ length: 19 }, (_, i) => entry(`e${i}`)));
    await customTemplates.add(SIMPLE, 'twentieth');
    expect(await customTemplates.list()).toHaveLength(20);
    await expect(customTemplates.add(SIMPLE, 'too many')).rejects.toThrow('templateLimit');
    const list = await customTemplates.list();
    expect(list).toHaveLength(20);
    expect(list[0].name).toBe('twentieth');
  });

  it('serialises concurrent adds so none is lost', async () => {
    const results = await Promise.all([
      customTemplates.add(SIMPLE, 'a'),
      customTemplates.add(SIMPLE, 'b'),
      customTemplates.add(SIMPLE, 'c'),
    ]);
    const list = await customTemplates.list();
    expect(list.map(item => item.name)).toEqual(['c', 'b', 'a']);
    expect(new Set(results.map(r => r.id)).size).toBe(3);
  });

  it('keeps working after a failed write', async () => {
    await seed(Array.from({ length: 20 }, (_, i) => entry(`e${i}`)));
    const failed = customTemplates.add(SIMPLE, 'nope');
    const removal = customTemplates.remove('e0');
    await expect(failed).rejects.toThrow('templateLimit');
    await removal;
    await expect(customTemplates.add(SIMPLE, 'fits now')).resolves.toMatchObject({ name: 'fits now' });
    expect(await customTemplates.list()).toHaveLength(20);
  });

  it('propagates storage failures and recovers for later writes', async () => {
    (AsyncStorage.setItem as jest.Mock).mockImplementationOnce(() => Promise.reject(new Error('disk full')));
    await expect(customTemplates.add(SIMPLE, 'x')).rejects.toThrow('disk full');
    await expect(customTemplates.add(SIMPLE, 'y')).resolves.toMatchObject({ name: 'y' });
    expect((await customTemplates.list()).map(item => item.name)).toEqual(['y']);
  });
});

describe('customTemplates.remove', () => {
  it('removes only the matching id', async () => {
    await seed([entry('a'), entry('b'), entry('c')]);
    await customTemplates.remove('b');
    expect((await customTemplates.list()).map(item => item.id)).toEqual(['a', 'c']);
  });

  it('is a no-op for an unknown id and still writes an array', async () => {
    await customTemplates.remove('missing');
    expect(await AsyncStorage.getItem(KEY)).toBe('[]');
  });

  it('drops corrupt entries when it rewrites the list', async () => {
    await seed([entry('a'), { id: 5 }]);
    await customTemplates.remove('zzz');
    expect(JSON.parse((await AsyncStorage.getItem(KEY)) as string)).toEqual([entry('a')]);
  });
});

describe('customTemplates.subscribe', () => {
  it('notifies after each successful write until unsubscribed', async () => {
    const listener = jest.fn();
    const unsubscribe = customTemplates.subscribe(listener);
    await customTemplates.add(SIMPLE, 'a');
    expect(listener).toHaveBeenCalledTimes(1);
    await customTemplates.remove(ID1);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
    await customTemplates.add(SIMPLE, 'b');
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('does not notify when a write fails', async () => {
    const listener = jest.fn();
    const unsubscribe = customTemplates.subscribe(listener);
    await seed(Array.from({ length: 20 }, (_, i) => entry(`e${i}`)));
    await expect(customTemplates.add(SIMPLE, 'x')).rejects.toThrow('templateLimit');
    expect(listener).not.toHaveBeenCalled();
    unsubscribe();
  });

  it('notifies every listener and the data is already stored', async () => {
    const seen: number[] = [];
    const first = customTemplates.subscribe(() => {
      AsyncStorage.getItem(KEY).then(raw => seen.push(JSON.parse(raw as string).length));
    });
    const second = jest.fn();
    const off = customTemplates.subscribe(second);
    await customTemplates.add(SIMPLE, 'a');
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    expect(seen).toEqual([1]);
    expect(second).toHaveBeenCalledTimes(1);
    first();
    off();
  });

  it('unsubscribing twice is harmless', () => {
    const off = customTemplates.subscribe(jest.fn());
    off();
    expect(() => off()).not.toThrow();
  });
});

describe('pickTemplateFile', () => {
  const picked = (size: number | null = 100) => mockPicker.pick.mockResolvedValue([{ uri: 'content://x/1', size }]);
  const copied = (localUri = `file:///data/cache/evesense-${ID1}.json`) =>
    mockPicker.keepLocalCopy.mockResolvedValue([{ status: 'success', localUri }]);

  beforeEach(() => {
    mockFs.unlink.mockResolvedValue(undefined);
  });

  it('reads the local copy and deletes it afterwards', async () => {
    picked();
    copied();
    mockFs.readFile.mockResolvedValue('{"flow":[]}');
    await expect(pickTemplateFile()).resolves.toBe('{"flow":[]}');
    expect(mockPicker.pick).toHaveBeenCalledWith({
      type: ['application/json', 'text/plain', 'application/octet-stream'],
      allowMultiSelection: false,
    });
    expect(mockPicker.keepLocalCopy).toHaveBeenCalledWith({
      destination: 'cachesDirectory',
      files: [{ uri: 'content://x/1', fileName: `evesense-${ID1}.json` }],
    });
    expect(mockFs.readFile).toHaveBeenCalledWith(`/data/cache/evesense-${ID1}.json`, 'utf8');
    expect(mockFs.unlink).toHaveBeenCalledWith(`/data/cache/evesense-${ID1}.json`);
  });

  it('keeps a local path that has no file:// prefix', async () => {
    picked();
    copied('/plain/path.json');
    mockFs.readFile.mockResolvedValue('x');
    await pickTemplateFile();
    expect(mockFs.readFile).toHaveBeenCalledWith('/plain/path.json', 'utf8');
    expect(mockFs.unlink).toHaveBeenCalledWith('/plain/path.json');
  });

  it('returns undefined when the user cancels', async () => {
    mockPicker.pick.mockRejectedValue({ code: 'OPERATION_CANCELED' });
    await expect(pickTemplateFile()).resolves.toBeUndefined();
    expect(mockPicker.keepLocalCopy).not.toHaveBeenCalled();
    expect(mockFs.unlink).not.toHaveBeenCalled();
  });

  it('rethrows other picker error codes', async () => {
    const error = { code: 'UNABLE_TO_OPEN_FILE_TYPE' };
    mockPicker.pick.mockRejectedValue(error);
    await expect(pickTemplateFile()).rejects.toBe(error);
  });

  it('rejects a file larger than four bytes per allowed character', async () => {
    picked(MAX_TEMPLATE_CHARS * 4 + 1);
    await expect(pickTemplateFile()).rejects.toThrow('templateTooLarge');
    expect(mockPicker.keepLocalCopy).not.toHaveBeenCalled();
  });

  it('accepts a file exactly at the size limit', async () => {
    picked(MAX_TEMPLATE_CHARS * 4);
    copied();
    mockFs.readFile.mockResolvedValue('ok');
    await expect(pickTemplateFile()).resolves.toBe('ok');
  });

  it('accepts a file with unknown size', async () => {
    picked(null);
    copied();
    mockFs.readFile.mockResolvedValue('ok');
    await expect(pickTemplateFile()).resolves.toBe('ok');
  });

  it('fails as invalidTemplate when the local copy fails, with nothing to delete', async () => {
    picked();
    mockPicker.keepLocalCopy.mockResolvedValue([{ status: 'error', copyError: 'denied' }]);
    await expect(pickTemplateFile()).rejects.toThrow('invalidTemplate');
    expect(mockFs.readFile).not.toHaveBeenCalled();
    expect(mockFs.unlink).not.toHaveBeenCalled();
  });

  it('still deletes the copy when reading fails', async () => {
    picked();
    copied();
    mockFs.readFile.mockRejectedValue(new Error('EIO'));
    await expect(pickTemplateFile()).rejects.toThrow('EIO');
    expect(mockFs.unlink).toHaveBeenCalledWith(`/data/cache/evesense-${ID1}.json`);
  });

  it('ignores failures to delete the copy', async () => {
    picked();
    copied();
    mockFs.readFile.mockResolvedValue('content');
    mockFs.unlink.mockRejectedValue(new Error('ENOENT'));
    await expect(pickTemplateFile()).resolves.toBe('content');
  });
});

describe('removeBannerPhoto', () => {
  it.each([undefined, ''])('does nothing for %p', async uri => {
    await removeBannerPhoto(uri);
    expect(mockFs.exists).not.toHaveBeenCalled();
    expect(mockFs.unlink).not.toHaveBeenCalled();
  });

  it('deletes an app-owned banner given as a file:// URI', async () => {
    mockFs.exists.mockResolvedValue(true);
    await removeBannerPhoto('file:///data/docs/evesense-banner-abc-123.jpg');
    expect(mockFs.exists).toHaveBeenCalledWith('/data/docs/evesense-banner-abc-123.jpg');
    expect(mockFs.unlink).toHaveBeenCalledWith('/data/docs/evesense-banner-abc-123.jpg');
  });

  it('deletes an app-owned banner given as a plain path with upper-case hex', async () => {
    mockFs.exists.mockResolvedValue(true);
    await removeBannerPhoto('/data/docs/evesense-banner-ABCDEF.jpg');
    expect(mockFs.unlink).toHaveBeenCalledWith('/data/docs/evesense-banner-ABCDEF.jpg');
  });

  it('skips deletion when the file is already gone', async () => {
    mockFs.exists.mockResolvedValue(false);
    await removeBannerPhoto('file:///data/docs/evesense-banner-abc.jpg');
    expect(mockFs.unlink).not.toHaveBeenCalled();
  });

  it.each([
    ['outside the documents folder', '/data/cache/evesense-banner-abc.jpg'],
    ['a folder that only shares the prefix', '/data/docs-other/evesense-banner-abc.jpg'],
    ['a picker cache file', 'file:///data/cache/rn_image_picker_lib_temp_1.jpg'],
    ['a different name', '/data/docs/photo.jpg'],
    ['a non-hex id', '/data/docs/evesense-banner-xyz.jpg'],
    ['another extension', '/data/docs/evesense-banner-abc.png'],
    ['an upper-case extension', '/data/docs/evesense-banner-abc.JPG'],
    ['a trailing suffix', '/data/docs/evesense-banner-abc.jpg.bak'],
    ['a path that climbs out of the folder', '/data/docs/../cache/evesense-banner-abc.jpg'],
    ['a path through a dot folder', '/data/docs/./evesense-banner-abc.jpg'],
    ['a remote URL', 'https://cdn.example.com/evesense-banner-abc.jpg'],
    ['a content URI', 'content://media/external/images/1'],
  ])('leaves %s alone', async (_label, uri) => {
    mockFs.exists.mockResolvedValue(true);
    await removeBannerPhoto(uri);
    expect(mockFs.exists).not.toHaveBeenCalled();
    expect(mockFs.unlink).not.toHaveBeenCalled();
  });

  it('propagates unlink failures', async () => {
    mockFs.exists.mockResolvedValue(true);
    mockFs.unlink.mockRejectedValue(new Error('EACCES'));
    await expect(removeBannerPhoto('/data/docs/evesense-banner-a.jpg')).rejects.toThrow('EACCES');
  });
});

describe('pickBannerPhoto', () => {
  it('opens the library with the expected options', async () => {
    mockImagePicker.launchImageLibrary.mockResolvedValue({ didCancel: true });
    await pickBannerPhoto();
    expect(mockImagePicker.launchImageLibrary).toHaveBeenCalledWith({
      mediaType: 'photo',
      maxWidth: 1400,
      maxHeight: 1400,
      quality: 0.8,
      selectionLimit: 1,
    });
  });

  it('returns undefined and copies nothing on cancel', async () => {
    mockImagePicker.launchImageLibrary.mockResolvedValue({ didCancel: true });
    await expect(pickBannerPhoto()).resolves.toBeUndefined();
    expect(mockFs.cp).not.toHaveBeenCalled();
  });

  it('copies the photo into the documents folder and returns a file URI', async () => {
    mockImagePicker.launchImageLibrary.mockResolvedValue({ assets: [{ uri: 'file:///cache/pick.jpg' }] });
    mockFs.cp.mockResolvedValue(undefined);
    await expect(pickBannerPhoto()).resolves.toBe(`file:///data/docs/evesense-banner-${ID1}.jpg`);
    expect(mockFs.cp).toHaveBeenCalledWith('file:///cache/pick.jpg', `/data/docs/evesense-banner-${ID1}.jpg`);
  });

  it.each([
    ['an error code', { errorCode: 'permission', assets: [{ uri: 'file:///a.jpg' }] }],
    ['no assets', {}],
    ['an empty asset list', { assets: [] }],
    ['an asset without uri', { assets: [{ fileName: 'a.jpg' }] }],
  ])('throws bannerPhotoFailed for %s', async (_label, response) => {
    mockImagePicker.launchImageLibrary.mockResolvedValue(response);
    await expect(pickBannerPhoto()).rejects.toThrow('bannerPhotoFailed');
    expect(mockFs.cp).not.toHaveBeenCalled();
  });

  it('propagates copy failures', async () => {
    mockImagePicker.launchImageLibrary.mockResolvedValue({ assets: [{ uri: 'file:///cache/pick.jpg' }] });
    mockFs.cp.mockRejectedValue(new Error('ENOSPC'));
    await expect(pickBannerPhoto()).rejects.toThrow('ENOSPC');
  });

  it('produces a path that removeBannerPhoto accepts', async () => {
    mockImagePicker.launchImageLibrary.mockResolvedValue({ assets: [{ uri: 'file:///cache/pick.jpg' }] });
    mockFs.cp.mockResolvedValue(undefined);
    mockFs.exists.mockResolvedValue(true);
    const uri = await pickBannerPhoto();
    await removeBannerPhoto(uri);
    expect(mockFs.unlink).toHaveBeenCalledWith(`/data/docs/evesense-banner-${ID1}.jpg`);
  });
});
