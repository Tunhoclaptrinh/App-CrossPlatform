import { NativeEventEmitter, Platform, Vibration } from 'react-native';
import type { AutomationConnection } from '@/types/evesense';
import {
  VAULT_MARKER,
  deleteConnectionSecrets,
  isVaultRef,
  migrateConnectionSecrets,
  resolveConnection,
  saveConnectionSecrets,
} from '@/services/security/connectionSecrets';
import {
  findInstalledModel,
  firstSentence,
  generateLocalReply,
  localModelInstaller,
  releaseLocalModel,
} from '@/services/ai/onDevice/localModel';
import { readDeviceAiSnapshot } from '@/services/ai/onDevice/deviceProbe';
import { GIB } from '@/services/ai/onDevice/compatibility';
import { MODEL_PACKAGES, modelFileName } from '@/services/ai/onDevice/modelPackages';
import type { ModelPackage } from '@/services/ai/onDevice/modelPackages';
import type { ModelArtifactPort } from '@/services/ai/onDevice/modelInstaller';
import * as device from '@/services/device/eveSenseDevice';
import { formatDataUri, generatePlaceholder, getImageExtension, isBase64Image, validateImageSize } from '@/utils/image';
import { checkFileConstraints, getMimeType, isDocumentFile, isImageFile } from '@/utils/file';
import { validators } from '@/utils/validators';
import { formatCurrency, formatDate, timeAgo, truncate } from '@/utils/formatters';

type VaultMock = {
  vaultSet: jest.Mock;
  vaultGet: jest.Mock;
  vaultDelete: jest.Mock;
};

let mockVault: VaultMock | undefined;
const mockGenerateSecret = jest.fn();
const mockInitLlama = jest.fn();
const mockReadFile = jest.fn();
const mockDf = jest.fn();
const mockRuntime = jest.fn();
const mockExists = jest.fn();
const mockSize = jest.fn();

jest.mock('@/services/security/nativeCrypto', () => ({
  getNativeCrypto: () => mockVault,
}));
jest.mock('@/services/security/signing', () => ({
  generateSecret: () => mockGenerateSecret(),
}));
jest.mock('llama.rn', () => ({
  initLlama: (...args: unknown[]) => mockInitLlama(...args),
}));
jest.mock('react-native-file-access', () => ({
  FileSystem: {
    readFile: (...args: unknown[]) => mockReadFile(...args),
    df: (...args: unknown[]) => mockDf(...args),
  },
}));
jest.mock('@/services/ai/onDevice/runtimeProbe', () => ({
  readNativeRuntimeSnapshot: () => mockRuntime(),
}));
jest.mock('@/services/ai/onDevice/modelFiles', () => ({
  modelFilePort: {
    exists: (...args: unknown[]) => mockExists(...args),
    size: (...args: unknown[]) => mockSize(...args),
    uri: (file: string) => `/models/${file}`,
  },
}));
// Captures the install guard so its device + runtime check can be called directly.
jest.mock('@/services/ai/onDevice/modelInstaller', () => ({
  createModelInstaller: (_port: unknown, guard: unknown) => ({ guard }),
}));

const osDescriptor = Object.getOwnPropertyDescriptor(Platform, 'OS');
const constantsDescriptor = Object.getOwnPropertyDescriptor(Platform, 'constants');

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

afterEach(() => {
  if (osDescriptor) Object.defineProperty(Platform, 'OS', osDescriptor);
  if (constantsDescriptor) Object.defineProperty(Platform, 'constants', constantsDescriptor);
  mockVault = undefined;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

function vault(stored: Record<string, string> = {}): VaultMock {
  return {
    vaultSet: jest.fn(async (name: string, value: string) => {
      stored[name] = value;
      return true;
    }),
    vaultGet: jest.fn(async (name: string) => stored[name] ?? null),
    vaultDelete: jest.fn(async () => true),
  };
}

function connection(overrides: Partial<AutomationConnection> = {}): AutomationConnection {
  return {
    id: 'c1',
    name: 'Hook',
    provider: 'n8n',
    webhookUrl: 'https://example.test/hook',
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    ...overrides,
  } as AutomationConnection;
}

describe('connectionSecrets', () => {
  test('without a vault the trimmed value is kept and blanks become undefined', async () => {
    mockVault = undefined;
    const result = await saveConnectionSecrets('c1', {
      authHeaderValue: '  token  ',
      encryptionKey: '   ',
    }, { authHeaderValue: undefined, encryptionKey: undefined, signingSecret: 'old' });
    expect(result).toEqual({ authHeaderValue: 'token', encryptionKey: undefined, signingSecret: 'old' });
  });

  test('with a vault, values are stored behind the marker and blanks are deleted', async () => {
    mockVault = vault();
    const result = await saveConnectionSecrets('c1', { authHeaderValue: ' tok ', encryptionKey: '' });
    expect(result).toEqual({ authHeaderValue: VAULT_MARKER, encryptionKey: undefined, signingSecret: undefined });
    expect(mockVault.vaultSet).toHaveBeenCalledWith('conn.c1.authHeaderValue', 'tok');
    expect(mockVault.vaultDelete).toHaveBeenCalledWith('conn.c1.encryptionKey');
    expect(isVaultRef(VAULT_MARKER)).toBe(true);
    expect(isVaultRef('plain')).toBe(false);
  });

  test('resolve returns undefined as is and swaps markers for vault values or undefined', async () => {
    await expect(resolveConnection(undefined)).resolves.toBeUndefined();
    mockVault = vault({ 'conn.c1.authHeaderValue': 'secret' });
    const resolved = await resolveConnection(
      connection({ authHeaderValue: VAULT_MARKER, encryptionKey: VAULT_MARKER, signingSecret: 'plain' }),
    );
    expect(resolved.authHeaderValue).toBe('secret');
    expect(resolved.encryptionKey).toBeUndefined();
    expect(resolved.signingSecret).toBe('plain');
  });

  test('resolve without a vault clears markers instead of leaking them', async () => {
    mockVault = undefined;
    const resolved = await resolveConnection(connection({ authHeaderValue: VAULT_MARKER }));
    expect(resolved.authHeaderValue).toBeUndefined();
  });

  test('delete is a no-op without a vault and removes every field with one', async () => {
    await expect(deleteConnectionSecrets('c1')).resolves.toBeUndefined();
    mockVault = vault();
    await deleteConnectionSecrets('c9');
    expect(mockVault.vaultDelete.mock.calls.map(call => call[0])).toEqual([
      'conn.c9.authHeaderValue',
      'conn.c9.encryptionKey',
      'conn.c9.signingSecret',
    ]);
  });

  test('migration needs a vault', async () => {
    const list = [connection({ authHeaderValue: 'raw' })];
    await expect(migrateConnectionSecrets(list)).resolves.toEqual({ connections: list, changed: false });
  });

  test('migration skips devices and migrated rows, moves plain secrets and adds a signing secret', async () => {
    mockVault = vault();
    mockGenerateSecret.mockResolvedValue('fresh-secret');
    const deviceRow = connection({ id: 'd1', provider: 'device' as AutomationConnection['provider'] });
    const done = connection({ id: 'ok', signingSecret: VAULT_MARKER, authHeaderValue: VAULT_MARKER });
    const legacy = connection({ id: 'old', authHeaderValue: 'raw-token' });
    const { connections, changed } = await migrateConnectionSecrets([deviceRow, done, legacy]);
    expect(changed).toBe(true);
    expect(connections[0]).toBe(deviceRow);
    expect(connections[1]).toBe(done);
    expect(connections[2]).toMatchObject({ id: 'old', authHeaderValue: VAULT_MARKER, signingSecret: VAULT_MARKER });
    expect(mockVault.vaultSet).toHaveBeenCalledWith('conn.old.authHeaderValue', 'raw-token');
    expect(mockVault.vaultSet).toHaveBeenCalledWith('conn.old.signingSecret', 'fresh-secret');
  });

  test('migration reports no change when every row is already safe', async () => {
    mockVault = vault();
    const done = connection({ signingSecret: VAULT_MARKER });
    await expect(migrateConnectionSecrets([done])).resolves.toEqual({ connections: [done], changed: false });
  });
});

describe('deviceProbe default port', () => {
  test('android reads /proc/meminfo and free disk through the file system', async () => {
    setOS('android');
    Object.defineProperty(Platform, 'constants', { configurable: true, get: () => ({ Model: 'Pixel 8' }) });
    mockReadFile.mockResolvedValue('MemTotal:       8000000 kB\nMemAvailable:   4000000 kB\n');
    mockDf.mockResolvedValue({ internal_free: 5 * GIB });
    const snapshot = await readDeviceAiSnapshot();
    expect(mockReadFile).toHaveBeenCalledWith('/proc/meminfo', 'utf8');
    expect(snapshot).toMatchObject({
      platform: 'android',
      deviceName: 'Pixel 8',
      totalMemoryBytes: 8000000 * 1024,
      availableMemoryBytes: 4000000 * 1024,
      freeDiskBytes: 5 * GIB,
    });
  });

  test('ios has no memory reading; zero disk counts as unknown', async () => {
    setOS('ios');
    mockReadFile.mockClear();
    mockDf.mockResolvedValue({ internal_free: 0 });
    const snapshot = await readDeviceAiSnapshot();
    expect(mockReadFile).not.toHaveBeenCalled();
    expect(snapshot.platform).toBe('ios');
    expect(snapshot.deviceName).toBe('ios');
    expect(snapshot.totalMemoryBytes).toBeUndefined();
    expect(snapshot.freeDiskBytes).toBeUndefined();
  });

  test('other platforms report "other" and keep the OS as the device name', async () => {
    setOS('web');
    mockDf.mockRejectedValue(new Error('no fs'));
    const snapshot = await readDeviceAiSnapshot();
    expect(snapshot).toMatchObject({ platform: 'other', deviceName: 'web', freeDiskBytes: undefined });
  });
});

describe('localModel', () => {
  const [small, qwen] = MODEL_PACKAGES;
  const guard = (localModelInstaller as unknown as { guard: { check(model: ModelPackage): Promise<boolean> } }).guard;

  beforeEach(async () => {
    await releaseLocalModel();
    mockInitLlama.mockReset();
    mockExists.mockReset();
    mockSize.mockReset();
  });

  test('the install guard needs a ready runtime and a device that fits', async () => {
    setOS('android');
    mockReadFile.mockResolvedValue('MemTotal:       8000000 kB\nMemAvailable:   4000000 kB\n');
    mockDf.mockResolvedValue({ internal_free: 8 * GIB });
    mockRuntime.mockResolvedValue({ status: 'unavailable', version: 'x', backendCount: 0 });
    await expect(guard.check(small)).resolves.toBe(false);
    mockRuntime.mockResolvedValue({ status: 'ready', version: 'x', backendCount: 1 });
    await expect(guard.check(small)).resolves.toBe(true);
  });

  test('an unreadable model entry counts as not installed', async () => {
    const files = {
      exists: jest.fn().mockRejectedValueOnce(new Error('io')).mockResolvedValue(true),
      size: jest.fn().mockResolvedValue(qwen.bytes),
      uri: (file: string) => `/m/${file}`,
    } as unknown as ModelArtifactPort;
    await expect(findInstalledModel(files)).resolves.toEqual({ model: qwen, path: `/m/${modelFileName(qwen)}` });
  });

  test('firstSentence is undefined when nothing is left after cleaning', () => {
    expect(firstSentence('<think>only</think>   ')).toBeUndefined();
  });

  test('empty notes and missing models give no reply', async () => {
    await expect(generateLocalReply('   ')).resolves.toBeUndefined();
    mockExists.mockResolvedValue(false);
    await expect(generateLocalReply('Bought a coffee')).resolves.toBeUndefined();
    expect(mockInitLlama).not.toHaveBeenCalled();
  });

  test('a runtime failure before the timer starts is swallowed', async () => {
    mockExists.mockImplementation(async (file: string) => file === modelFileName(qwen));
    mockSize.mockResolvedValue(qwen.bytes);
    mockInitLlama.mockRejectedValue(new Error('no runtime'));
    await expect(generateLocalReply('Bought a coffee this morning')).resolves.toBeUndefined();
  });

  test('the time limit stops the completion and gives no reply', async () => {
    jest.useFakeTimers();
    mockExists.mockImplementation(async (file: string) => file === modelFileName(qwen));
    mockSize.mockResolvedValue(qwen.bytes);
    const stopCompletion = jest.fn().mockRejectedValue(new Error('already stopped'));
    mockInitLlama.mockResolvedValue({
      completion: () => new Promise(() => undefined),
      stopCompletion,
      release: jest.fn().mockResolvedValue(undefined),
    });
    const pending = generateLocalReply('Bought a coffee this morning', 1000);
    for (let i = 0; i < 20 && mockInitLlama.mock.calls.length === 0; i += 1) {
      await Promise.resolve();
    }
    for (let i = 0; i < 10; i += 1) await Promise.resolve();
    jest.advanceTimersByTime(1000);
    await expect(pending).resolves.toBeUndefined();
    expect(stopCompletion).toHaveBeenCalledTimes(1);
  });
});

describe('eveSenseDevice without the native module', () => {
  test('every call degrades to unavailable', async () => {
    expect(device.isDeviceModuleAvailable()).toBe(false);
    await expect(device.pinCaptureWidget()).resolves.toBe(false);
    await expect(device.isShakeAvailable()).resolves.toBe(false);
    await expect(device.consumeWidgetAction()).resolves.toBeUndefined();
    await expect(device.scanQrCode()).resolves.toBe('unavailable');
    await expect(device.compressImageToWebp('abc')).resolves.toBeUndefined();
    await expect(device.speak('hi', 'female_warm')).resolves.toBe('unavailable');
    const unsubscribe = device.subscribeShake('low', jest.fn());
    expect(unsubscribe()).toBeUndefined();
    expect(() => device.stopSpeaking()).not.toThrow();
  });
});

describe('eveSenseDevice on android', () => {
  type DeviceModule = typeof import('@/services/device/eveSenseDevice');
  type Listener = (event?: { force?: number }) => void;

  function load(native: Record<string, jest.Mock>) {
    let loaded!: DeviceModule;
    const listeners: Listener[] = [];
    const remove = jest.fn();
    jest.isolateModules(() => {
      const rn = require('react-native');
      Object.defineProperty(rn.Platform, 'OS', { configurable: true, get: () => 'android' });
      rn.NativeModules.EveSenseDevice = native;
      loaded = require('@/services/device/eveSenseDevice');
    });
    // react-native getters resolve at call time from the main registry, so spy there.
    jest.spyOn(NativeEventEmitter.prototype, 'addListener').mockImplementation((...args: unknown[]) => {
      listeners.push(args[1] as Listener);
      return { remove } as never;
    });
    return { loaded, listeners, remove };
  }

  function nativeMock(overrides: Record<string, jest.Mock> = {}) {
    return {
      isShakeAvailable: jest.fn().mockResolvedValue(true),
      startShake: jest.fn().mockResolvedValue(true),
      stopShake: jest.fn(),
      speak: jest.fn().mockResolvedValue('ok'),
      stopSpeaking: jest.fn(),
      scanQr: jest.fn().mockResolvedValue('QR-1'),
      pinWidget: jest.fn().mockResolvedValue(true),
      compressToWebp: jest.fn().mockResolvedValue({ base64: 'w', bytes: 10, oversize: false, sha256: 'ab' }),
      addListener: jest.fn(),
      removeListeners: jest.fn(),
      ...overrides,
    };
  }

  test('widget pin, shake availability, QR and WebP use the native module', async () => {
    const native = nativeMock();
    const { loaded } = load(native);
    await expect(loaded.pinCaptureWidget()).resolves.toBe(true);
    await expect(loaded.isShakeAvailable()).resolves.toBe(true);
    await expect(loaded.scanQrCode()).resolves.toBe('QR-1');
    await expect(loaded.compressImageToWebp('b64')).resolves.toMatchObject({ base64: 'w' });
    expect(native.compressToWebp).toHaveBeenCalledWith('b64', 300 * 1024, 1280, 45);
  });

  test('native failures report false / undefined', async () => {
    const native = nativeMock({
      isShakeAvailable: jest.fn().mockRejectedValue(new Error('x')),
      compressToWebp: jest.fn().mockRejectedValue(new Error('x')),
      pinWidget: jest.fn().mockResolvedValue(undefined),
    });
    const { loaded } = load(native);
    await expect(loaded.isShakeAvailable()).resolves.toBe(false);
    await expect(loaded.compressImageToWebp('b64')).resolves.toBeUndefined();
    await expect(loaded.pinCaptureWidget()).resolves.toBe(false);
  });

  test('an unknown persona falls back to the warm voice tuning', async () => {
    const native = nativeMock();
    const { loaded } = load(native);
    await loaded.speak('Hi', 'robot' as never, 2, 'en-US');
    expect(native.speak).toHaveBeenCalledWith('Hi', 'en-US', 1.15, 2);
  });

  test('shake events pass the force (0 when missing); leaving restores the previous listener', () => {
    const native = nativeMock();
    const { loaded, listeners, remove } = load(native);
    const first = jest.fn();
    const second = jest.fn();
    const offFirst = loaded.subscribeShake('low', first);
    const offSecond = loaded.subscribeShake('high', second);
    listeners[0]({ force: 3.5 });
    listeners[1](undefined);
    expect(first).toHaveBeenCalledWith(3.5);
    expect(second).toHaveBeenCalledWith(0);

    offSecond();
    expect(native.startShake).toHaveBeenLastCalledWith(loaded.SHAKE_THRESHOLDS.low);
    expect(native.stopShake).not.toHaveBeenCalled();
    offSecond();
    expect(remove).toHaveBeenCalledTimes(1);
    offFirst();
    expect(native.stopShake).toHaveBeenCalledTimes(1);
  });
});

describe('haptics', () => {
  type Haptics = typeof import('@/utils/haptics');

  function load(os: string, permission: Promise<boolean> = Promise.resolve(true)) {
    let loaded!: Haptics['haptics'];
    let vibrate!: jest.SpyInstance;
    let cancel!: jest.SpyInstance;
    let store!: typeof import('@/hooks/useAppStore')['useAppStore'];
    jest.isolateModules(() => {
      const rn = require('react-native');
      Object.defineProperty(rn.Platform, 'OS', { configurable: true, get: () => os });
      jest.spyOn(rn.PermissionsAndroid, 'check').mockReturnValue(permission);
      loaded = require('@/utils/haptics').haptics;
      store = require('@/hooks/useAppStore').useAppStore;
    });
    // Platform.OS and Vibration are read at call time from the main registry.
    setOS(os);
    vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => undefined);
    vibrate.mockClear();
    cancel = jest.spyOn(Vibration, 'cancel').mockImplementation(() => undefined);
    return { haptics: loaded, vibrate, cancel, store };
  }

  const flush = () => new Promise<void>(resolve => setImmediate(() => resolve()));

  test('android uses per-pattern durations once the permission check passes', async () => {
    const { haptics, vibrate } = load('android');
    await flush();
    haptics.light();
    haptics.selection();
    haptics.medium();
    haptics.heavy();
    haptics.success();
    haptics.error();
    haptics.warning();
    expect(vibrate.mock.calls.map(call => call[0])).toEqual([
      10,
      8,
      25,
      45,
      [0, 15, 60, 25],
      [0, 35, 50, 35, 50, 40],
      [0, 20, 30, 20],
    ]);
  });

  test('android without the VIBRATE permission stays silent (denied or check failed)', async () => {
    const denied = load('android', Promise.resolve(false));
    await flush();
    denied.haptics.heavy();
    expect(denied.vibrate).not.toHaveBeenCalled();

    const failed = load('android', Promise.reject(new Error('no')));
    await flush();
    failed.haptics.heavy();
    expect(failed.vibrate).not.toHaveBeenCalled();
  });

  test('ios vibrates with the default pattern; disabled haptics skip it', () => {
    const { haptics, vibrate, store } = load('ios');
    haptics.success();
    haptics.selection();
    haptics.warning();
    expect(vibrate.mock.calls).toEqual([[], [], []]);
    store.setState({ hapticsEnabled: false });
    haptics.light();
    expect(vibrate).toHaveBeenCalledTimes(3);
  });

  test('a vibration error warns in dev only; cancel errors are ignored', () => {
    const { haptics, vibrate, cancel } = load('ios');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    vibrate.mockImplementation(() => {
      throw new Error('unsupported');
    });
    const dev = (globalThis as { __DEV__?: boolean }).__DEV__;
    try {
      (globalThis as { __DEV__?: boolean }).__DEV__ = true;
      haptics.medium();
      expect(warn).toHaveBeenCalledWith('[Haptics] Vibration not permitted or supported:', expect.any(Error));
      (globalThis as { __DEV__?: boolean }).__DEV__ = false;
      haptics.medium();
      expect(warn).toHaveBeenCalledTimes(1);
    } finally {
      (globalThis as { __DEV__?: boolean }).__DEV__ = dev;
    }
    cancel.mockImplementation(() => {
      throw new Error('x');
    });
    expect(() => haptics.cancel()).not.toThrow();
  });
});

describe('image utils', () => {
  test('data URIs, extensions, size limits and placeholders', () => {
    expect(formatDataUri('')).toBe('');
    expect(formatDataUri('data:image/png;base64,AA')).toBe('data:image/png;base64,AA');
    expect(formatDataUri('AA')).toBe('data:image/jpeg;base64,AA');
    expect(formatDataUri('AA', 'image/webp')).toBe('data:image/webp;base64,AA');
    expect(isBase64Image('')).toBe(false);
    expect(isBase64Image('data:image/png;base64,AA')).toBe(true);
    expect(isBase64Image('data:image/png,AA')).toBe(false);
    expect(validateImageSize(5 * 1024 * 1024)).toBe(true);
    expect(validateImageSize(5 * 1024 * 1024 + 1)).toBe(false);
    expect(validateImageSize(2 * 1024 * 1024, 1)).toBe(false);
    expect(validateImageSize(0)).toBe(false);
    expect(getImageExtension('')).toBe('jpg');
    expect(getImageExtension('https://x.test/a/Photo.PNG?size=2#top')).toBe('png');
    expect(getImageExtension('noext')).toBe('jpg');
    expect(generatePlaceholder()).toBe('https://placehold.co/300x200/2563eb/ffffff?text=300x200');
    expect(generatePlaceholder(64, 32, 'Hi there')).toBe('https://placehold.co/64x32/2563eb/ffffff?text=Hi%20there');
  });
});

describe('file utils', () => {
  test('mime lookup and categories', () => {
    expect(getMimeType('')).toBe('application/octet-stream');
    expect(getMimeType('report.PDF?dl=1#p2')).toBe('application/pdf');
    expect(getMimeType('archive.unknown')).toBe('application/octet-stream');
    expect(getMimeType('trailing.')).toBe('application/octet-stream');
    expect(isImageFile('a.webp')).toBe(true);
    expect(isImageFile('a.pdf')).toBe(false);
    expect(isDocumentFile('a.pdf')).toBe(true);
    expect(isDocumentFile('a.docx')).toBe(true);
    expect(isDocumentFile('a.xlsx')).toBe(true);
    expect(isDocumentFile('a.pptx')).toBe(true);
    expect(isDocumentFile('a.txt')).toBe(true);
    expect(isDocumentFile('a.csv')).toBe(true);
    expect(isDocumentFile('a.mp3')).toBe(false);
  });

  test('size and extension constraints', () => {
    expect(checkFileConstraints('a.png', 11 * 1024 * 1024)).toEqual({
      valid: false,
      error: 'Tệp vượt quá dung lượng tối đa cho phép (10 MB)',
    });
    expect(checkFileConstraints('a.png', 100, { allowedExtensions: [] })).toEqual({ valid: true });
    expect(checkFileConstraints('A.PNG', 100, { allowedExtensions: ['.png', 'JPG'] })).toEqual({ valid: true });
    expect(checkFileConstraints('a.gif', 100, { maxSizeInMb: 1, allowedExtensions: ['.png'] })).toEqual({
      valid: false,
      error: 'Định dạng tệp .gif không nằm trong danh sách cho phép (png)',
    });
    expect(checkFileConstraints('noext.', 100, { allowedExtensions: ['png'] })).toEqual({
      valid: false,
      error: 'Định dạng tệp . không nằm trong danh sách cho phép (png)',
    });
  });
});

describe('validators', () => {
  test('phone, empty, url and number rules', () => {
    expect(validators.isValidVietnamesePhone('')).toBe(false);
    expect(validators.isValidVietnamesePhone('+84 912 345 678')).toBe(true);
    expect(validators.isNotEmpty(null)).toBe(false);
    expect(validators.isNotEmpty(undefined)).toBe(false);
    expect(validators.isNotEmpty('   ')).toBe(false);
    expect(validators.isNotEmpty(' a ')).toBe(true);
    expect(validators.isValidUrl('')).toBe(false);
    expect(validators.isValidUrl('http://a.test')).toBe(true);
    expect(validators.isValidUrl('https://a.test')).toBe(true);
    expect(validators.isValidUrl('ftp://a.test')).toBe(false);
    expect(validators.isValidUrl('not a url')).toBe(false);
    expect(validators.isNumberOnly('')).toBe(false);
    expect(validators.isNumberOnly(' 123 ')).toBe(true);
    expect(validators.isNumberOnly('12a')).toBe(false);
  });
});

describe('formatters', () => {
  test('timeAgo walks seconds, minutes, hours, yesterday and days', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    const ago = (seconds: number) => timeAgo(Date.now() - seconds * 1000);
    expect(ago(5)).toBe('Vừa xong');
    expect(ago(45)).toBe('45 giây trước');
    expect(ago(5 * 60)).toBe('5 phút trước');
    expect(ago(3 * 3600)).toBe('3 giờ trước');
    expect(ago(30 * 3600)).toBe('Hôm qua');
    expect(ago(3 * 86400)).toBe('3 ngày trước');
    const old = Date.now() - 10 * 86400 * 1000;
    expect(timeAgo(old)).toBe(
      new Date(old).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }),
    );
  });

  test('defaults for truncate, currency and date', () => {
    const long = 'x'.repeat(60);
    expect(truncate(long)).toBe(`${'x'.repeat(50)}...`);
    expect(formatCurrency(1000)).toBe(new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(1000));
    const date = new Date(2026, 0, 2);
    expect(formatDate(date)).toBe(date.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }));
  });
});
