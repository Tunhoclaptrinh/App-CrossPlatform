import { PermissionsAndroid, Platform } from 'react-native';
import { permissions } from '@/utils/permissions';

const { GRANTED, DENIED, NEVER_ASK_AGAIN } = PermissionsAndroid.RESULTS;
const P = PermissionsAndroid.PERMISSIONS;

const originalOS = Platform.OS;
const originalVersion = Platform.Version;
const setPlatform = (os: string, version?: number) => {
  Object.defineProperty(Platform, 'OS', { value: os, configurable: true });
  if (version !== undefined) Object.defineProperty(Platform, 'Version', { value: version, configurable: true });
};

let warn: jest.SpyInstance;
beforeEach(() => {
  warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
  Object.defineProperty(Platform, 'Version', { value: originalVersion, configurable: true });
  jest.restoreAllMocks();
});

describe('on iOS', () => {
  beforeEach(() => setPlatform('ios'));

  it.each([
    ['requestCamera'],
    ['requestPhotoLibrary'],
    ['requestNotifications'],
    ['requestMicrophone'],
    ['checkLocation'],
    ['requestLocation'],
  ] as const)('%s passes without asking Android', async name => {
    const request = jest.spyOn(PermissionsAndroid, 'request');
    const check = jest.spyOn(PermissionsAndroid, 'check');
    const multiple = jest.spyOn(PermissionsAndroid, 'requestMultiple');
    await expect(permissions[name]()).resolves.toBe(true);
    expect(request).not.toHaveBeenCalled();
    expect(check).not.toHaveBeenCalled();
    expect(multiple).not.toHaveBeenCalled();
  });
});

describe('on Android', () => {
  beforeEach(() => setPlatform('android', 34));

  describe.each([
    ['requestCamera', P.CAMERA],
    ['requestMicrophone', P.RECORD_AUDIO],
  ] as const)('%s', (name, permission) => {
    it('asks for the right permission with a rationale', async () => {
      const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(GRANTED);
      await expect(permissions[name]()).resolves.toBe(true);
      expect(request).toHaveBeenCalledWith(
        permission,
        expect.objectContaining({ title: expect.any(String), message: expect.any(String), buttonPositive: 'Đồng ý', buttonNegative: 'Từ chối' }),
      );
    });

    it.each([[DENIED], [NEVER_ASK_AGAIN]])('is false when the answer is %s', async answer => {
      jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(answer);
      await expect(permissions[name]()).resolves.toBe(false);
    });

    it('is false and warns when the request throws', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockRejectedValue(new Error('no activity'));
      await expect(permissions[name]()).resolves.toBe(false);
      expect(warn).toHaveBeenCalled();
    });
  });

  describe('requestPhotoLibrary', () => {
    it('uses READ_MEDIA_IMAGES on Android 13 and later', async () => {
      const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(GRANTED);
      setPlatform('android', 33);
      await expect(permissions.requestPhotoLibrary()).resolves.toBe(true);
      expect(request.mock.calls[0][0]).toBe(P.READ_MEDIA_IMAGES);
    });

    it('uses READ_EXTERNAL_STORAGE before Android 13', async () => {
      const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(GRANTED);
      setPlatform('android', 32);
      await permissions.requestPhotoLibrary();
      expect(request.mock.calls[0][0]).toBe(P.READ_EXTERNAL_STORAGE);
    });

    it('is false when denied', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(DENIED);
      await expect(permissions.requestPhotoLibrary()).resolves.toBe(false);
    });

    it('is false and warns when the request throws', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockRejectedValue(new Error('boom'));
      await expect(permissions.requestPhotoLibrary()).resolves.toBe(false);
      expect(warn).toHaveBeenCalled();
    });
  });

  describe('requestNotifications', () => {
    it('needs no prompt before Android 13', async () => {
      const request = jest.spyOn(PermissionsAndroid, 'request');
      setPlatform('android', 32);
      await expect(permissions.requestNotifications()).resolves.toBe(true);
      expect(request).not.toHaveBeenCalled();
    });

    it('asks for POST_NOTIFICATIONS on Android 13 and later', async () => {
      const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(GRANTED);
      await expect(permissions.requestNotifications()).resolves.toBe(true);
      expect(request.mock.calls[0][0]).toBe(P.POST_NOTIFICATIONS);
    });

    it('is false when denied', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue(DENIED);
      await expect(permissions.requestNotifications()).resolves.toBe(false);
    });

    it('is false and warns when the request throws', async () => {
      jest.spyOn(PermissionsAndroid, 'request').mockRejectedValue(new Error('boom'));
      await expect(permissions.requestNotifications()).resolves.toBe(false);
      expect(warn).toHaveBeenCalled();
    });
  });

  describe('checkLocation', () => {
    it.each([
      [true, true, true],
      [true, false, true],
      [false, true, true],
      [false, false, false],
    ])('fine=%s coarse=%s gives %s', async (fine, coarse, expected) => {
      jest
        .spyOn(PermissionsAndroid, 'check')
        .mockImplementation(async permission => (permission === P.ACCESS_FINE_LOCATION ? fine : coarse));
      await expect(permissions.checkLocation()).resolves.toBe(expected);
    });

    it('is false and warns when the check throws', async () => {
      jest.spyOn(PermissionsAndroid, 'check').mockRejectedValue(new Error('boom'));
      await expect(permissions.checkLocation()).resolves.toBe(false);
      expect(warn).toHaveBeenCalled();
    });
  });

  describe('requestLocation', () => {
    const answer = (fine: string, coarse: string) =>
      jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({
        [P.ACCESS_FINE_LOCATION]: fine,
        [P.ACCESS_COARSE_LOCATION]: coarse,
      } as any);

    it('asks for fine and coarse location together', async () => {
      const multiple = answer(GRANTED, GRANTED);
      await expect(permissions.requestLocation()).resolves.toBe(true);
      expect(multiple).toHaveBeenCalledWith([P.ACCESS_FINE_LOCATION, P.ACCESS_COARSE_LOCATION]);
    });

    it('accepts approximate location only', async () => {
      answer(DENIED, GRANTED);
      await expect(permissions.requestLocation()).resolves.toBe(true);
    });

    it('is false when both are denied', async () => {
      answer(DENIED, NEVER_ASK_AGAIN);
      await expect(permissions.requestLocation()).resolves.toBe(false);
    });

    it('is false and warns when the request throws', async () => {
      jest.spyOn(PermissionsAndroid, 'requestMultiple').mockRejectedValue(new Error('boom'));
      await expect(permissions.requestLocation()).resolves.toBe(false);
      expect(warn).toHaveBeenCalled();
    });
  });
});
