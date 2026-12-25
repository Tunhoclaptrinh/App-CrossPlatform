import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import {
  claimGatewayInvite,
  cleanDeviceName,
  connectionHealth,
  connectionTestText,
  defaultDeviceName,
  dispatchTaskEvent,
  isRetryableStatus,
  testConnectionPing,
} from '@/services/evesense';
import { isGatewayRefusal, onGatewayRevoked, reportGatewayRevoked } from '@/services/evesense/deviceRevocation';
import { parseStoredConnections } from '@/utils/evesense';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const NOW = '2026-12-01T00:00:00.000Z';
const gateway = (overrides: Partial<AutomationConnection> = {}): AutomationConnection => ({
  id: 'gw',
  name: 'Office Gateway',
  provider: 'gateway',
  webhookUrl: 'http://192.168.1.10:4000/v1/tasks/dispatch',
  authHeaderKey: 'x-evesense-token',
  authHeaderValue: 'device-token',
  deviceId: 'dev_1234567890abcdef',
  createdAt: NOW,
  updatedAt: NOW,
  ...overrides,
});
const store = () => useAppStore.getState();
const response = (status: number, body: unknown = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: () => null },
  json: async () => body,
  text: async () => JSON.stringify(body),
});
const realFetch = globalThis.fetch;

beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  useAppStore.setState({ connections: [], quickTasks: [], storeHydrationStatus: 'ready' });
});
afterEach(() => {
  globalThis.fetch = realFetch;
  jest.restoreAllMocks();
});
afterAll(async () => {
  await i18n.changeLanguage('vi');
});

describe('device name at pairing', () => {
  const withPlatform = (os: string, constants: Record<string, unknown>, version: string | number) => {
    const set = (key: 'OS' | 'constants' | 'Version', value: unknown) => {
      const descriptor = Object.getOwnPropertyDescriptor(Platform, key);
      const target = Platform as unknown as Record<string, unknown>;
      if (descriptor?.get) jest.spyOn(target, key, 'get').mockReturnValue(value);
      else jest.replaceProperty(target, key, value);
    };
    set('OS', os);
    set('constants', constants);
    set('Version', version);
  };

  it('names an Android phone by brand, model and release', () => {
    withPlatform('android', { Brand: 'google', Model: 'Pixel 8', Release: '16' }, 36);
    expect(defaultDeviceName()).toBe('Google Pixel 8 · Android 16');
  });

  it('does not repeat the brand when the model already has it', () => {
    withPlatform('android', { Brand: 'samsung', Model: 'Samsung Galaxy S24' }, 34);
    expect(defaultDeviceName()).toBe('Samsung Galaxy S24 · Android 34');
  });

  it('names an iPhone / iPad with the iOS version', () => {
    withPlatform('ios', { interfaceIdiom: 'phone', osVersion: '18.2' }, '18.2');
    expect(defaultDeviceName()).toBe('iPhone · iOS 18.2');
    withPlatform('ios', { interfaceIdiom: 'pad' }, '17.0');
    expect(defaultDeviceName()).toBe('iPad · iOS 17.0');
  });

  it('cleans what the user typed', () => {
    expect(cleanDeviceName('  Máy\nkho   1 ')).toBe('Máy kho 1');
    expect(cleanDeviceName('   ')).toBe('EveSense Mobile');
    expect(cleanDeviceName('x'.repeat(200))).toHaveLength(64);
  });

  it('sends the chosen name with the invite claim', async () => {
    const fetchMock = jest.fn(async () => response(200, { deviceId: 'dev_a', deviceToken: 'tok' }));
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    await claimGatewayInvite({ code: 'INVITE1', claimUrl: 'https://gw.example.com/v1/pair/claim' }, ' Pixel 8 · Android 16 ');
    const init = (fetchMock.mock.calls[0] as unknown[])[1] as { body: string };
    expect(JSON.parse(init.body)).toEqual({ inviteCode: 'INVITE1', deviceName: 'Pixel 8 · Android 16' });
  });
});

describe('stored connection fields', () => {
  it('keeps the device fields and drops an unknown test code without losing the connection', () => {
    const [parsed] = parseStoredConnections([
      gateway({ deviceName: 'Pixel', pairedAt: NOW, revokedAt: NOW, lastTestCode: 'pingHttp', lastTestHttpStatus: 401 }),
    ]);
    expect(parsed).toMatchObject({ deviceName: 'Pixel', pairedAt: NOW, revokedAt: NOW, lastTestCode: 'pingHttp', lastTestHttpStatus: 401 });
    const [future] = parseStoredConnections([{ ...gateway(), lastTestCode: 'fromTheFuture' }]);
    expect(future.id).toBe('gw');
    expect(future.lastTestCode).toBeUndefined();
  });
});

describe('test result text follows the language', () => {
  it('renders the stored code in the current language', async () => {
    const conn = gateway({ lastTestCode: 'pingHttp', lastTestHttpStatus: 404 });
    const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
    const vi = connectionTestText(conn, t);
    await i18n.changeLanguage('en');
    const en = connectionTestText(conn, t);
    expect(vi).toContain('404');
    expect(en).toContain('404');
    expect(en).not.toBe(vi);
    expect(en).toBe(i18n.t('evesense.delivery.errors.pingHttp', { status: 404 }));
  });

  it('falls back to an old stored sentence', () => {
    const t = (key: string) => i18n.t(key);
    expect(connectionTestText(gateway({ lastTestMessage: 'Kết nối thành công (mã 200).' }), t)).toBe('Kết nối thành công (mã 200).');
    expect(connectionTestText(gateway(), t)).toBeUndefined();
  });

  it('testConnectionPing returns a code with each outcome', async () => {
    globalThis.fetch = jest.fn(async () => response(200)) as unknown as typeof fetch;
    await expect(testConnectionPing({ provider: 'make', webhookUrl: 'https://hook.eu1.make.com/x' })).resolves.toMatchObject({ code: 'pingOk', status: 200 });
    globalThis.fetch = jest.fn(async () => response(500)) as unknown as typeof fetch;
    await expect(testConnectionPing({ provider: 'make', webhookUrl: 'https://hook.eu1.make.com/x' })).resolves.toMatchObject({ code: 'pingHttp', status: 500 });
    globalThis.fetch = jest.fn(async () => { throw new TypeError('Network request failed'); }) as unknown as typeof fetch;
    await expect(testConnectionPing({ provider: 'make', webhookUrl: 'https://hook.eu1.make.com/x' })).resolves.toMatchObject({ code: 'network' });
    await expect(testConnectionPing({ provider: 'make', webhookUrl: 'http://example.com/x' })).resolves.toMatchObject({ code: 'publicHttp' });
  });

  it('the store saves the code, not a translated sentence', async () => {
    globalThis.fetch = jest.fn(async () => response(404)) as unknown as typeof fetch;
    useAppStore.setState({ connections: [gateway({ deviceId: undefined, lastTestMessage: 'cũ' })] });
    await store().testConnection('gw');
    expect(store().connections[0]).toMatchObject({ lastTestStatus: 'failed', lastTestCode: 'pingHttp', lastTestHttpStatus: 404 });
    expect(store().connections[0].lastTestMessage).toBeUndefined();
    expect(store().connections[0].revokedAt).toBeUndefined();
  });
});

describe('revocation', () => {
  it('only a paired Gateway device answering 401/403 counts as refused', () => {
    expect(isGatewayRefusal(gateway(), 401)).toBe(true);
    expect(isGatewayRefusal(gateway(), 403)).toBe(true);
    expect(isGatewayRefusal(gateway(), 400)).toBe(false);
    expect(isGatewayRefusal(gateway({ deviceId: undefined }), 401)).toBe(false);
    expect(isGatewayRefusal(gateway({ provider: 'make' }), 401)).toBe(false);
    // 401/403 are never retried automatically, so a refused device is not hammered.
    expect(isRetryableStatus(401)).toBe(false);
    expect(isRetryableStatus(403)).toBe(false);
  });

  it('a refused test ping marks the connection; a later successful one clears it', async () => {
    useAppStore.setState({ connections: [gateway()] });
    globalThis.fetch = jest.fn(async () => response(401)) as unknown as typeof fetch;
    await store().testConnection('gw');
    expect(store().connections[0].revokedAt).toEqual(expect.any(String));
    expect(connectionHealth(store().connections[0], { connections: store().connections, tasks: [], queue: [], history: [] }).health).toBe('revoked');
    globalThis.fetch = jest.fn(async () => response(200)) as unknown as typeof fetch;
    await store().testConnection('gw');
    expect(store().connections[0].revokedAt).toBeUndefined();
  });

  it('a refused send marks the connection through the store listener', async () => {
    useAppStore.setState({ connections: [gateway()] });
    globalThis.fetch = jest.fn(async () => response(401, { message: 'Device revoked' })) as unknown as typeof fetch;
    const task: QuickTask = {
      id: 'task-1', templateId: 'expense', templateVersion: 1, name: 'Chi phí', pinned: true,
      reviewBeforeRun: false, includeNote: true, feedbackEnabled: true, connectionId: 'gw', createdAt: NOW, updatedAt: NOW,
    };
    const result = await dispatchTaskEvent(gateway(), task, { note: 'Ăn trưa 50k' });
    expect(result).toMatchObject({ success: false, status: 401 });
    await new Promise<void>(resolve => setTimeout(() => resolve(), 0));
    expect(store().connections[0].revokedAt).toEqual(expect.any(String));
  });

  it('stops calling a listener after it unsubscribes', () => {
    const listener = jest.fn();
    const off = onGatewayRevoked(listener);
    reportGatewayRevoked('gw');
    off();
    reportGatewayRevoked('gw');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('a new pairing on the same connection clears the revoked state; an edit keeps it', async () => {
    useAppStore.setState({ connections: [gateway({ revokedAt: NOW })] });
    await store().saveConnection({ id: 'gw', name: 'Office Gateway', provider: 'gateway', webhookUrl: gateway().webhookUrl });
    expect(store().connections[0].revokedAt).toBe(NOW);
    await store().saveConnection({
      id: 'gw', name: 'Office Gateway', provider: 'gateway', webhookUrl: gateway().webhookUrl,
      deviceId: 'dev_new', deviceName: 'Pixel 8 · Android 16', pairedAt: '2026-12-02T00:00:00.000Z',
    });
    expect(store().connections[0]).toMatchObject({ deviceId: 'dev_new', deviceName: 'Pixel 8 · Android 16', pairedAt: '2026-12-02T00:00:00.000Z' });
    expect(store().connections[0].revokedAt).toBeUndefined();
  });

  it('health shows revoked ahead of waiting items', () => {
    const conn = gateway({ revokedAt: NOW });
    const queue = [{ id: 'q1', taskId: 't', status: 'failed', retryCount: 0, payload: {} }] as never;
    const info = connectionHealth(conn, { connections: [conn], tasks: [], queue, history: [] });
    expect(info.health).toBe('revoked');
  });
});

describe('follow-ups for a refused (revoked) device', () => {
  const { pickResendConnection } = require('@/services/evesense/queueSync');
  const { createConfigurationBackup, parseConfigurationBackup } = require('@/services/evesense/configurationBackup');
  const make = { id: 'm', name: 'Make', provider: 'make', webhookUrl: 'https://hook.eu1.make.com/x', createdAt: '', updatedAt: '' };
  const gw = { id: 'g', name: 'GW', provider: 'gateway', webhookUrl: 'https://gw.example.com/hook', deviceId: 'dev-1', createdAt: '', updatedAt: '', revokedAt: '2026-12-22T00:00:00.000Z' };

  it('a resend never reroutes a capture bound to a refused Gateway to another connection', () => {
    const task = { id: 't', connectionId: 'g' };
    expect(pickResendConnection([make, gw], task)).toBeUndefined();
  });

  it('an unbound resend skips refused connections', () => {
    expect(pickResendConnection([{ ...make, revokedAt: 'x' }, { ...make, id: 'm2' }])?.id).toBe('m2');
  });

  it('a backup leaves out test results and the refused state', () => {
    const state = {
      ...useAppStore.getState(),
      connections: [{ ...make, lastTestCode: 'http', lastTestHttpStatus: 410, revokedAt: '2026-12-22T00:00:00.000Z' }],
      quickTasks: [],
    };
    const text = createConfigurationBackup(state);
    const parsed = parseConfigurationBackup(text);
    const saved = parsed.configuration.connections[0];
    expect(saved.lastTestCode).toBeUndefined();
    expect(saved.lastTestHttpStatus).toBeUndefined();
    expect(saved.revokedAt).toBeUndefined();
  });

  it('a backup keeps the Gateway destination but does not clone a paired identity', () => {
    const state = {
      ...useAppStore.getState(),
      connections: [{ ...gw, deviceName: 'Pixel', authHeaderValue: 'device-token',
        encryptionEnabled: true, encryptionKey: 'key', signingSecret: 'secret' }],
      quickTasks: [],
    };
    const saved = parseConfigurationBackup(createConfigurationBackup(state)).configuration.connections[0];
    expect(saved).toMatchObject({ id: 'g', webhookUrl: gw.webhookUrl, encryptionEnabled: false });
    for (const key of ['deviceId', 'deviceName', 'authHeaderValue', 'encryptionKey', 'signingSecret']) {
      expect(saved[key]).toBeUndefined();
    }
  });
});
