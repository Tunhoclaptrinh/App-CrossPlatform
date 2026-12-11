export {};

type DeviceModule = typeof import('@/services/device/eveSenseDevice');

test('one screen leaving does not switch the sensor off for another', () => {
  const native = {
    startShake: jest.fn().mockResolvedValue(true),
    stopShake: jest.fn(),
    addListener: jest.fn(),
    removeListeners: jest.fn(),
  };
  let device!: DeviceModule;
  jest.isolateModules(() => {
    const rn = require('react-native');
    Object.defineProperty(rn.Platform, 'OS', {
      configurable: true,
      get: () => 'android',
    });
    rn.NativeModules.EveSenseDevice = native;
    device = require('@/services/device/eveSenseDevice');
  });
  const first = device.subscribeShake('low', jest.fn());
  const second = device.subscribeShake('high', jest.fn());
  first();
  first();
  expect(native.stopShake).not.toHaveBeenCalled();
  expect(native.startShake).toHaveBeenLastCalledWith(
    device.SHAKE_THRESHOLDS.high,
  );
  second();
  expect(native.stopShake).toHaveBeenCalledTimes(1);
});
