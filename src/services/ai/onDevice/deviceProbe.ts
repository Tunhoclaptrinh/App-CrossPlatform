import { Platform } from 'react-native';
import { parseMemoryInfo } from './compatibility';
import type { DeviceAiSnapshot } from './compatibility';

export interface DeviceProbePort {
  platform: DeviceAiSnapshot['platform'];
  deviceName: string;
  readMemoryInfo(): Promise<string>;
  freeDiskBytes(): Promise<number>;
}

function nativePort(): DeviceProbePort {
  const fileSystem = () =>
    (
      require('react-native-file-access') as typeof import('react-native-file-access')
    ).FileSystem;
  return {
    platform:
      Platform.OS === 'android' || Platform.OS === 'ios'
        ? Platform.OS
        : 'other',
    deviceName:
      Platform.OS === 'android' ? Platform.constants.Model : Platform.OS,
    // iOS has no /proc; unknown RAM blocks suggestions until a native probe is approved.
    readMemoryInfo: () =>
      Platform.OS === 'android'
        ? fileSystem().readFile('/proc/meminfo', 'utf8')
        : Promise.reject(new Error('memoryUnavailable')),
    freeDiskBytes: async () => (await fileSystem().df()).internal_free,
  };
}

async function bounded<T>(operation: () => Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(operation),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('probeTimeout')), 3000);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** A read-only snapshot. No preferences, model downloads, endpoint calls or identifiers. */
export async function readDeviceAiSnapshot(
  port: DeviceProbePort = nativePort(),
): Promise<DeviceAiSnapshot> {
  const [memory, disk] = await Promise.allSettled([
    bounded(() => port.readMemoryInfo()),
    bounded(() => port.freeDiskBytes()),
  ]);
  return {
    platform: port.platform,
    deviceName: port.deviceName,
    ...(memory.status === 'fulfilled' ? parseMemoryInfo(memory.value) : {}),
    freeDiskBytes:
      disk.status === 'fulfilled' &&
      Number.isSafeInteger(disk.value) &&
      disk.value > 0
        ? disk.value
        : undefined,
    measuredAt: Date.now(),
  };
}
