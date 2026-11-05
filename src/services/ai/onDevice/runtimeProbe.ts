import { Platform } from 'react-native';

export const LOCAL_RUNTIME_VERSION = '0.13.0-rc.9';
export interface NativeRuntimeSnapshot {
  status: 'ready' | 'unavailable' | 'unsupported';
  version: string;
  backendCount: number;
}
export interface RuntimeProbePort {
  installJsi(): Promise<void>;
  getBackendDevicesInfo(): Promise<unknown>;
}

/** Checks the native bridge only. Never initializes a model or downloads data. */
export function createRuntimeProbe(
  platform: string,
  load: () => RuntimeProbePort,
) {
  let pending: Promise<NativeRuntimeSnapshot> | undefined;
  return async (): Promise<NativeRuntimeSnapshot> => {
    const result = (status: NativeRuntimeSnapshot['status'], backendCount = 0) =>
      ({ status, version: LOCAL_RUNTIME_VERSION, backendCount });
    if (!['android', 'ios'].includes(platform)) return result('unsupported');
    if (!pending) {
      // JSI installation must not race when refresh and foreground overlap.
      pending = Promise.resolve().then(async () => {
        try {
          const runtime = load();
          await runtime.installJsi();
          const devices = await runtime.getBackendDevicesInfo();
          return result('ready', Array.isArray(devices) ? devices.length : 0);
        } catch {
          return result('unavailable');
        }
      });
      pending.finally(() => { pending = undefined; });
    }
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        pending,
        new Promise<NativeRuntimeSnapshot>(resolve => {
          timer = setTimeout(() => resolve(result('unavailable')), 3000);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };
}

export const readNativeRuntimeSnapshot = createRuntimeProbe(
  Platform.OS,
  () => require('llama.rn') as typeof import('llama.rn'),
);
