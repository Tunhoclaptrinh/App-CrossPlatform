import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import {
  copyText,
  currentLocationText,
  editImage,
  hasCaptureTools,
  isUnmeteredNetwork,
  openCalendarEvent,
  recognizeText,
} from '@/services/device/captureTools';
import { modelFilePort } from '@/services/ai/onDevice/modelFiles';
import type { ModelPackage } from '@/services/ai/onDevice/modelPackages';

const mockFs = {
  exists: jest.fn(),
  mkdir: jest.fn(),
  stat: jest.fn(),
  hash: jest.fn(),
  mv: jest.fn(),
  unlink: jest.fn(),
  fetchManaged: jest.fn(),
};
jest.mock('react-native-file-access', () => ({
  Dirs: { DocumentDir: '/data/docs' },
  FileSystem: {
    exists: (...args: unknown[]) => mockFs.exists(...args),
    mkdir: (...args: unknown[]) => mockFs.mkdir(...args),
    stat: (...args: unknown[]) => mockFs.stat(...args),
    hash: (...args: unknown[]) => mockFs.hash(...args),
    mv: (...args: unknown[]) => mockFs.mv(...args),
    unlink: (...args: unknown[]) => mockFs.unlink(...args),
    fetchManaged: (...args: unknown[]) => mockFs.fetchManaged(...args),
  },
}));

const originalOS = Platform.OS;
const setOS = (os: typeof Platform.OS) => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });

const mockNative = {
  recognizeText: jest.fn(),
  editImage: jest.fn(),
  copyText: jest.fn(),
  getLocation: jest.fn(),
  openCalendarEvent: jest.fn(),
  isUnmeteredNetwork: jest.fn(),
};

beforeEach(() => {
  Object.values(mockNative).forEach(fn => fn.mockReset());
  Object.values(mockFs).forEach(fn => fn.mockReset());
});

afterEach(() => {
  setOS(originalOS);
  delete NativeModules.EveSenseCapture;
  jest.restoreAllMocks();
});

describe('captureTools without the native module', () => {
  it.each(['ios', 'android'] as const)('on %s with no module, nothing is available', async os => {
    setOS(os);
    expect(hasCaptureTools()).toBe(false);
    await expect(recognizeText('b64')).rejects.toThrow('ocrUnavailable');
    await expect(editImage('b64', { rotate: 90 })).rejects.toThrow('editFailed');
    await expect(copyText('hi')).resolves.toBe(false);
    await expect(openCalendarEvent('t', 'n')).resolves.toBe(false);
    await expect(isUnmeteredNetwork()).resolves.toBe(true);
    await expect(currentLocationText()).resolves.toBeUndefined();
  });

  it('ignores a registered module on iOS', async () => {
    setOS('ios');
    NativeModules.EveSenseCapture = mockNative;
    expect(hasCaptureTools()).toBe(false);
    await expect(recognizeText('b64')).rejects.toThrow('ocrUnavailable');
    await expect(copyText('hi')).resolves.toBe(false);
    expect(mockNative.recognizeText).not.toHaveBeenCalled();
    expect(mockNative.copyText).not.toHaveBeenCalled();
  });

  it('does not ask for location permission when unavailable', async () => {
    setOS('android');
    const request = jest.spyOn(PermissionsAndroid, 'request');
    await currentLocationText();
    expect(request).not.toHaveBeenCalled();
  });
});

describe('captureTools on Android with the native module', () => {
  beforeEach(() => {
    setOS('android');
    NativeModules.EveSenseCapture = mockNative;
  });

  it('reports the tools as available', () => {
    expect(hasCaptureTools()).toBe(true);
  });

  it('recognizes text through the module', async () => {
    mockNative.recognizeText.mockResolvedValue('Total 120.000');
    await expect(recognizeText('abc')).resolves.toBe('Total 120.000');
    expect(mockNative.recognizeText).toHaveBeenCalledWith('abc');
  });

  it('propagates OCR failures', async () => {
    mockNative.recognizeText.mockRejectedValue(new Error('mlkit'));
    await expect(recognizeText('abc')).rejects.toThrow('mlkit');
  });

  it('passes edits to the module and returns the edited image', async () => {
    const edits = {
      rotate: 270,
      crop: { x: 0.1, y: 0.2, width: 0.5, height: 0.5 },
      covers: [{ x: 0, y: 0, width: 0.1, height: 0.1 }],
      strokes: [[{ x: 0, y: 0 }, { x: 1, y: 1 }]],
    };
    mockNative.editImage.mockResolvedValue({ base64: 'out', width: 10, height: 20 });
    await expect(editImage('in', edits)).resolves.toEqual({ base64: 'out', width: 10, height: 20 });
    expect(mockNative.editImage).toHaveBeenCalledWith('in', edits);
  });

  it('propagates edit failures', async () => {
    mockNative.editImage.mockRejectedValue(new Error('oom'));
    await expect(editImage('in', {})).rejects.toThrow('oom');
  });

  it.each([true, false])('copyText returns the module result %s', async value => {
    mockNative.copyText.mockResolvedValue(value);
    await expect(copyText('hello')).resolves.toBe(value);
    expect(mockNative.copyText).toHaveBeenCalledWith('hello');
  });

  it('copyText treats a null native result as false', async () => {
    mockNative.copyText.mockResolvedValue(null);
    await expect(copyText('x')).resolves.toBe(false);
  });

  it('openCalendarEvent forwards title and notes', async () => {
    mockNative.openCalendarEvent.mockResolvedValue(true);
    await expect(openCalendarEvent('Pay rent', 'Due on 5th')).resolves.toBe(true);
    expect(mockNative.openCalendarEvent).toHaveBeenCalledWith('Pay rent', 'Due on 5th');
  });

  it('openCalendarEvent treats an undefined native result as false', async () => {
    mockNative.openCalendarEvent.mockResolvedValue(undefined);
    await expect(openCalendarEvent('a', 'b')).resolves.toBe(false);
  });

  it('isUnmeteredNetwork reports a metered network', async () => {
    mockNative.isUnmeteredNetwork.mockResolvedValue(false);
    await expect(isUnmeteredNetwork()).resolves.toBe(false);
  });

  it('isUnmeteredNetwork defaults to true on a null native result', async () => {
    mockNative.isUnmeteredNetwork.mockResolvedValue(null);
    await expect(isUnmeteredNetwork()).resolves.toBe(true);
  });

  describe('currentLocationText', () => {
    it('asks for coarse location and formats to 4 decimals', async () => {
      const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
      mockNative.getLocation.mockResolvedValue({ latitude: 21.028511, longitude: 105.85421999 });
      await expect(currentLocationText()).resolves.toBe('21.0285, 105.8542');
      expect(request).toHaveBeenCalledWith(PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION);
    });

    it('formats negative and integer coordinates', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
      mockNative.getLocation.mockResolvedValue({ latitude: -33.5, longitude: 0 });
      await expect(currentLocationText()).resolves.toBe('-33.5000, 0.0000');
    });

    it.each(['denied', 'never_ask_again'])('returns undefined without reading location when %s', async result => {
      jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(result as never);
      await expect(currentLocationText()).resolves.toBeUndefined();
      expect(mockNative.getLocation).not.toHaveBeenCalled();
    });

    it('returns undefined when the position is unknown', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
      mockNative.getLocation.mockResolvedValue(null);
      await expect(currentLocationText()).resolves.toBeUndefined();
    });

    it('propagates native location errors', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(PermissionsAndroid.RESULTS.GRANTED);
      mockNative.getLocation.mockRejectedValue(new Error('gps off'));
      await expect(currentLocationText()).rejects.toThrow('gps off');
    });
  });
});

describe('modelFilePort', () => {
  const ROOT = '/data/docs/models';
  const model = { url: 'https://cdn.example.com/model.gguf' } as ModelPackage;

  describe('mkdir', () => {
    it('creates the models folder when missing', async () => {
      mockFs.exists.mockResolvedValue(false);
      mockFs.mkdir.mockResolvedValue(undefined);
      await modelFilePort.mkdir();
      expect(mockFs.exists).toHaveBeenCalledWith(ROOT);
      expect(mockFs.mkdir).toHaveBeenCalledWith(ROOT);
    });

    it('skips creation when the folder exists', async () => {
      mockFs.exists.mockResolvedValue(true);
      await modelFilePort.mkdir();
      expect(mockFs.mkdir).not.toHaveBeenCalled();
    });

    it('propagates mkdir errors', async () => {
      mockFs.exists.mockResolvedValue(false);
      mockFs.mkdir.mockRejectedValue(new Error('ENOSPC'));
      await expect(modelFilePort.mkdir()).rejects.toThrow('ENOSPC');
    });
  });

  it('exists checks the file inside the models folder', async () => {
    mockFs.exists.mockResolvedValue(true);
    await expect(modelFilePort.exists('a.gguf')).resolves.toBe(true);
    expect(mockFs.exists).toHaveBeenCalledWith(`${ROOT}/a.gguf`);
  });

  it('size returns the stat size', async () => {
    mockFs.stat.mockResolvedValue({ size: 4096, type: 'file' });
    await expect(modelFilePort.size('a.gguf')).resolves.toBe(4096);
    expect(mockFs.stat).toHaveBeenCalledWith(`${ROOT}/a.gguf`);
  });

  it('size propagates stat errors for a missing file', async () => {
    mockFs.stat.mockRejectedValue(new Error('ENOENT'));
    await expect(modelFilePort.size('missing')).rejects.toThrow('ENOENT');
  });

  it('hash uses SHA-256', async () => {
    mockFs.hash.mockResolvedValue('abc123');
    await expect(modelFilePort.hash('a.gguf')).resolves.toBe('abc123');
    expect(mockFs.hash).toHaveBeenCalledWith(`${ROOT}/a.gguf`, 'SHA-256');
  });

  it('move renames within the models folder', async () => {
    mockFs.mv.mockResolvedValue(undefined);
    await modelFilePort.move('a.part', 'a.gguf');
    expect(mockFs.mv).toHaveBeenCalledWith(`${ROOT}/a.part`, `${ROOT}/a.gguf`);
  });

  it('remove unlinks within the models folder', async () => {
    mockFs.unlink.mockResolvedValue(undefined);
    await modelFilePort.remove('a.part');
    expect(mockFs.unlink).toHaveBeenCalledWith(`${ROOT}/a.part`);
  });

  it('uri returns the absolute path', () => {
    expect(modelFilePort.uri('x.gguf')).toBe(`${ROOT}/x.gguf`);
  });

  describe('download', () => {
    type Managed = { cancel: jest.Mock; result: Promise<{ ok: boolean }> };
    function managed(result: Promise<{ ok: boolean }>): Managed {
      const value = { cancel: jest.fn(async () => undefined), result };
      mockFs.fetchManaged.mockReturnValue(value);
      return value;
    }

    it('downloads into the models folder and resolves ok', async () => {
      managed(Promise.resolve({ ok: true, status: 200 } as { ok: boolean }));
      const controller = new AbortController();
      await expect(modelFilePort.download(model, 'a.part', controller.signal, jest.fn())).resolves.toEqual({ ok: true });
      expect(mockFs.fetchManaged).toHaveBeenCalledWith(model.url, { path: `${ROOT}/a.part` }, expect.any(Function));
    });

    it('resolves ok:false for an unsuccessful response', async () => {
      managed(Promise.resolve({ ok: false }));
      await expect(modelFilePort.download(model, 'a.part', new AbortController().signal, jest.fn())).resolves.toEqual({
        ok: false,
      });
    });

    it('reports progress bytes', async () => {
      managed(Promise.resolve({ ok: true }));
      const progress = jest.fn();
      await modelFilePort.download(model, 'a.part', new AbortController().signal, progress);
      const onProgress = mockFs.fetchManaged.mock.calls[0][2] as (bytes: number, total: number) => void;
      onProgress(1024, 2048);
      onProgress(2048, 2048);
      expect(progress.mock.calls).toEqual([[1024], [2048]]);
    });

    it('rejects when the transfer fails', async () => {
      managed(Promise.reject(new Error('socket closed')));
      await expect(modelFilePort.download(model, 'a.part', new AbortController().signal, jest.fn())).rejects.toThrow(
        'socket closed',
      );
    });

    it('cancels immediately when the signal is already aborted', async () => {
      const controller = new AbortController();
      controller.abort();
      const value = managed(Promise.resolve({ ok: false }));
      await modelFilePort.download(model, 'a.part', controller.signal, jest.fn());
      expect(value.cancel).toHaveBeenCalledTimes(1);
    });

    it('cancels when the signal aborts mid-download and swallows cancel errors', async () => {
      let finish!: (v: { ok: boolean }) => void;
      const value = managed(new Promise(resolve => (finish = resolve)));
      value.cancel.mockRejectedValue(new Error('already done'));
      const controller = new AbortController();
      const pending = modelFilePort.download(model, 'a.part', controller.signal, jest.fn());
      expect(value.cancel).not.toHaveBeenCalled();
      controller.abort();
      expect(value.cancel).toHaveBeenCalledTimes(1);
      finish({ ok: false });
      await expect(pending).resolves.toEqual({ ok: false });
    });

    it('removes its abort listener after finishing', async () => {
      managed(Promise.resolve({ ok: true }));
      const controller = new AbortController();
      const add = jest.spyOn(controller.signal, 'addEventListener');
      const remove = jest.spyOn(controller.signal, 'removeEventListener');
      await modelFilePort.download(model, 'a.part', controller.signal, jest.fn());
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      expect(add).toHaveBeenCalledWith('abort', expect.any(Function));
      expect(remove).toHaveBeenCalledWith('abort', add.mock.calls[0][1]);
    });

    it('removes its abort listener after a failure too', async () => {
      managed(Promise.reject(new Error('x')));
      const controller = new AbortController();
      const remove = jest.spyOn(controller.signal, 'removeEventListener');
      await expect(modelFilePort.download(model, 'a.part', controller.signal, jest.fn())).rejects.toThrow('x');
      await new Promise<void>(resolve => setTimeout(resolve, 0));
      expect(remove).toHaveBeenCalledWith('abort', expect.any(Function));
    });
  });
});
