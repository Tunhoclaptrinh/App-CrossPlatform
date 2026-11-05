import {
  assessLocalAi,
  GIB,
  parseMemoryInfo,
} from '@/services/ai/onDevice/compatibility';
import type { DeviceAiSnapshot } from '@/services/ai/onDevice/compatibility';
import { readDeviceAiSnapshot } from '@/services/ai/onDevice/deviceProbe';
import type { DeviceProbePort } from '@/services/ai/onDevice/deviceProbe';

const now = 100_000;
const capable: DeviceAiSnapshot = {
  platform: 'android',
  deviceName: 'QA device',
  totalMemoryBytes: 4 * GIB,
  availableMemoryBytes: 2 * GIB,
  freeDiskBytes: 4 * GIB,
  measuredAt: now,
};
test('current low-memory emulator retains built-in recognition and blocks installation', () => {
  const result = assessLocalAi(
    {
      ...capable,
      totalMemoryBytes: 1505432 * 1024,
      availableMemoryBytes: 457624 * 1024,
    },
    'vi',
    now,
  );
  expect(result).toMatchObject({
    selectedEngine: 'builtin_rules',
    canInstall: false,
    hardwareEligible: false,
  });
  expect(result.reasons).toEqual(['memoryLow', 'availableMemoryLow']);
  expect(result.suggestedModel?.id).toBe('qwen3-0.6b');
});
test('English can suggest a smaller model without recommending it for Vietnamese', () => {
  expect(assessLocalAi(capable, 'en-US', now).suggestedModel?.id).toBe(
    'smollm2-135m',
  );
  expect(assessLocalAi(capable, 'vi-VN', now).suggestedModel?.id).toBe(
    'qwen3-0.6b',
  );
});
test('sufficient RAM is not permission to install a model without a runtime', () => {
  expect(assessLocalAi(capable, 'vi', now)).toMatchObject({
    hardwareEligible: true,
    reasons: [],
    canInstall: false,
    selectedEngine: 'builtin_rules',
    runtimeStatus: 'not_integrated',
  });
});
test('storage space accounts for safe download and verification headroom', () => {
  expect(
    assessLocalAi({ ...capable, freeDiskBytes: GIB }, 'vi', now).reasons,
  ).toEqual(['diskLow']);
});
test('a linked runtime never bypasses hardware safety or enables an unwired installer', () => {
  expect(assessLocalAi(capable, 'vi', now, 'ready')).toMatchObject({
    runtimeStatus: 'ready', hardwareEligible: true, canInstall: false,
    selectedEngine: 'builtin_rules',
  });
  expect(assessLocalAi({...capable, availableMemoryBytes: 0.25 * GIB}, 'vi', now, 'ready')).toMatchObject({
    runtimeStatus: 'ready', hardwareEligible: false, canInstall: false,
  });
});
test.each([undefined, NaN, -1, Infinity, 1.5])(
  'invalid memory %s fails closed',
  bytes => {
    const result = assessLocalAi(
      { ...capable, totalMemoryBytes: bytes },
      'vi',
      now,
    );
    expect(result.hardwareEligible).toBe(false);
    expect(result.reasons).toContain('memoryUnknown');
  },
);
test('available memory cannot exceed physical RAM', () => {
  expect(
    assessLocalAi({ ...capable, availableMemoryBytes: 8 * GIB }, 'vi', now)
      .reasons,
  ).toContain('memoryUnknown');
});
test('unknown language, platform and stale/future snapshots are not treated as compatible', () => {
  expect(assessLocalAi(capable, 'xx', now).reasons).toContain(
    'unknownLanguage',
  );
  expect(
    assessLocalAi({ ...capable, platform: 'other' }, 'vi', now).reasons,
  ).toContain('unsupportedPlatform');
  expect(assessLocalAi(capable, 'vi', now + 60_001).reasons).toContain(
    'staleMeasurement',
  );
  expect(assessLocalAi(capable, 'vi', now - 1).reasons).toContain(
    'staleMeasurement',
  );
});
test('uses MemAvailable rather than MemFree and converts kB to bytes', () => {
  expect(
    parseMemoryInfo(
      'MemTotal: 1505432 kB\nMemFree: 10 kB\nMemAvailable: 457624 kB\n',
    ),
  ).toEqual({
    totalMemoryBytes: 1505432 * 1024,
    availableMemoryBytes: 457624 * 1024,
  });
});
test.each([
  'MemTotal: 100 kB\nMemFree: 50 kB',
  'MemTotal: 100 MB\nMemAvailable: 50 kB',
  'MemTotal: 100 kB\nMemTotal: 100 kB\nMemAvailable: 50 kB',
  'MemTotal: 100 kB\nMemAvailable: 101 kB',
  'MemTotal: 100 kB\nMemAvailable: 50 kB' + 'x'.repeat(65536),
])('malformed/inconsistent memory input is unknown', text => {
  expect(parseMemoryInfo(text)).toEqual({});
});
const port: DeviceProbePort = {
  platform: 'android',
  deviceName: 'QA',
  readMemoryInfo: async () => 'MemTotal: 1505432 kB\nMemAvailable: 457624 kB',
  freeDiskBytes: async () => 4 * GIB,
};
test('read-only probe returns independently measured RAM and free disk', async () => {
  expect(await readDeviceAiSnapshot(port)).toMatchObject({
    deviceName: 'QA',
    totalMemoryBytes: 1505432 * 1024,
    availableMemoryBytes: 457624 * 1024,
    freeDiskBytes: 4 * GIB,
  });
});
test('denied memory access preserves disk data and never assumes memory', async () => {
  const snapshot = await readDeviceAiSnapshot({
    ...port,
    readMemoryInfo: async () => {
      throw new Error('denied');
    },
  });
  expect(snapshot.totalMemoryBytes).toBeUndefined();
  expect(snapshot.freeDiskBytes).toBe(4 * GIB);
  expect(assessLocalAi(snapshot, 'vi').reasons).toContain('memoryUnknown');
});
test('failed or invalid disk measurement never authorizes model installation', async () => {
  const snapshot = await readDeviceAiSnapshot({
    ...port,
    freeDiskBytes: async () => NaN,
  });
  expect(assessLocalAi(snapshot, 'vi').reasons).toContain('diskUnknown');
});
test('a hung native probe is bounded and leaves resources unknown', async () => {
  jest.useFakeTimers();
  try {
    const pending = readDeviceAiSnapshot({
      ...port,
      readMemoryInfo: () => new Promise(() => {}),
    });
    await jest.advanceTimersByTimeAsync(3000);
    expect((await pending).totalMemoryBytes).toBeUndefined();
    expect(jest.getTimerCount()).toBe(0);
  } finally {
    jest.useRealTimers();
  }
});
