import { PermissionsAndroid, Platform } from 'react-native';
import { SpeechRecognizer, SpeechRecognitionError } from 'react-native-nitro-speech';
import i18n from '@/i18n';
import { hashString } from '@/utils/crypto';
import { CryptoUnavailableError } from '@/services/security';
import { dispatchTaskEvent, testConnectionPing } from '@/services/evesense/dispatcher';
import { offlineQueue } from '@/services/evesense/offlineQueue';
import type { AutomationConnection, EvidenceArchiveSettings, QuickTask } from '@/types/evesense';
import { createEvidenceArchive } from '@/services/evesense/evidenceArchive';
import type { ArchiveFilePort, ArchiveIndexPort, ArchiveInput, ArchiveReceipt } from '@/services/evesense/evidenceArchive';
import { createNativeDictation, pickNativeDocument, removeOwnedMedia } from '@/services/evesense/nativeMedia';
import type { EvidenceArchiveEntry } from '@/types/evesense';
import { parseStoredEvidenceArchiveEntries } from '@/utils/evesense';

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
    writeFile: jest.fn(async () => undefined),
    exists: jest.fn(async (path: string) => mockFiles.has(path)),
    unlink: jest.fn(async (path: string) => {
      mockFiles.delete(path);
    }),
  },
}));
const mockDocumentPicker = {
  pick: jest.fn(),
  keepLocalCopy: jest.fn(),
  types: { pdf: 'pdf', audio: 'audio', plainText: 'text', csv: 'csv' },
  errorCodes: { OPERATION_CANCELED: 'OPERATION_CANCELED' },
  isErrorWithCode: (error: unknown) => Boolean(error && typeof (error as { code?: unknown }).code === 'string'),
};
const mockCompress = jest.fn();
jest.mock('@/services/device', () => ({
  ...jest.requireActual('@/services/device'),
  compressImageToWebp: (...args: unknown[]) => mockCompress(...args),
}));
jest.mock('@react-native-documents/picker', () => mockDocumentPicker);
jest.mock('react-native-nitro-modules', () => ({
  NitroModules: {
    createHybridObject: () => ({ recognizer: require('react-native-nitro-speech').SpeechRecognizer }),
  },
}));
jest.mock('react-native-nitro-speech', () => ({
  SpeechRecognitionError: { OnDeviceNotSupported: 5, OnDeviceModelNotInstalled: 6, Network: 2 },
  SpeechRecognizer: {
    startListening: jest.fn(),
    stopListening: jest.fn(),
    onDeviceRecognitionAvailable: jest.fn(),
    getSupportedLocales: jest.fn(),
  },
}));

const osDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');
afterEach(() => {
  if (osDescriptor) Object.defineProperty(Platform, 'OS', osDescriptor);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('nativeMedia', () => {
  type Recognizer = typeof SpeechRecognizer & {
    onReadyForSpeech?: () => void;
    onResult?: (batches: string[]) => void;
    onRecordingStopped?: () => void;
    onError?: (code: number) => void;
    onPermissionDenied?: () => void;
  };
  const recognizer = SpeechRecognizer as Recognizer;
  let current = true;
  const callbacks = () => ({
    locale: 'vi-VN',
    offline: false,
    isCurrent: () => current,
    onReady: jest.fn(),
    onText: jest.fn(),
    onStop: jest.fn(),
    onError: jest.fn(),
  });

  beforeEach(() => {
    current = true;
    mockFiles.clear();
    jest.clearAllMocks();
    jest.spyOn(PermissionsAndroid, 'check').mockResolvedValue(true);
    jest.mocked(SpeechRecognizer.onDeviceRecognitionAvailable).mockReturnValue(true);
    jest.mocked(SpeechRecognizer.getSupportedLocales).mockResolvedValue({ locales: ['vi-VN'], installedLocales: ['vi_VN'] } as never);
  });

  test('an owned cache file that is already gone is not unlinked', async () => {
    const { FileSystem } = jest.requireMock('react-native-file-access');
    await removeOwnedMedia('file:///cache/evesense-gone.m4a');
    expect(FileSystem.exists).toHaveBeenCalledWith('/cache/evesense-gone.m4a');
    expect(FileSystem.unlink).not.toHaveBeenCalled();
  });

  test('a document without a type is unsupported; one without a name is called "attachment"', async () => {
    mockDocumentPicker.pick.mockResolvedValueOnce([{ uri: 'content://x', type: null, hasRequestedType: true, size: 5, name: 'x' }]);
    await expect(pickNativeDocument()).rejects.toThrow('unsupportedFile');

    mockDocumentPicker.pick.mockResolvedValueOnce([
      { uri: 'content://y', type: 'text/plain', hasRequestedType: true, size: 5, name: null },
    ]);
    mockDocumentPicker.keepLocalCopy.mockImplementationOnce(async ({ files }: { files: { fileName: string }[] }) => {
      const localUri = `file:///cache/${files[0].fileName}`;
      mockFiles.set(localUri.replace('file://', ''), { size: 5, base64: 'aGVsbG8=', utf8: 'hello' });
      return [{ status: 'success', localUri }];
    });
    const file = await pickNativeDocument();
    expect(file).toMatchObject({ name: 'attachment', mimeType: 'text/plain', textContent: 'hello' });
    expect(mockDocumentPicker.keepLocalCopy.mock.calls[0][0].files[0].fileName).toMatch(/^evesense-.+-attachment$/);
  });

  test('online dictation starts without on-device mode; the 12 s guard reports no start', async () => {
    jest.useFakeTimers();
    const options = callbacks();
    const session = await createNativeDictation(options);
    await session.start();
    expect(SpeechRecognizer.onDeviceRecognitionAvailable).not.toHaveBeenCalled();
    expect(jest.mocked(SpeechRecognizer.startListening).mock.calls[0][0]).toMatchObject({ locale: 'vi-VN', onDevice: undefined });
    jest.advanceTimersByTime(12000);
    expect(SpeechRecognizer.stopListening).toHaveBeenCalledTimes(1);
    expect(options.onError).toHaveBeenCalledWith(new Error('speechUnavailable'));
    session.dispose();
  });

  test('the 12 s guard stays quiet once the draft is no longer current', async () => {
    jest.useFakeTimers();
    const options = callbacks();
    const session = await createNativeDictation(options);
    await session.start();
    current = false;
    jest.advanceTimersByTime(12000);
    expect(options.onError).not.toHaveBeenCalled();
    expect(SpeechRecognizer.stopListening).not.toHaveBeenCalled();
  });

  test('offline dictation needs on-device recognition; normalised locales match', async () => {
    jest.mocked(SpeechRecognizer.onDeviceRecognitionAvailable).mockReturnValueOnce(false);
    const offline = await createNativeDictation({ ...callbacks(), offline: true });
    await expect(offline.start()).rejects.toThrow('offlineSpeechUnavailable');
    const ok = await createNativeDictation({ ...callbacks(), offline: true });
    await ok.start();
    expect(jest.mocked(SpeechRecognizer.startListening).mock.calls[0][0]).toMatchObject({ onDevice: 'require' });
    ok.dispose();
  });

  test('a draft closed during the permission prompt or locale check never listens', async () => {
    const online = await createNativeDictation(callbacks());
    current = false;
    await online.start();
    current = true;
    jest.mocked(SpeechRecognizer.getSupportedLocales).mockImplementationOnce(async () => {
      current = false;
      return { locales: [], installedLocales: ['vi-VN'] } as never;
    });
    const offline = await createNativeDictation({ ...callbacks(), offline: true });
    await offline.start();
    expect(SpeechRecognizer.startListening).not.toHaveBeenCalled();
  });

  test('ready: current drafts get onReady and a 60 s cap; stale drafts stop listening', async () => {
    jest.useFakeTimers();
    const options = callbacks();
    await createNativeDictation(options);
    recognizer.onReadyForSpeech?.();
    expect(options.onReady).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(60000);
    expect(SpeechRecognizer.stopListening).toHaveBeenCalledTimes(1);

    recognizer.onReadyForSpeech?.();
    current = false;
    jest.advanceTimersByTime(60000);
    expect(SpeechRecognizer.stopListening).toHaveBeenCalledTimes(1);

    recognizer.onReadyForSpeech?.();
    expect(options.onReady).toHaveBeenCalledTimes(2);
    expect(SpeechRecognizer.stopListening).toHaveBeenCalledTimes(2);
  });

  test('results, stops, errors and denials are dropped for a stale draft', async () => {
    jest.useFakeTimers();
    const options = callbacks();
    await createNativeDictation(options);
    current = false;
    recognizer.onResult?.(['  ']);
    recognizer.onRecordingStopped?.();
    jest.advanceTimersByTime(1000);
    recognizer.onError?.(SpeechRecognitionError.OnDeviceNotSupported);
    recognizer.onPermissionDenied?.();
    expect(options.onText).not.toHaveBeenCalled();
    expect(options.onStop).not.toHaveBeenCalled();
    expect(options.onError).not.toHaveBeenCalled();
  });

  test('text received before the stop skips the no-speech notice; other errors are generic', async () => {
    jest.useFakeTimers();
    const options = callbacks();
    await createNativeDictation(options);
    recognizer.onResult?.(['xin', 'chào']);
    expect(options.onText).toHaveBeenCalledWith('xin chào');
    recognizer.onResult?.(['']);
    expect(options.onText).toHaveBeenLastCalledWith('');
    recognizer.onRecordingStopped?.();
    expect(options.onStop).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1000);
    expect(options.onError).not.toHaveBeenCalled();
    recognizer.onError?.((SpeechRecognitionError as unknown as { Network: number }).Network);
    expect(options.onError).toHaveBeenCalledWith(new Error('speechUnavailable'));
    recognizer.onPermissionDenied?.();
    expect(options.onError).toHaveBeenLastCalledWith(new Error('microphoneDenied'));
  });

  test('the no-speech notice is dropped when the draft closes before it fires', async () => {
    jest.useFakeTimers();
    const options = callbacks();
    await createNativeDictation(options);
    recognizer.onRecordingStopped?.();
    current = false;
    jest.advanceTimersByTime(1000);
    expect(options.onError).not.toHaveBeenCalled();
  });
});

describe('evidenceArchive', () => {
  const PNG =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
  const timestamp = '2026-11-05T03:00:00.000Z';
  const settings: EvidenceArchiveSettings = {
    enabled: true,
    destination: 'both',
    policyId: 'expense-evidence-v1',
    includeConversation: true,
    includeImages: true,
  };
  const base: ArchiveInput = { eventId: 'event-1', title: 'Proof', settings };
  const receipt: ArchiveReceipt = {
    timestamp,
    processingState: 'completed',
    httpStatus: 200,
    cloudFileIds: ['file_one'],
    reply: { id: 'reply', role: 'assistant', text: 'Saved', timestamp },
  };

  const byteString = (bytes: Uint8Array) => Array.from(bytes, byte => String.fromCharCode(byte)).join('');
  const encodeText = (text: string) =>
    Uint8Array.from(unescape(encodeURIComponent(text)), char => char.charCodeAt(0));
  const decodeText = (bytes: Uint8Array) => decodeURIComponent(escape(byteString(bytes)));
  const { Buffer: NodeBuffer } = require('buffer');
  const decodeBase64 = (value: string): Uint8Array => Uint8Array.from(NodeBuffer.from(value, 'base64'));

  function harness() {
    const disk = new Map<string, Uint8Array | null>();
    let state: EvidenceArchiveEntry[] = [];
    const readBuffer = (path: string) => {
      const value = disk.get(path);
      if (!value) throw new Error('not found');
      return value;
    };
    const fs: ArchiveFilePort = {
      mkdir: async path => {
        disk.set(path, null);
      },
      exists: async path => disk.has(path),
      write: async (path, value, encoding) => {
        disk.set(path, encoding === 'base64' ? decodeBase64(value) : encodeText(value));
      },
      read: async path => decodeText(readBuffer(path)),
      size: async path => readBuffer(path).length,
      hash: async path => hashString(byteString(readBuffer(path))),
      freeBytes: async () => 1024 ** 3,
      usedBytes: async () => [...disk.values()].reduce((sum, value) => sum + (value?.length ?? 0), 0),
      uri: path => `file:///archives/${path}`,
      move: async (from, to) => {
        for (const [key, value] of [...disk])
          if (key === from || key.startsWith(from + '/')) {
            disk.set(to + key.slice(from.length), value);
            disk.delete(key);
          }
      },
      remove: async path => {
        for (const key of [...disk.keys()]) if (key === path || key.startsWith(path + '/')) disk.delete(key);
      },
    };
    const index: ArchiveIndexPort = {
      read: () => state,
      replace: async next => {
        state = parseStoredEvidenceArchiveEntries(next);
      },
    };
    return { fs, index, disk, archive: createEvidenceArchive(fs, index) };
  }

  test('a note becomes the only message when no conversation is given; a blank note adds none', async () => {
    const h = harness();
    const saved = await h.archive.save({ ...base, note: 'Lunch 50k' });
    expect((await h.archive.read(saved.id)).messages).toEqual([
      expect.objectContaining({ id: 'note', role: 'user', text: 'Lunch 50k' }),
    ]);
    const blank = await h.archive.save({ ...base, eventId: 'event-2', note: '   ' });
    expect((await h.archive.read(blank.id)).messages).toEqual([]);
  });

  test('photo sizes account for one, two or no padding characters; the MIME type defaults to JPEG', async () => {
    const h = harness();
    const two = await h.archive.save({ ...base, imageBase64: '/9j/4A==' });
    const none = await h.archive.save({ ...base, eventId: 'event-2', imageBase64: '/9j/4AAA' });
    const one = await h.archive.save({ ...base, eventId: 'event-3', imageBase64: PNG, imageMimeType: 'image/png' });
    expect((await h.archive.read(two.id)).files[0]).toMatchObject({ mimeType: 'image/jpeg', bytes: 4, localName: 'media-0.jpg' });
    expect((await h.archive.read(none.id)).files[0].bytes).toBe(6);
    expect((await h.archive.read(one.id)).files[0].bytes).toBe(decodeBase64(PNG).length);
  });

  test('a photo that does not match its MIME type is refused', async () => {
    const h = harness();
    await expect(h.archive.save({ ...base, imageBase64: '/9j/4A==', imageMimeType: 'image/png' })).rejects.toThrow(
      'invalidArchiveImage',
    );
    expect(h.index.read()).toEqual([]);
  });

  test('local-only archives are marked saved, including after the receipt', async () => {
    const h = harness();
    const saved = await h.archive.save({ ...base, settings: { ...settings, destination: 'local' } });
    expect(saved.status).toBe('local_saved');
    await expect(h.archive.finish(saved.id, receipt, false)).resolves.toMatchObject({ status: 'local_saved' });
  });

  test('a second receipt replaces the first and the byte count follows', async () => {
    const h = harness();
    const saved = await h.archive.save(base);
    const other = await h.archive.save({ ...base, eventId: 'event-2' });
    const first = await h.archive.finish(saved.id, receipt, false);
    expect(first.status).toBe('cloud_pending');
    const second = await h.archive.finish(saved.id, { ...receipt, cloudFileIds: ['file_two'] }, true);
    expect(second.status).toBe('cloud_saved');
    expect(h.disk.has(`${saved.id}/${first.receiptId}.json`)).toBe(false);
    expect(second.bytes).toBe(first.bytes);
    expect(h.index.read().find(item => item.id === other.id)).toEqual(other);
  });

  test('re-saving an unsent event replaces its revision and old receipt', async () => {
    const h = harness();
    const first = await h.archive.save(base);
    const withReceipt = await h.archive.finish(first.id, receipt, false);
    const second = await h.archive.save({ ...base, title: 'Proof v2' });
    expect(second.id).toBe(first.id);
    expect(second.createdAt).toBe(first.createdAt);
    expect(h.disk.has(`${first.id}/${first.revisionId}/manifest.json`)).toBe(false);
    expect(h.disk.has(`${first.id}/${withReceipt.receiptId}.json`)).toBe(false);
    // The old revision is already gone: cleaning it again is a quiet no-op.
    h.disk.delete(`${first.id}/${second.revisionId}`);
    for (const key of [...h.disk.keys()]) if (key.startsWith(`${first.id}/${second.revisionId}/`)) h.disk.delete(key);
    await expect(h.archive.save({ ...base, title: 'Proof v3' })).resolves.toMatchObject({ title: 'Proof v3' });
  });

  test('200 records fill the archive for a new event', async () => {
    const h = harness();
    const saved = await h.archive.save(base);
    const many = Array.from({ length: 200 }, (_, n) => ({ ...saved, id: `session-${n.toString(16).padStart(8, '0')}`, eventId: `e-${n}`, bytes: 1 }));
    await h.index.replace(many);
    await expect(h.archive.save({ ...base, eventId: 'new-event' })).rejects.toThrow('archiveFull');
  });

  test('an existing session folder or a short write is reported as corrupt and cleaned up', async () => {
    const h = harness();
    jest.spyOn(h.fs, 'exists').mockResolvedValueOnce(true);
    await expect(h.archive.save(base)).rejects.toThrow('archiveCorrupt');

    jest.spyOn(h.fs, 'size').mockResolvedValueOnce(1);
    await expect(h.archive.save({ ...base, imageBase64: PNG, imageMimeType: 'image/png' })).rejects.toThrow(
      'archiveCorrupt',
    );
    expect([...h.disk.keys()]).toEqual([]);
  });

  test('a manifest from another event is corrupt for finish and read', async () => {
    const h = harness();
    const saved = await h.archive.save(base);
    const path = `${saved.id}/${saved.revisionId}/manifest.json`;
    const manifest = JSON.parse(decodeText(h.disk.get(path)!));
    h.disk.set(path, encodeText(JSON.stringify({ ...manifest, eventId: 'someone-else' })));
    await expect(h.archive.finish(saved.id, receipt, true)).rejects.toThrow('archiveCorrupt');
    await expect(h.archive.read(saved.id)).rejects.toThrow('archiveCorrupt');
  });

  test('marking one record leaves the others unchanged', async () => {
    const h = harness();
    const a = await h.archive.save(base);
    const b = await h.archive.save({ ...base, eventId: 'event-2' });
    await h.archive.markAttempted(a.id);
    expect(h.index.read().find(item => item.id === a.id)?.attempted).toBe(true);
    expect(h.index.read().find(item => item.id === b.id)).toEqual(b);
  });

  test('a failed trash removal restores the record among others', async () => {
    const h = harness();
    const a = await h.archive.save(base);
    const b = await h.archive.save({ ...base, eventId: 'event-2' });
    jest.spyOn(h.fs, 'remove').mockRejectedValueOnce(new Error('busy'));
    await expect(h.archive.remove(a.id)).rejects.toThrow('busy');
    expect(h.index.read().map(item => item.id).sort()).toEqual([a.id, b.id].sort());
  });
});

describe('dispatcher', () => {
  const stamp = '2026-11-05T03:00:00.000Z';
  const PNG =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
  const err = (key: string, values?: Record<string, unknown>) => i18n.t(`evesense.delivery.errors.${key}`, values);
  const task: QuickTask = {
    id: 'task-1',
    name: 'Expense',
    templateId: 'expense',
    templateVersion: 1,
    pinned: false,
    reviewBeforeRun: true,
    includeNote: true,
    feedbackEnabled: true,
    createdAt: stamp,
    updatedAt: stamp,
  };
  const make: AutomationConnection = {
    id: 'make',
    name: 'Make',
    provider: 'make',
    webhookUrl: 'https://hook.example.com/x',
    createdAt: stamp,
    updatedAt: stamp,
  };
  const originalFetch = globalThis.fetch;
  let fetchMock: jest.Mock;

  beforeEach(async () => {
    mockCompress.mockReset();
    mockCompress.mockResolvedValue(undefined);
    fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({}) });
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await offlineQueue.clearAll();
  });
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  describe('testConnectionPing', () => {
    test('non-HTTP addresses and unparsable HTTP addresses are invalid', async () => {
      await expect(testConnectionPing({ provider: 'make', webhookUrl: 'ftp://x.test' })).resolves.toEqual({
        success: false,
        code: 'invalidUrl',
        message: err('invalidUrl'),
      });
      await expect(testConnectionPing({ provider: 'make', webhookUrl: '   ' })).resolves.toMatchObject({ success: false });
      await expect(testConnectionPing({ provider: 'make', webhookUrl: 'https://' })).resolves.toEqual({
        success: false,
        code: 'invalidUrl',
        message: err('invalidUrl'),
      });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    test('timeouts, missing crypto and other failures each get their own message', async () => {
      const abort = new Error('aborted');
      abort.name = 'AbortError';
      fetchMock.mockRejectedValueOnce(abort).mockRejectedValueOnce(new CryptoUnavailableError()).mockRejectedValueOnce('boom');
      const input = { provider: 'make' as const, webhookUrl: make.webhookUrl };
      await expect(testConnectionPing(input)).resolves.toEqual({ success: false, code: 'timeout', message: err('timeout', { seconds: 10 }) });
      await expect(testConnectionPing(input)).resolves.toEqual({ success: false, code: 'cryptoUnavailable', message: err('cryptoUnavailable') });
      await expect(testConnectionPing(input)).resolves.toEqual({ success: false, code: 'network', message: err('network') });
    });
  });

  describe('dispatchTaskEvent', () => {
    test('a raw base64 photo uses its declared MIME type', async () => {
      await dispatchTaskEvent(make, task, { imageBase64: PNG, imageMimeType: 'image/png', transcript: 'x' });
      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.image).toEqual({ base64: PNG, mimeType: 'image/png' });
    });

    test('archiving with the conversation on but none given sends an empty conversation', async () => {
      const archived = {
        ...task,
        archive: {
          enabled: true,
          destination: 'both',
          policyId: 'expense-evidence-v1',
          includeConversation: true,
          includeImages: false,
        } satisfies EvidenceArchiveSettings,
      };
      await dispatchTaskEvent(make, archived, { transcript: 'x' });
      expect(JSON.parse(fetchMock.mock.calls[0][1].body).conversation).toEqual([]);
    });

    test('a connection without an address, or a Gateway missing its key, sends nothing', async () => {
      await expect(dispatchTaskEvent({ ...make, webhookUrl: '  ' }, task, { transcript: 'x' })).resolves.toEqual({
        success: false,
        message: err('missingUrl'),
      });
      await expect(
        dispatchTaskEvent({ ...make, provider: 'gateway', encryptionEnabled: true, encryptionKey: ' ' }, task, {}),
      ).resolves.toEqual({ success: false, message: err('gatewayKeyMissing') });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    test('an invalid stored address keeps the capture as failed with the parsed expense', async () => {
      const result = await dispatchTaskEvent({ ...make, webhookUrl: 'not a url' }, task, {
        transcript: 'Cà phê 45k',
        inferredIntent: 'expense',
        routingMode: 'hybrid_auto',
      });
      expect(result).toEqual({
        success: false,
        delivery: 'queued',
        message: `${err('invalidUrl')} ${err('keptCheckSettings')}`,
      });
      const [queued] = await offlineQueue.getQueue();
      expect(queued.status).toBe('failed');
      expect(queued.localResult).toMatchObject({ fallbackOffline: true });
      expect(fetchMock).not.toHaveBeenCalled();
    });

    test('an invalid address on resend, or a failing queue, is reported without queueing', async () => {
      await expect(
        dispatchTaskEvent({ ...make, webhookUrl: 'not a url' }, task, { transcript: 'x' }, { queueOnFailure: false }),
      ).resolves.toEqual({ success: false, message: `${err('invalidUrl')} ${err('stillQueued')}` });
      jest.spyOn(offlineQueue, 'enqueue').mockRejectedValueOnce(new Error('full'));
      await expect(
        dispatchTaskEvent({ ...make, webhookUrl: 'http://public.example.com/x' }, task, { transcript: 'x' }),
      ).resolves.toEqual({ success: false, delivery: undefined, message: `${err('publicHttp')} ${err('queueFailed')}` });
    });

    test('an encrypted Gateway without a device id uses the default device id', async () => {
      const gateway: AutomationConnection = {
        ...make,
        provider: 'gateway',
        encryptionEnabled: true,
        encryptionKey: require('buffer').Buffer.alloc(32, 7).toString('base64'),
      };
      await dispatchTaskEvent(gateway, task, { transcript: 'x' });
      const init = fetchMock.mock.calls[0][1];
      expect(init.headers['x-evesense-encrypted']).toBe('true');
      expect(JSON.parse(init.body)).toMatchObject({ protocol: 'evesense-aead-v1', deviceId: 'dev_mobile' });
    });

    test('a raw base64 photo without a MIME type is read as JPEG', async () => {
      await dispatchTaskEvent(make, task, { imageBase64: '/9j/4A==', transcript: 'x' });
      expect(JSON.parse(fetchMock.mock.calls[0][1].body).image).toEqual({ base64: '/9j/4A==', mimeType: 'image/jpeg' });
    });

    test('an encrypted Gateway sends a photo as a JSON envelope even when multipart is set', async () => {
      const gateway: AutomationConnection = {
        ...make,
        provider: 'gateway',
        payloadFormat: 'multipart',
        deviceId: 'dev_9',
        encryptionEnabled: true,
        encryptionKey: require('buffer').Buffer.alloc(32, 7).toString('base64'),
      };
      await dispatchTaskEvent(gateway, task, { transcript: 'x', imageBase64: PNG, imageMimeType: 'image/png' });
      const init = fetchMock.mock.calls[0][1];
      expect(typeof init.body).toBe('string');
      expect(JSON.parse(init.body)).toMatchObject({ protocol: 'evesense-aead-v1', deviceId: 'dev_9' });
    });

    test('multipart without media stays JSON', async () => {
      await dispatchTaskEvent({ ...make, payloadFormat: 'multipart' }, task, { transcript: 'x' });
      const init = fetchMock.mock.calls[0][1];
      expect(typeof init.body).toBe('string');
      expect(init.headers['Content-Type']).toBe('application/json');
    });

    test('a reply for another event is flagged as a mismatch', async () => {
      fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => ({ eventId: 'other', status: 'SUCCESS' }) });
      const result = await dispatchTaskEvent(make, task, { transcript: 'x', eventId: 'mine' });
      expect(result).toMatchObject({
        success: false,
        processingState: 'unknown',
        message: i18n.t('evesense.delivery.mismatchResponse'),
      });
    });

    test('missing crypto during the send is reported without queueing a retry', async () => {
      fetchMock.mockRejectedValueOnce(new CryptoUnavailableError());
      await expect(dispatchTaskEvent(make, task, { transcript: 'x' })).resolves.toEqual({
        success: false,
        remoteAttempted: true,
        message: err('cryptoUnavailable'),
      });
    });

    test('a failure before the outbox write still queues the capture for retry', async () => {
      mockCompress.mockRejectedValueOnce(new Error('encoder crashed'));
      const result = await dispatchTaskEvent(make, task, { transcript: 'x', imageBase64: PNG, imageMimeType: 'image/png' });
      expect(result).toEqual({
        success: false,
        delivery: 'queued',
        remoteAttempted: false,
        message: `${err('network')} ${err('queuedForRetry')}`,
      });
      expect((await offlineQueue.getQueue())[0].status).toBe('pending');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    test('a timeout after the outbox write reports the timeout and keeps the copy', async () => {
      const abort = new Error('aborted');
      abort.name = 'AbortError';
      fetchMock.mockRejectedValueOnce(abort);
      const result = await dispatchTaskEvent(make, task, { transcript: 'x' });
      expect(result.delivery).toBe('queued');
      expect(result.message).toBe(`${err('timeout', { seconds: 30 })} ${err('queuedForRetry')}`);
    });
  });
});
