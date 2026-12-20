import i18n from '@/i18n';
import { Alert, Linking, PermissionsAndroid, Platform } from 'react-native';
import { browserHelper } from '@/utils/browser';
import { location } from '@/utils/location';
import { permissions } from '@/utils/permissions';

const originalOS = Platform.OS;
const originalFetch = globalThis.fetch;
const setOS = (os: typeof Platform.OS) => Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });

afterEach(() => {
  setOS(originalOS);
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
});

describe('browserHelper.openUrl', () => {
  let canOpen: jest.SpyInstance;
  let open: jest.SpyInstance;
  let alert: jest.SpyInstance;

  beforeEach(() => {
    jest.clearAllMocks();
    canOpen = jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(true);
    open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('returns false and touches nothing for an empty URL', async () => {
    await expect(browserHelper.openUrl('')).resolves.toBe(false);
    expect(canOpen).not.toHaveBeenCalled();
    expect(open).not.toHaveBeenCalled();
    expect(alert).not.toHaveBeenCalled();
  });

  it('opens an https URL unchanged', async () => {
    await expect(browserHelper.openUrl('https://example.com/a?b=1')).resolves.toBe(true);
    expect(canOpen).toHaveBeenCalledWith('https://example.com/a?b=1');
    expect(open).toHaveBeenCalledWith('https://example.com/a?b=1');
  });

  it('keeps a plain http URL as http', async () => {
    await browserHelper.openUrl('http://example.com');
    expect(open).toHaveBeenCalledWith('http://example.com');
  });

  it('adds https:// to a bare host', async () => {
    await expect(browserHelper.openUrl('example.com')).resolves.toBe(true);
    expect(canOpen).toHaveBeenCalledWith('https://example.com');
    expect(open).toHaveBeenCalledWith('https://example.com');
  });

  it('trims surrounding whitespace before checking the scheme', async () => {
    await browserHelper.openUrl('  https://example.com  ');
    expect(open).toHaveBeenCalledWith('https://example.com');
    await browserHelper.openUrl('\n example.org \t');
    expect(open).toHaveBeenLastCalledWith('https://example.org');
  });

  it('treats a whitespace-only URL as the host "" after trimming', async () => {
    await browserHelper.openUrl('   ');
    expect(canOpen).toHaveBeenCalledWith('https://');
  });

  it('keeps other schemes such as mailto and tel', async () => {
    await browserHelper.openUrl('mailto:a@b.c');
    expect(canOpen).toHaveBeenCalledWith('mailto:a@b.c');
    await browserHelper.openUrl('tel:+84912345678');
    expect(canOpen).toHaveBeenLastCalledWith('tel:+84912345678');
  });

  it('is case-sensitive about the scheme', async () => {
    await browserHelper.openUrl('HTTPS://EXAMPLE.COM');
    expect(canOpen).toHaveBeenCalledWith('HTTPS://EXAMPLE.COM');
  });

  it('alerts and returns false when the URL cannot be opened', async () => {
    canOpen.mockResolvedValueOnce(false);
    await expect(browserHelper.openUrl('example.com')).resolves.toBe(false);
    expect(open).not.toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith(i18n.t('common.link.unsupportedTitle'), i18n.t('common.link.unsupportedText', { url: 'https://example.com', interpolation: { escapeValue: false } }));
  });

  it('alerts and returns false when canOpenURL throws', async () => {
    const error = new Error('boom');
    canOpen.mockRejectedValueOnce(error);
    await expect(browserHelper.openUrl('example.com')).resolves.toBe(false);
    expect(alert).toHaveBeenCalledWith(i18n.t('common.link.errorTitle'), i18n.t('common.link.errorText'));
    expect(console.error).toHaveBeenCalledWith('[browserHelper] Error opening URL:', 'https://example.com', error);
  });

  it('alerts and returns false when openURL throws', async () => {
    open.mockRejectedValueOnce(new Error('no activity'));
    await expect(browserHelper.openUrl('https://example.com')).resolves.toBe(false);
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert.mock.calls[0][0]).toBe(i18n.t('common.link.errorTitle'));
  });
});

describe('location.getCurrentLocation', () => {
  let mockFetch: jest.Mock;
  const HANOI = {
    latitude: 21.0285,
    longitude: 105.8542,
    cityName: 'Hà Nội',
    country: 'Việt Nam',
    countryCode: 'VN',
    source: 'network',
  };
  const ok = (data: unknown) => ({ ok: true, json: async () => data });

  beforeEach(() => {
    mockFetch = jest.fn();
    globalThis.fetch = mockFetch as never;
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('throws when permission is refused and never calls the network', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(false);
    await expect(location.getCurrentLocation()).rejects.toThrow('Quyền vị trí bị từ chối');
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('returns the IP geolocation result on success', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    mockFetch.mockResolvedValue(
      ok({ status: 'success', lat: '10.75', lon: 106.66, city: 'Ho Chi Minh City', regionName: 'HCM', country: 'Vietnam', countryCode: 'VN' }),
    );
    await expect(location.getCurrentLocation()).resolves.toEqual({
      latitude: 10.75,
      longitude: 106.66,
      cityName: 'Ho Chi Minh City',
      regionName: 'HCM',
      country: 'Vietnam',
      countryCode: 'VN',
      source: 'ip',
    });
    expect(mockFetch).toHaveBeenCalledWith(
      'http://ip-api.com/json/?fields=status,message,city,regionName,country,countryCode,lat,lon',
      { headers: { Accept: 'application/json' } },
    );
  });

  it('uses the region name when the city is missing', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    mockFetch.mockResolvedValue(ok({ status: 'success', lat: 1, lon: 2, city: '', regionName: 'Da Nang' }));
    const result = await location.getCurrentLocation();
    expect(result.cityName).toBe('Da Nang');
    expect(result.regionName).toBe('Da Nang');
    expect(result.country).toBeUndefined();
  });

  it('falls back to Hanoi when the API reports failure', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    mockFetch.mockResolvedValue(ok({ status: 'fail', message: 'reserved range' }));
    await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
  });

  it('falls back to Hanoi on a non-OK HTTP status without parsing the body', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    const json = jest.fn();
    mockFetch.mockResolvedValue({ ok: false, status: 429, json });
    await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
    expect(json).not.toHaveBeenCalled();
  });

  it('falls back to Hanoi when the body is null', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    mockFetch.mockResolvedValue(ok(null));
    await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
  });

  it('falls back to Hanoi and warns when the network fails', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    const error = new TypeError('Network request failed');
    mockFetch.mockRejectedValue(error);
    await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
    expect(console.warn).toHaveBeenCalledWith('[location] IP geolocation fallback warning:', error);
  });

  it('falls back to Hanoi when the JSON is malformed', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    mockFetch.mockResolvedValue({ ok: true, json: async () => Promise.reject(new SyntaxError('bad')) });
    await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
    expect(console.warn).toHaveBeenCalled();
  });

  it.each([
    ['without coordinates', { status: 'success' }],
    ['with null coordinates', { status: 'success', lat: null, lon: null }],
    ['with unreadable coordinates', { status: 'success', lat: 'north', lon: 105.8 }],
  ])('falls back to Hanoi for a success %s', async (_label, body) => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    mockFetch.mockResolvedValue(ok(body));
    await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
  });

  it('accepts coordinates sent as text', async () => {
    jest.spyOn(permissions, 'requestLocation').mockResolvedValue(true);
    mockFetch.mockResolvedValue(ok({ status: 'success', lat: '10.8', lon: '106.7', city: 'HCMC' }));
    await expect(location.getCurrentLocation()).resolves.toMatchObject({ latitude: 10.8, longitude: 106.7, source: 'ip' });
  });

  describe('platform permissions', () => {
    it('does not ask for a runtime permission on iOS', async () => {
      setOS('ios');
      const request = jest.spyOn(PermissionsAndroid, 'requestMultiple');
      mockFetch.mockResolvedValue(ok({ status: 'fail' }));
      await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
      expect(request).not.toHaveBeenCalled();
    });

    it('proceeds on Android when only coarse location is granted', async () => {
      setOS('android');
      jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({
        [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION]: PermissionsAndroid.RESULTS.DENIED,
        [PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION]: PermissionsAndroid.RESULTS.GRANTED,
      } as never);
      mockFetch.mockResolvedValue(ok({ status: 'fail' }));
      await expect(location.getCurrentLocation()).resolves.toEqual(HANOI);
      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('throws on Android when both permissions are denied', async () => {
      setOS('android');
      jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({
        [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION]: PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
        [PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION]: PermissionsAndroid.RESULTS.DENIED,
      } as never);
      await expect(location.getCurrentLocation()).rejects.toThrow('Cài đặt');
      expect(mockFetch).not.toHaveBeenCalled();
    });

    it('throws on Android when the permission request itself fails', async () => {
      setOS('android');
      jest.spyOn(PermissionsAndroid, 'requestMultiple').mockRejectedValue(new Error('no activity'));
      await expect(location.getCurrentLocation()).rejects.toThrow('Quyền vị trí bị từ chối');
    });
  });
});

describe('link alerts in English', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('en');
  });
  afterAll(async () => {
    await i18n.changeLanguage('vi');
  });
  afterEach(() => jest.restoreAllMocks());

  it('names the address the phone cannot open, unescaped', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockResolvedValue(false);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await browserHelper.openUrl('example.com/a?b=1&c=2');
    expect(alert).toHaveBeenCalledWith('Cannot open link', 'This phone cannot open: https://example.com/a?b=1&c=2');
  });

  it('explains a failure to open', async () => {
    jest.spyOn(Linking, 'canOpenURL').mockRejectedValue(new Error('boom'));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    await browserHelper.openUrl('example.com');
    expect(alert).toHaveBeenCalledWith('Link error', 'This link could not be opened in the browser.');
  });
});
