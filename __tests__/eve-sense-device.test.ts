type DeviceModule = typeof import('@/services/device/eveSenseDevice');

function loadOnAndroid(native: Record<string, jest.Mock> | undefined): DeviceModule {
  let loaded!: DeviceModule;
  jest.isolateModules(() => {
    // Configure the same react-native instance the isolated service will import.
    const rn = require('react-native');
    Object.defineProperty(rn.Platform, 'OS', { configurable: true, get: () => 'android' });
    rn.NativeModules.EveSenseDevice = native;
    loaded = require('@/services/device/eveSenseDevice');
  });
  return loaded;
}

function nativeMock() {
  return {
    isShakeAvailable: jest.fn().mockResolvedValue(true),
    startShake: jest.fn().mockResolvedValue(true),
    stopShake: jest.fn(),
    speak: jest.fn().mockResolvedValue('ok'),
    stopSpeaking: jest.fn(),
    addListener: jest.fn(),
    removeListeners: jest.fn(),
  };
}

test('higher sensitivity needs less force; personas have distinct tuning', () => {
  const device = loadOnAndroid(nativeMock());
  const { low, medium, high } = device.SHAKE_THRESHOLDS;
  expect(low).toBeGreaterThan(medium);
  expect(medium).toBeGreaterThan(high);
  expect(high).toBeGreaterThan(1); // never fires from gravity alone
  const pitches = Object.values(device.VOICE_TUNING).map(item => item.pitch);
  expect(new Set(pitches).size).toBe(pitches.length);
});

test('speaks with the persona tuning scaled by the speech rate setting', async () => {
  const native = nativeMock();
  const device = loadOnAndroid(native);
  await expect(device.speak('  Đã lưu  ', 'male_deep', 1.2)).resolves.toBe('ok');
  expect(native.speak).toHaveBeenCalledWith('Đã lưu', 'vi-VN', 0.8, 0.95 * 1.2);
  await expect(device.speak('   ', 'male_deep')).resolves.toBe('unavailable');
  expect(native.speak).toHaveBeenCalledTimes(1);
});

test('a native failure reports unavailable instead of throwing', async () => {
  const native = nativeMock();
  native.speak.mockRejectedValue(new Error('engine missing'));
  const device = loadOnAndroid(native);
  await expect(device.speak('Xin chào', 'female_warm')).resolves.toBe('unavailable');
});

test('shake subscription starts with the sensitivity threshold and cleans up', () => {
  const native = nativeMock();
  const device = loadOnAndroid(native);
  const unsubscribe = device.subscribeShake('high', jest.fn());
  expect(native.startShake).toHaveBeenCalledWith(device.SHAKE_THRESHOLDS.high);
  unsubscribe();
  expect(native.stopShake).toHaveBeenCalledTimes(1);
});

test('without the native module everything degrades quietly', async () => {
  const device = loadOnAndroid(undefined);
  expect(device.isDeviceModuleAvailable()).toBe(false);
  const unsubscribe = device.subscribeShake('medium', jest.fn());
  expect(() => unsubscribe()).not.toThrow();
  await expect(device.speak('Xin chào', 'female_warm')).resolves.toBe('unavailable');
  expect(() => device.stopSpeaking()).not.toThrow();
});
