import { Alert, Linking, NativeModules, Platform } from 'react-native';
import { appUpdateService, compareVersions, type UpdateInfo } from '@/services/update/appUpdate';
import { biometricService } from '@/services/biometrics';
import { haptics } from '@/utils/haptics';

type AlertButton = { text: string; style?: string; onPress?: () => void };
const alertButtons = () => (Alert.alert as jest.Mock).mock.calls.at(-1)[2] as AlertButton[];

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
  ['success', 'error', 'medium'].forEach(name => jest.spyOn(haptics, name as 'success').mockImplementation(() => undefined));
});
afterEach(() => {
  jest.restoreAllMocks();
  delete NativeModules.ReactNativeBiometrics;
});

describe('compareVersions', () => {
  it.each([
    ['1.2.0', '1.1.9', 1],
    ['1.1.9', '1.2.0', -1],
    ['1.0.0', '1.0.0', 0],
    ['1.0', '1.0.0', 0],
    ['1.0.1', '1.0', 1],
    ['2', '10', -1],
    ['1.10.0', '1.9.9', 1],
  ])('%s vs %s is %d', (a, b, expected) => {
    expect(compareVersions(a, b)).toBe(expected);
  });
});

describe('appUpdateService', () => {
  const original = appUpdateService.currentVersion;
  afterEach(() => {
    appUpdateService.currentVersion = original;
  });

  it('reports a newer optional version', async () => {
    appUpdateService.currentVersion = '1.0.0';
    await expect(appUpdateService.checkForUpdates()).resolves.toMatchObject({ hasUpdate: true, isForceUpdate: false, latestVersion: '1.0.1' });
  });

  it('reports nothing new when up to date', async () => {
    appUpdateService.currentVersion = '1.0.1';
    await expect(appUpdateService.checkForUpdates()).resolves.toMatchObject({ hasUpdate: false });
  });

  it('forces an update below the minimum version', async () => {
    appUpdateService.currentVersion = '0.9.0';
    await expect(appUpdateService.checkForUpdates()).resolves.toMatchObject({ hasUpdate: true, isForceUpdate: true });
  });

  describe('prompt', () => {
    const update = (extra: Partial<UpdateInfo> = {}): UpdateInfo => ({
      hasUpdate: true,
      isForceUpdate: false,
      latestVersion: '1.0.1',
      downloadUrl: 'https://play.google.com/store/apps',
      ...extra,
    });

    it('stays quiet without an update', () => {
      appUpdateService.promptUpdateIfAvailable(update({ hasUpdate: false }));
      expect(Alert.alert).not.toHaveBeenCalled();
    });

    it('offers later and update now for an optional update', () => {
      appUpdateService.promptUpdateIfAvailable(update({ releaseNotes: 'Fixes' }));
      const [title, message, , options] = (Alert.alert as jest.Mock).mock.calls[0];
      expect(title).toContain('v1.0.1');
      expect(message).toBe('Fixes');
      expect(alertButtons().map(button => button.text)).toEqual(['Để sau', 'Cập nhật ngay']);
      expect(options).toEqual({ cancelable: true });
    });

    it('only offers update now when forced', () => {
      appUpdateService.promptUpdateIfAvailable(update({ isForceUpdate: true }));
      expect(alertButtons().map(button => button.text)).toEqual(['Cập nhật ngay']);
      expect((Alert.alert as jest.Mock).mock.calls[0][3]).toEqual({ cancelable: false });
    });

    it('falls back to a default message', () => {
      appUpdateService.promptUpdateIfAvailable(update());
      expect((Alert.alert as jest.Mock).mock.calls[0][1]).toBeTruthy();
    });

    it('opens the store link', () => {
      const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
      appUpdateService.promptUpdateIfAvailable(update());
      alertButtons()[1].onPress!();
      expect(open).toHaveBeenCalledWith('https://play.google.com/store/apps');
    });

    it('ignores a failed link and a missing link', () => {
      const open = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no store'));
      appUpdateService.promptUpdateIfAvailable(update());
      expect(() => alertButtons()[1].onPress!()).not.toThrow();
      open.mockClear();
      appUpdateService.promptUpdateIfAvailable(update({ downloadUrl: undefined }));
      alertButtons()[1].onPress!();
      expect(open).not.toHaveBeenCalled();
    });
  });
});

describe('biometricService', () => {
  describe('isSensorAvailable', () => {
    it('asks the native module when it is linked', async () => {
      NativeModules.ReactNativeBiometrics = { isSensorAvailable: jest.fn(async () => ({ available: true, biometryType: 'TouchID' })) };
      await expect(biometricService.isSensorAvailable()).resolves.toEqual({ available: true, biometryType: 'TouchID' });
    });

    it('fills in a missing type', async () => {
      NativeModules.ReactNativeBiometrics = { isSensorAvailable: jest.fn(async () => ({ available: 0 })) };
      await expect(biometricService.isSensorAvailable()).resolves.toEqual({ available: false, biometryType: 'Biometrics' });
    });

    it('assumes a sensor by platform without the native module', async () => {
      await expect(biometricService.isSensorAvailable()).resolves.toEqual({
        available: true,
        biometryType: Platform.OS === 'ios' ? 'FaceID' : 'Biometrics',
      });
    });

    it('reports a native error', async () => {
      NativeModules.ReactNativeBiometrics = { isSensorAvailable: jest.fn(async () => Promise.reject(new Error('no hardware'))) };
      await expect(biometricService.isSensorAvailable()).resolves.toEqual({ available: false, biometryType: 'None', error: 'no hardware' });
    });

    it('uses a default message for an error without one', async () => {
      NativeModules.ReactNativeBiometrics = { isSensorAvailable: jest.fn(async () => Promise.reject({})) };
      await expect(biometricService.isSensorAvailable()).resolves.toMatchObject({ error: 'Biometric sensor not available' });
    });
  });

  describe('authenticate', () => {
    it('passes the prompt to the native module and confirms success', async () => {
      const simplePrompt = jest.fn(async () => ({ success: true }));
      NativeModules.ReactNativeBiometrics = { simplePrompt };
      await expect(biometricService.authenticate({ promptMessage: 'Unlock', cancelTitle: 'No' })).resolves.toEqual({ success: true });
      expect(simplePrompt).toHaveBeenCalledWith({ promptMessage: 'Unlock', cancelButtonText: 'No' });
      expect(haptics.success).toHaveBeenCalled();
    });

    it('reports a failed or cancelled scan', async () => {
      NativeModules.ReactNativeBiometrics = { simplePrompt: jest.fn(async () => ({ success: false })) };
      await expect(biometricService.authenticate()).resolves.toMatchObject({ success: false });
      expect(haptics.error).toHaveBeenCalled();
    });

    it('reports a native error', async () => {
      NativeModules.ReactNativeBiometrics = { simplePrompt: jest.fn(async () => Promise.reject(new Error('locked out'))) };
      await expect(biometricService.authenticate()).resolves.toEqual({ success: false, error: 'locked out' });
    });

    describe('without the native module', () => {
      it('asks with a confirm dialog that can succeed', async () => {
        const result = biometricService.authenticate({ promptMessage: 'Unlock' });
        expect((Alert.alert as jest.Mock).mock.calls[0][1]).toBe('Unlock');
        alertButtons()[1].onPress!();
        await expect(result).resolves.toEqual({ success: true });
        expect(haptics.success).toHaveBeenCalled();
      });

      it('can be cancelled', async () => {
        const result = biometricService.authenticate({ cancelTitle: 'Stop' });
        expect(alertButtons()[0].text).toBe('Stop');
        alertButtons()[0].onPress!();
        await expect(result).resolves.toMatchObject({ success: false });
        expect(haptics.error).toHaveBeenCalled();
      });
    });
  });
});
