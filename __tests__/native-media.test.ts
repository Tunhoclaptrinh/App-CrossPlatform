import AsyncStorage from '@react-native-async-storage/async-storage';
import { PermissionsAndroid } from 'react-native';
import { FileSystem } from 'react-native-file-access';
import {
  SpeechRecognizer,
  SpeechRecognitionError,
} from 'react-native-nitro-speech';
import {
  createNativeDictation,
  removeOwnedMedia,
} from '@/services/evesense/nativeMedia';
import { offlineQueue } from '@/services/evesense/offlineQueue';
import { offlinePayloadArchive } from '@/services/evesense/offlinePayloadArchive';
import { utf8ByteLength } from '@/services/evesense/payloadLimits';
import type { QuickTask } from '@/types/evesense';

jest.mock('react-native-file-access', () => {
  const files = new Map<string, string>();
  return {
    Dirs: { CacheDir: '/private/cache', DocumentDir: '/private/documents' },
    FileSystem: {
      exists: jest.fn(async (path: string) => files.has(path)),
      writeFile: jest.fn(async (path: string, value: string) => {
        files.set(path, value);
      }),
      readFile: jest.fn(async (path: string) => {
        if (!files.has(path)) throw new Error('missing');
        return files.get(path);
      }),
      unlink: jest.fn(async (path: string) => {
        files.delete(path);
      }),
    },
  };
});
jest.mock('react-native-nitro-modules', () => ({
  NitroModules: {
    createHybridObject: jest.fn(() => ({
      recognizer: require('react-native-nitro-speech').SpeechRecognizer,
    })),
  },
}));
jest.mock('react-native-nitro-speech', () => ({
  SpeechRecognitionError: {
    OnDeviceNotSupported: 5,
    OnDeviceModelNotInstalled: 6,
  },
  SpeechRecognizer: {
    startListening: jest.fn(),
    stopListening: jest.fn(),
    onDeviceRecognitionAvailable: jest.fn(),
    getSupportedLocales: jest.fn(),
  },
}));

const task: QuickTask = {
  id: 'native-task',
  name: 'Capture',
  templateId: 'expense',
  templateVersion: 1,
  pinned: false,
  reviewBeforeRun: true,
  includeNote: true,
  feedbackEnabled: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};
beforeEach(async () => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
  await AsyncStorage.clear();
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
  jest
    .mocked(SpeechRecognizer.onDeviceRecognitionAvailable)
    .mockReturnValue(true);
  jest
    .mocked(SpeechRecognizer.getSupportedLocales)
    .mockResolvedValue({ locales: ['vi-VN'], installedLocales: ['vi-VN'] });
});
const options = () => ({
  locale: 'vi-VN',
  offline: true,
  isCurrent: () => true,
  onReady: jest.fn(),
  onText: jest.fn(),
  onStop: jest.fn(),
  onError: jest.fn(),
});

test('Edge STT refuses missing language models before startListening can trigger a download', async () => {
  jest
    .mocked(SpeechRecognizer.getSupportedLocales)
    .mockResolvedValueOnce({ locales: ['vi-VN'], installedLocales: [] });
  const session = await createNativeDictation(options());
  await expect(session.start()).rejects.toThrow('offlineSpeechUnavailable');
  expect(SpeechRecognizer.startListening).not.toHaveBeenCalled();
  session.dispose();
});
test('Edge requires installed on-device recognition and forwards real recognizer result batches', async () => {
  const callbacks = options();
  const session = await createNativeDictation(callbacks);
  await session.start();
  expect(SpeechRecognizer.startListening).toHaveBeenCalledWith(
    expect.objectContaining({ locale: 'vi-VN', onDevice: 'require' }),
  );
  SpeechRecognizer.onReadyForSpeech?.();
  SpeechRecognizer.onResult?.(['Lưu hóa đơn', '65000 đồng']);
  expect(callbacks.onText).toHaveBeenCalledWith('Lưu hóa đơn 65000 đồng');
  SpeechRecognizer.onError?.(SpeechRecognitionError.OnDeviceModelNotInstalled);
  expect(callbacks.onError).toHaveBeenCalledWith(
    expect.objectContaining({ message: 'offlineSpeechUnavailable' }),
  );
  session.dispose();
  expect(SpeechRecognizer.onResult).toBeUndefined();
});
test('closing while microphone permission is pending prevents late speech activation', async () => {
  jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(false);
  let grant: (value: 'granted') => void = () => undefined;
  jest.spyOn(PermissionsAndroid, 'request').mockImplementation(
    () =>
      new Promise(resolve => {
        grant = resolve;
      }),
  );
  const session = await createNativeDictation(options());
  const started = session.start();
  await Promise.resolve();
  session.dispose();
  grant('granted');
  await started;
  expect(SpeechRecognizer.startListening).not.toHaveBeenCalled();
});
test('cache cleanup never deletes selected originals or paths outside owned capture namespaces', async () => {
  const owned =
    '/private/cache/12345678-1234-1234-1234-123456789abc/evesense-test.pdf';
  await FileSystem.writeFile(owned, 'test');
  await removeOwnedMedia('/private/documents/user.pdf');
  await removeOwnedMedia('/private/cache/other.pdf');
  await removeOwnedMedia('/private/cache/evesense-../user.pdf');
  expect(FileSystem.unlink).not.toHaveBeenCalled();
  await removeOwnedMedia(`file://${owned}`);
  expect(FileSystem.unlink).toHaveBeenCalledWith(owned);
});
test('large queued bytes survive hydration without storing a large SQLite row and clear only when synced', async () => {
  const payload = { eventId: 'large', note: 'a'.repeat(100000) };
  await offlineQueue.enqueue(task, payload);
  const index = await AsyncStorage.getItem('@evesense_offline_queue_v1');
  expect(index!.length).toBeLessThan(1024);
  expect(index).not.toContain(payload.note);
  expect((await offlineQueue.getQueue())[0].payload).toEqual(payload);
  await offlineQueue.enqueue(task, { eventId: 'small', note: 'second' });
  await offlineQueue.markSynced('large');
  expect(
    (await offlineQueue.getQueue()).find(item => item.id === 'large')?.payload,
  ).toEqual(payload);
  await offlineQueue.clearSynced();
  expect((await offlineQueue.getQueue()).map(item => item.id)).toEqual([
    'small',
  ]);
  expect(FileSystem.unlink).toHaveBeenCalledWith(
    expect.stringMatching(/^\/private\/documents\/evesense-offline-/),
  );
});
test('failed queue index write rolls back its new archive; path traversal cannot read arbitrary files', async () => {
  jest
    .mocked(AsyncStorage.setItem)
    .mockRejectedValueOnce(new Error('disk full'));
  await expect(
    offlineQueue.enqueue(task, { note: 'a'.repeat(70000) }),
  ).rejects.toThrow('disk full');
  expect(FileSystem.unlink).toHaveBeenCalledTimes(1);
  expect(await offlineQueue.getQueue()).toEqual([]);
  await expect(offlinePayloadArchive.read('../credentials')).rejects.toThrow(
    'invalidArchive',
  );
});

test.each([
  ['ASCII', 5],
  ['hóa đơn', 10],
  ['🙂', 4],
])(
  'measures UTF-8 payload bytes for %s independently of JS string length',
  (value, bytes) => {
    expect(utf8ByteLength(value)).toBe(bytes);
  },
);
test('a full metadata index rejects a new event without overwriting older saved records', async () => {
  // Seed legacy metadata at its storage boundary, then verify append remains non-destructive.
  const raw = JSON.stringify([
    {
      id: 'legacy',
      taskId: task.id,
      taskName: task.name,
      templateId: task.templateId,
      queuedAt: new Date().toISOString(),
      retryCount: 0,
      status: 'pending',
      payload: { note: 'original' },
      localResult: { retained: 'x'.repeat(1024 * 1024) },
    },
  ]);
  await AsyncStorage.setItem('@evesense_offline_queue_v1', raw);
  await expect(offlineQueue.enqueue(task, { note: 'new' })).rejects.toThrow(
    'giới hạn dung lượng',
  );
  expect(await AsyncStorage.getItem('@evesense_offline_queue_v1')).toBe(raw);
});
test('partial archive write failure cleans its own new file and preserves the original error', async () => {
  jest
    .mocked(FileSystem.writeFile)
    .mockRejectedValueOnce(new Error('disk full'));
  jest.mocked(FileSystem.exists).mockResolvedValueOnce(true);
  await expect(offlinePayloadArchive.write({ note: 'draft' })).rejects.toThrow(
    'disk full',
  );
  expect(FileSystem.unlink).toHaveBeenCalledWith(
    expect.stringMatching(/^\/private\/documents\/evesense-offline-/),
  );
});

test('a silent speech session reports no result instead of ending without feedback', async () => {
  jest.useFakeTimers();
  const callbacks = options();
  const session = await createNativeDictation(callbacks);
  try {
    await session.start();
    SpeechRecognizer.onReadyForSpeech?.();
    SpeechRecognizer.onRecordingStopped?.();
    await jest.advanceTimersByTimeAsync(1001);
    expect(callbacks.onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'noSpeechDetected' }),
    );
  } finally {
    session.dispose();
    jest.useRealTimers();
  }
});
test('final recognition text arriving after recording stops cancels the empty-result notice', async () => {
  jest.useFakeTimers();
  const callbacks = options();
  const session = await createNativeDictation(callbacks);
  try {
    await session.start();
    SpeechRecognizer.onReadyForSpeech?.();
    SpeechRecognizer.onRecordingStopped?.();
    await jest.advanceTimersByTimeAsync(500);
    SpeechRecognizer.onResult?.(['Lưu hóa đơn']);
    await jest.advanceTimersByTimeAsync(1000);
    expect(callbacks.onText).toHaveBeenCalledWith('Lưu hóa đơn');
    expect(callbacks.onError).not.toHaveBeenCalled();
  } finally {
    session.dispose();
    jest.useRealTimers();
  }
});
