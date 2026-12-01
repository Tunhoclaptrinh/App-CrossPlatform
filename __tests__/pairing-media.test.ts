import AsyncStorage from '@react-native-async-storage/async-storage';
import { claimGatewayInvite, GatewayClaimError, parsePairingLink, PairingLinkError } from '@/services/evesense/pairing';
import { testConnectionPing } from '@/services/evesense';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

jest.mock('react-native-file-access', () => ({
  Dirs: { CacheDir: '/cache', DocumentDir: '/docs' },
  FileSystem: {
    writeFile: jest.fn().mockResolvedValue(undefined),
    unlink: jest.fn().mockResolvedValue(undefined),
  },
}));
const mockCompress = jest.fn();
jest.mock('@/services/device', () => ({
  compressImageToWebp: (...args: unknown[]) => mockCompress(...args),
}));

const nodeCrypto = require('crypto');
const SECRET = 'A'.repeat(43);
const { Buffer: NodeBuffer } = require('buffer');
const link = (data: object) =>
  `evesense://pair?d=${NodeBuffer.from(JSON.stringify(data)).toString('base64url')}`;
const valid = { v: 1, name: 'Smart Expense Autopilot', webhook_url: 'https://n8n.example.com/webhook/evesense', secret: SECRET, profile: { gps: true, locale: 'vi-VN' }, exp: 1_900_000_000 };

describe('QR pairing payload (SRS §7.5, FR-PAI-06)', () => {
  test('accepts a valid code and infers the provider', () => {
    const payload = parsePairingLink(link(valid), 1_800_000_000_000);
    expect(payload).toMatchObject({ name: 'Smart Expense Autopilot', provider: 'n8n', secret: SECRET, lanHttp: false });
    expect(payload.profile).toMatchObject({ gps: true, locale: 'vi-VN' });
  });

  test('keeps Vietnamese text intact through base64url', () => {
    expect(parsePairingLink(link({ ...valid, name: 'Hóa đơn – Đà Nẵng' }), 1_800_000_000_000).name).toBe('Hóa đơn – Đà Nẵng');
  });

  test.each([
    ['notPairingLink', 'https://example.com'],
    ['invalidPayload', 'evesense://pair?d=%%%'],
    ['unsupportedVersion', link({ ...valid, v: 2 })],
    ['expired', link({ ...valid, exp: 1_700_000_000 })],
    ['invalidUrl', link({ ...valid, webhook_url: 'nope' })],
    ['httpPublic', link({ ...valid, webhook_url: 'http://n8n.example.com/webhook' })],
    ['invalidSecret', link({ ...valid, secret: 'short' })],
  ])('rejects %s and saves nothing', (code, raw) => {
    expect(() => parsePairingLink(raw, 1_800_000_000_000)).toThrow(new PairingLinkError(code as never));
  });

  test('a private-network HTTP webhook is allowed but flagged for confirmation', () => {
    expect(parsePairingLink(link({ ...valid, webhook_url: 'http://192.168.1.20:4000/v1/tasks/dispatch' }), 1_800_000_000_000).lanHttp).toBe(true);
  });
  // Exactly what the Gateway's /v1/pair/invite returns (server/src/modules/devices/pairing-link.ts).
  const gatewayInvite = {
    v: 1, name: 'EveSense Gateway', provider: 'gateway',
    webhook_url: 'https://gw.example.com/v1/tasks/dispatch',
    claim_url: 'https://gw.example.com/v1/pair/claim',
    invite_code: 'INV-ABCD1234', exp: 1_900_000_000,
  };

  test('reads a Gateway invite, which carries no secret', () => {
    const payload = parsePairingLink(link(gatewayInvite), 1_800_000_000_000);
    expect(payload).toMatchObject({ provider: 'gateway', secret: undefined, invite: { code: 'INV-ABCD1234', claimUrl: 'https://gw.example.com/v1/pair/claim' } });
  });

  test.each([
    ['claim on another host', { ...gatewayInvite, claim_url: 'https://evil.example.net/v1/pair/claim' }],
    ['claim over public HTTP', { ...gatewayInvite, claim_url: 'http://gw.example.com/v1/pair/claim' }],
    ['malformed code', { ...gatewayInvite, invite_code: 'INV ABC<>' }],
  ])('rejects a Gateway invite with %s', (_label, data) => {
    expect(() => parsePairingLink(link(data), 1_800_000_000_000)).toThrow(new PairingLinkError('invalidInvite'));
  });
});

describe('Gateway invite claim', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });
  const invite = { code: 'INV-ABCD1234', claimUrl: 'https://gw.example.com/v1/pair/claim' };

  test('returns the device token and Gateway keys', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true, status: 201,
      json: async () => ({ success: true, deviceId: 'dev_1', deviceToken: 'tok_1', encryptionKey: 'enc', signingSecret: 'sig' }),
    });
    globalThis.fetch = fetchMock;
    await expect(claimGatewayInvite(invite, 'Pixel')).resolves.toEqual({ deviceId: 'dev_1', deviceToken: 'tok_1', encryptionKey: 'enc', signingSecret: 'sig' });
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ inviteCode: 'INV-ABCD1234', deviceName: 'Pixel' });
  });

  test('surfaces the Gateway refusal message', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({ ok: false, status: 400, json: async () => ({ statusCode: 400, message: 'Mã mời đã được sử dụng' }) });
    await expect(claimGatewayInvite(invite)).rejects.toEqual(new GatewayClaimError('Mã mời đã được sử dụng'));
  });

  test('a paired Gateway ping carries the device id and token', async () => {
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200 });
    globalThis.fetch = fetchMock;
    await testConnectionPing({ provider: 'gateway', webhookUrl: 'https://gw.example.com/v1/tasks/dispatch', authHeaderKey: 'x-evesense-token', authHeaderValue: 'tok_1', deviceId: 'dev_1' });
    expect(fetchMock.mock.calls[0][1].headers).toMatchObject({ 'x-evesense-token': 'tok_1', 'x-evesense-device-id': 'dev_1' });
  });
});

describe('WebP upload and multipart (SRS §7.1/§7.2)', () => {
  const { dispatchTaskEvent } = require('@/services/evesense/dispatcher');
  const now = new Date().toISOString();
  const imageBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
  const task: QuickTask = { id: 'task', name: 'Hóa đơn', templateId: 'expense', templateVersion: 1, pinned: false, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: now, updatedAt: now };
  const base: AutomationConnection = { id: 'c', name: 'Hook', provider: 'custom', webhookUrl: 'https://example.com/hook', signingSecret: 'sig', createdAt: now, updatedAt: now };
  const originalFetch = globalThis.fetch;
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockCompress.mockReset();
  });
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  test('photos go out as WebP with size and SHA-256 metadata', async () => {
    mockCompress.mockResolvedValue({ base64: 'UklGRgAAAABXRUJQ', bytes: 12, oversize: false, sha256: 'ab'.repeat(32) });
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ status: 'SUCCESS', eventId: 'w1' }) });
    globalThis.fetch = fetchMock;
    await dispatchTaskEvent(base, task, { eventId: 'w1', note: 'x', imageBase64, imageMimeType: 'image/png' });
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.event_type).toBe('capture');
    expect(body.imageMimeType).toBe('image/webp');
    expect(body.media).toEqual({ mime_type: 'image/webp', size_bytes: 12, sha256: 'ab'.repeat(32), oversize: false });
  });

  test('multipart sends metadata + media, signs the metadata part and lets fetch set the boundary', async () => {
    mockCompress.mockResolvedValue(undefined); // compression unavailable: original PNG is used
    const fetchMock = jest.fn().mockResolvedValue({ ok: true, status: 200, headers: { get: () => null }, json: async () => ({ status: 'SUCCESS', eventId: 'm1' }) });
    globalThis.fetch = fetchMock;
    // Record the parts exactly as handed to FormData (RN reads { uri, type, name } natively).
    const appended: [string, unknown][] = [];
    const append = jest.spyOn(FormData.prototype, 'append').mockImplementation((name: string, value: unknown) => {
      appended.push([name, value]);
    });
    await dispatchTaskEvent({ ...base, payloadFormat: 'multipart' }, task, { eventId: 'm1', note: 'x', imageBase64, imageMimeType: 'image/png' });
    append.mockRestore();
    const init = fetchMock.mock.calls[0][1];
    expect(init.headers['Content-Type']).toBeUndefined();
    expect(init.body).toBeInstanceOf(FormData);
    const parts = Object.fromEntries(appended);
    const metadata = parts.metadata as string;
    expect(JSON.parse(metadata).imageBase64).toBeUndefined();
    expect(parts.media).toMatchObject({ uri: 'file:///cache/evesense-m1.png', type: 'image/png', name: 'm1.png' });
    const expected = nodeCrypto.createHmac('sha256', 'sig').update(`${init.headers['X-EveSense-Timestamp']}.${metadata}`).digest('hex');
    expect(init.headers['X-EveSense-Signature']).toBe(`v1=${expected}`);
    const { FileSystem } = require('react-native-file-access');
    expect(FileSystem.writeFile).toHaveBeenCalledWith('/cache/evesense-m1.png', imageBase64, 'base64');
    expect(FileSystem.unlink).toHaveBeenCalledWith('/cache/evesense-m1.png');
  });
});
