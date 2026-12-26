import { PermissionsAndroid, Platform } from 'react-native';
import {
  createNativePlayer,
  createNativeRecordingPort,
  pickNativeDocument,
  pickNativeImage,
  readSharedFiles,
  requestCapturePermission,
} from '@/services/device/media/nativeMedia';

const ID = '11111111-1111-4111-8111-111111111111';
jest.mock('@/utils/id', () => ({ generateId: () => '11111111-1111-4111-8111-111111111111' }));

// "hello" is 5 bytes; a tiny valid PDF header is "%PDF-1." (7 bytes).
const HELLO = 'aGVsbG8=';
const PDF = 'JVBERi0xLg==';
const PNG = 'iVBORw0KGgo=';

const mockFiles = new Map<string, { size: number; base64: string; utf8?: string }>();
jest.mock('react-native-file-access', () => ({
  Dirs: { CacheDir: '/cache', DocumentDir: '/docs' },
  FileSystem: {
    stat: jest.fn(async (path: string) => {
      const file = mockFiles.get(path);
      if (!file) throw new Error('ENOENT');
      return { size: file.size, type: 'file' };
    }),
    readFile: jest.fn(async (path: string, encoding: string) => {
      const file = mockFiles.get(path);
      if (!file) throw new Error('ENOENT');
      return encoding === 'base64' ? file.base64 : file.utf8 ?? '';
    }),
    exists: jest.fn(async (path: string) => mockFiles.has(path)),
    unlink: jest.fn(async (path: string) => {
      mockFiles.delete(path);
    }),
  },
}));

const mockImagePicker = { launchCamera: jest.fn(), launchImageLibrary: jest.fn() };
jest.mock('react-native-image-picker', () => mockImagePicker);

const mockDocumentPicker = {
  pick: jest.fn(),
  keepLocalCopy: jest.fn(),
  types: { pdf: 'pdf', audio: 'audio', plainText: 'text', csv: 'csv' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: (error: any) => Boolean(error && typeof error.code === 'string'),
};
jest.mock('@react-native-documents/picker', () => mockDocumentPicker);

const mockSound = {
  setSubscriptionDuration: jest.fn(),
  addRecordBackListener: jest.fn(),
  removeRecordBackListener: jest.fn(),
  startRecorder: jest.fn(async () => 'ok'),
  stopRecorder: jest.fn(async () => 'ok'),
  addPlaybackEndListener: jest.fn(),
  removePlaybackEndListener: jest.fn(),
  startPlayer: jest.fn(async () => 'ok'),
  stopPlayer: jest.fn(async () => 'ok'),
  dispose: jest.fn(),
};
jest.mock('react-native-nitro-sound', () => ({
  createSound: () => mockSound,
  AudioEncoderAndroidType: { AAC: 'aac' },
  AudioSourceAndroidType: { MIC: 'mic' },
  OutputFormatAndroidType: { MPEG_4: 'mpeg4' },
}));

const originalOS = Platform.OS;
const setOS = (os: string) => Object.defineProperty(Platform, 'OS', { value: os, configurable: true });

beforeEach(() => {
  mockFiles.clear();
  jest.clearAllMocks();
});
afterEach(() => {
  setOS(originalOS);
  jest.restoreAllMocks();
});

describe('requestCapturePermission', () => {
  it('leaves iOS to the native modules', async () => {
    setOS('ios');
    const check = jest.spyOn(PermissionsAndroid, 'check');
    await expect(requestCapturePermission('camera')).resolves.toBeUndefined();
    expect(check).not.toHaveBeenCalled();
  });

  it('does not prompt when Android already granted it', async () => {
    setOS('android');
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
    const request = jest.spyOn(PermissionsAndroid, 'request');
    await requestCapturePermission('microphone');
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    ['camera', PermissionsAndroid.PERMISSIONS.CAMERA],
    ['microphone', PermissionsAndroid.PERMISSIONS.RECORD_AUDIO],
  ] as const)('asks Android for %s', async (kind, permission) => {
    setOS('android');
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
    await requestCapturePermission(kind);
    expect(request).toHaveBeenCalledWith(permission);
  });

  it.each([
    ['camera', 'cameraDenied'],
    ['microphone', 'microphoneDenied'],
  ] as const)('throws when %s is refused', async (kind, message) => {
    setOS('android');
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
    jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.DENIED);
    await expect(requestCapturePermission(kind)).rejects.toThrow(message);
  });
});

describe('pickNativeImage', () => {
  const asset = (overrides: Record<string, unknown> = {}) => ({ assets: [{ base64: PNG, type: 'image/png', ...overrides }] });

  it('reads a photo from the library with compact settings', async () => {
    mockImagePicker.launchImageLibrary.mockResolvedValue(asset());
    const image = await pickNativeImage('photos', () => true);
    expect(image).toMatchObject({ mimeType: 'image/png', base64: PNG });
    expect(mockImagePicker.launchImageLibrary).toHaveBeenCalledWith(
      expect.objectContaining({ mediaType: 'photo', includeBase64: true, maxWidth: 1600, maxHeight: 1600, selectionLimit: 1 }),
    );
  });

  it('takes a photo without saving it to the gallery', async () => {
    mockImagePicker.launchCamera.mockResolvedValue(asset({ type: 'image/jpeg', base64: '/9j/4AAQ' }));
    const image = await pickNativeImage('camera', () => true);
    expect(image?.mimeType).toBe('image/jpeg');
    expect(mockImagePicker.launchCamera).toHaveBeenCalledWith(expect.objectContaining({ saveToPhotos: false }));
  });

  it('stops quietly when the sheet closed meanwhile', async () => {
    const image = await pickNativeImage('photos', () => false);
    expect(image).toBeUndefined();
    expect(mockImagePicker.launchImageLibrary).not.toHaveBeenCalled();
  });

  it('returns nothing when the user cancels', async () => {
    mockImagePicker.launchImageLibrary.mockResolvedValue({ didCancel: true });
    await expect(pickNativeImage('photos', () => true)).resolves.toBeUndefined();
  });

  it.each([
    ['permission', 'cameraDenied'],
    ['camera_unavailable', 'imageCaptureFailed'],
    ['others', 'imageCaptureFailed'],
  ])('maps picker error %s to %s', async (errorCode, message) => {
    mockImagePicker.launchCamera.mockResolvedValue({ errorCode });
    await expect(pickNativeImage('camera', () => true)).rejects.toThrow(message);
  });

  it.each([
    [{ assets: [] }],
    [asset({ base64: undefined })],
    [asset({ type: undefined })],
    [asset({ type: 'image/gif' })],
    [asset({ base64: 'not base64!' })],
  ])('refuses an unusable asset %#', async response => {
    mockImagePicker.launchImageLibrary.mockResolvedValue(response);
    await expect(pickNativeImage('photos', () => true)).rejects.toThrow('invalidFile');
  });
});

describe('readSharedFiles', () => {
  const put = (path: string, base64: string, size: number, utf8?: string) => mockFiles.set(path, { base64, size, utf8 });

  it('returns nothing for an empty share', async () => {
    await expect(readSharedFiles([])).resolves.toEqual({ files: [], rejected: [] });
  });

  it('keeps the first photo as is', async () => {
    put('/share/a.jpg', '/9j/4AAQ', 6);
    const result = await readSharedFiles([{ uri: 'file:///share/a.jpg', mimeType: 'image/jpeg', name: 'a.jpg' }]);
    expect(result.image).toEqual({ base64: '/9j/4AAQ', mimeType: 'image/jpeg' });
    expect(result.rejected).toEqual([]);
  });

  it('accepts only one photo', async () => {
    put('/share/a.jpg', '/9j/4AAQ', 6);
    put('/share/b.jpg', '/9j/4AAQ', 6);
    const result = await readSharedFiles([
      { uri: '/share/a.jpg', mimeType: 'image/jpeg', name: 'a' },
      { uri: '/share/b.jpg', mimeType: 'image/jpeg', name: 'b' },
    ]);
    expect(result.rejected).toEqual(['photoLimit']);
  });

  it('reads a text file with its text content', async () => {
    put('/share/n.txt', HELLO, 5, 'hello');
    const result = await readSharedFiles([{ uri: '/share/n.txt', mimeType: 'text/plain', name: 'n.txt' }]);
    expect(result.files).toHaveLength(1);
    expect(result.files[0]).toMatchObject({
      id: ID,
      name: 'n.txt',
      mimeType: 'text/plain',
      byteLength: 5,
      base64: HELLO,
      textContent: 'hello',
      uri: 'file:///share/n.txt',
      ownedCachePath: '/share/n.txt',
    });
  });

  it('keeps content:// uris unchanged', async () => {
    put('content://provider/doc', PDF, 7);
    const result = await readSharedFiles([{ uri: 'content://provider/doc', mimeType: 'application/pdf', name: 'doc.pdf' }]);
    expect(result.files[0].uri).toBe('content://provider/doc');
    expect(result.files[0].textContent).toBeUndefined();
  });

  it('maps MIME aliases to the supported type', async () => {
    put('/share/s.csv', HELLO, 5, 'hello');
    const result = await readSharedFiles([{ uri: '/share/s.csv', mimeType: 'text/comma-separated-values', name: '' }]);
    expect(result.files[0]).toMatchObject({ mimeType: 'text/csv', name: 'attachment' });
  });

  it('refuses unsupported types without reading them', async () => {
    const result = await readSharedFiles([{ uri: '/share/x.zip', mimeType: 'application/zip', name: 'x.zip' }]);
    expect(result).toEqual({ files: [], rejected: ['unsupported'] });
  });

  it('refuses files over the size limit', async () => {
    put('/share/big.pdf', PDF, 3 * 1024 * 1024);
    put('/share/huge.jpg', '/9j/', 16 * 1024 * 1024);
    const result = await readSharedFiles([
      { uri: '/share/big.pdf', mimeType: 'application/pdf', name: 'big.pdf' },
      { uri: '/share/huge.jpg', mimeType: 'image/jpeg', name: 'huge.jpg' },
    ]);
    expect(result.rejected).toEqual(['tooLarge', 'tooLarge']);
  });

  it('marks unreadable or invalid files and keeps going', async () => {
    put('/share/bad.pdf', HELLO, 5);
    put('/share/ok.txt', HELLO, 5, 'hello');
    const result = await readSharedFiles([
      { uri: '/share/missing.txt', mimeType: 'text/plain', name: 'missing' },
      { uri: '/share/bad.pdf', mimeType: 'application/pdf', name: 'bad.pdf' },
      { uri: '/share/ok.txt', mimeType: 'text/plain', name: 'ok' },
    ]);
    expect(result.rejected).toEqual(['unreadable', 'unreadable']);
    expect(result.files.map(file => file.name)).toEqual(['ok']);
  });
});

describe('pickNativeDocument', () => {
  const selected = (overrides: Record<string, unknown> = {}) => ({
    uri: 'content://docs/1',
    name: 'Bill May.pdf',
    type: 'application/pdf',
    size: 7,
    hasRequestedType: true,
    ...overrides,
  });
  const copyTo = (localUri: string) =>
    mockDocumentPicker.keepLocalCopy.mockResolvedValue([{ status: 'success', localUri }]);

  it('copies the file into the cache and reads it', async () => {
    mockDocumentPicker.pick.mockResolvedValue([selected()]);
    const local = `/cache/evesense-${ID}-Bill_May.pdf`;
    copyTo(`file://${local}`);
    mockFiles.set(local, { base64: PDF, size: 7 });
    const file = await pickNativeDocument();
    expect(mockDocumentPicker.keepLocalCopy).toHaveBeenCalledWith({
      destination: 'cachesDirectory',
      files: [{ uri: 'content://docs/1', fileName: `evesense-${ID}-Bill_May.pdf` }],
    });
    expect(file).toMatchObject({ id: ID, name: 'Bill May.pdf', mimeType: 'application/pdf', byteLength: 7, ownedCachePath: `file://${local}` });
  });

  it('reads text content for text files', async () => {
    mockDocumentPicker.pick.mockResolvedValue([selected({ type: 'text/plain', name: 'n.txt', size: 5 })]);
    const local = `/cache/evesense-${ID}-n.txt`;
    copyTo(local);
    mockFiles.set(local, { base64: HELLO, size: 5, utf8: 'hello' });
    await expect(pickNativeDocument()).resolves.toMatchObject({ textContent: 'hello' });
  });

  it('asks for supported types and aliases on Android', async () => {
    setOS('android');
    mockDocumentPicker.pick.mockRejectedValue({ code: 'OPERATION_CANCELED' });
    await pickNativeDocument();
    const types = mockDocumentPicker.pick.mock.calls[0][0].type;
    expect(types).toEqual(expect.arrayContaining(['application/pdf', 'text/csv', 'audio/x-wav', 'audio/x-m4a']));
  });

  it('asks for document groups on iOS', async () => {
    setOS('ios');
    mockDocumentPicker.pick.mockRejectedValue({ code: 'OPERATION_CANCELED' });
    await pickNativeDocument();
    expect(mockDocumentPicker.pick.mock.calls[0][0]).toEqual({ type: ['pdf', 'audio', 'text', 'csv'], allowMultiSelection: false });
  });

  it('returns nothing when the user cancels', async () => {
    mockDocumentPicker.pick.mockRejectedValue({ code: 'OPERATION_CANCELED' });
    await expect(pickNativeDocument()).resolves.toBeUndefined();
  });

  it.each([
    [{ hasRequestedType: false }, 'unsupportedFile'],
    [{ type: 'application/zip' }, 'unsupportedFile'],
    [{ size: null }, 'fileSizeUnknown'],
    [{ size: 3 * 1024 * 1024 }, 'fileTooLarge'],
  ])('refuses %j before copying', async (overrides, message) => {
    mockDocumentPicker.pick.mockResolvedValue([selected(overrides)]);
    await expect(pickNativeDocument()).rejects.toThrow(message);
    expect(mockDocumentPicker.keepLocalCopy).not.toHaveBeenCalled();
  });

  it('fails when the copy fails', async () => {
    mockDocumentPicker.pick.mockResolvedValue([selected()]);
    mockDocumentPicker.keepLocalCopy.mockResolvedValue([{ status: 'error', copyError: 'denied' }]);
    await expect(pickNativeDocument()).rejects.toThrow('cannotReadFile');
  });

  it('deletes its cache copy when the copied file turns out too large', async () => {
    mockDocumentPicker.pick.mockResolvedValue([selected()]);
    const local = `/cache/evesense-${ID}-Bill_May.pdf`;
    copyTo(local);
    mockFiles.set(local, { base64: PDF, size: 3 * 1024 * 1024 });
    await expect(pickNativeDocument()).rejects.toThrow('fileTooLarge');
    expect(mockFiles.has(local)).toBe(false);
  });

  it('deletes its cache copy when the content is invalid', async () => {
    mockDocumentPicker.pick.mockResolvedValue([selected()]);
    const local = `/cache/evesense-${ID}-Bill_May.pdf`;
    copyTo(local);
    mockFiles.set(local, { base64: HELLO, size: 5 });
    await expect(pickNativeDocument()).rejects.toThrow('invalidFile');
    expect(mockFiles.has(local)).toBe(false);
  });
});

describe('createNativeRecordingPort', () => {
  const PATH = `/cache/evesense-${ID}.m4a`;

  it('records AAC mono into an owned cache file', async () => {
    const port = await createNativeRecordingPort();
    const onProgress = jest.fn();
    await expect(port.start(onProgress)).resolves.toBe(PATH);
    expect(mockSound.setSubscriptionDuration).toHaveBeenCalledWith(0.25);
    expect(mockSound.startRecorder).toHaveBeenCalledWith(
      PATH,
      expect.objectContaining({ AudioChannels: 1, AudioSamplingRate: 22050, AVFormatIDKeyIOS: 'aac' }),
      true,
    );
    const listener = mockSound.addRecordBackListener.mock.calls[0][0];
    listener({ currentPosition: 1500, currentMetering: -20 });
    expect(onProgress).toHaveBeenCalledWith({ durationMs: 1500, metering: -20 });
  });

  it('cleans up when the recorder cannot start', async () => {
    mockSound.startRecorder.mockRejectedValueOnce(new Error('busy'));
    mockFiles.set(PATH, { base64: '', size: 0 });
    const port = await createNativeRecordingPort();
    await expect(port.start(jest.fn())).rejects.toThrow('busy');
    expect(mockSound.stopRecorder).toHaveBeenCalled();
    expect(mockFiles.has(PATH)).toBe(false);
  });

  it('stops and returns the path', async () => {
    const port = await createNativeRecordingPort();
    await expect(port.stop()).resolves.toBe(PATH);
    expect(mockSound.stopRecorder).toHaveBeenCalled();
  });

  it('reads the recording as an audio attachment', async () => {
    mockFiles.set(PATH, { base64: HELLO, size: 5 });
    const port = await createNativeRecordingPort();
    const file = await port.read(PATH, 4200);
    expect(file).toMatchObject({
      id: ID,
      name: `evesense-${ID}.m4a`,
      mimeType: 'audio/mp4',
      uri: `file://${PATH}`,
      durationMs: 4200,
      byteLength: 5,
    });
  });

  it('refuses a recording over the size limit', async () => {
    mockFiles.set(PATH, { base64: HELLO, size: 3 * 1024 * 1024 });
    const port = await createNativeRecordingPort();
    await expect(port.read(PATH, 1000)).rejects.toThrow('fileTooLarge');
  });

  it('releases the recorder', async () => {
    const port = await createNativeRecordingPort();
    await port.release();
    expect(mockSound.removeRecordBackListener).toHaveBeenCalled();
    expect(mockSound.dispose).toHaveBeenCalled();
  });
});

describe('createNativePlayer', () => {
  it('plays and stops a file and reports the end', async () => {
    const onEnded = jest.fn();
    const player = await createNativePlayer(onEnded);
    await player.play('file:///cache/a.m4a');
    expect(mockSound.startPlayer).toHaveBeenCalledWith('file:///cache/a.m4a');
    await player.stop();
    expect(mockSound.stopPlayer).toHaveBeenCalled();
    mockSound.addPlaybackEndListener.mock.calls[0][0]();
    expect(onEnded).toHaveBeenCalled();
  });

  it('releases everything on dispose even if stop fails', async () => {
    const player = await createNativePlayer(jest.fn());
    mockSound.stopPlayer.mockRejectedValueOnce(new Error('not playing'));
    await expect(player.dispose()).rejects.toThrow('not playing');
    expect(mockSound.removePlaybackEndListener).toHaveBeenCalled();
    expect(mockSound.dispose).toHaveBeenCalled();
  });
});
