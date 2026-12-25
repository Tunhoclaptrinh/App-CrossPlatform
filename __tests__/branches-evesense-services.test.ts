import AsyncStorage from '@react-native-async-storage/async-storage';
import { DeviceEventEmitter } from 'react-native';
import {
  claimGatewayInvite,
  decodeBase64Url,
  GatewayClaimError,
  parsePairingLink,
  PairingLinkError,
} from '@/services/evesense/pairing';
import { hitlStore, onHitlChanged, parseHitlRequest, sendHitlChoice } from '@/services/evesense/hitl';
import type { HitlRecord } from '@/services/evesense/hitl';
import { resendAllQueued, resendQueuedEvent, runDueDeliveries } from '@/services/evesense/queueSync';
import type { QueuedOfflineEvent } from '@/services/evesense/offlineQueue';
import { createRecordingSession } from '@/services/evesense/recordingSession';
import type { RecordingPort, RecordingProgress } from '@/services/evesense/recordingSession';
import {
  captureFieldsError,
  captureFieldValues,
  fieldError,
  fieldValue,
  maskWorkflowField,
  mergeWorkflowFields,
  parseWorkflowFields,
  standardFieldKey,
} from '@/services/evesense/workflowFields';
import type { WorkflowField } from '@/services/evesense/workflowFields';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const mockQueue = {
  claim: jest.fn(),
  release: jest.fn(),
  update: jest.fn(),
  markSynced: jest.fn(),
  clearSynced: jest.fn(),
  getQueue: jest.fn(),
  isSending: jest.fn(),
};
const mockDispatch = jest.fn();
const mockUnmetered = jest.fn();

jest.mock('@/services/evesense/offlineQueue', () => ({
  ...jest.requireActual('@/services/evesense/offlineQueue'),
  offlineQueue: {
    claim: (...args: unknown[]) => mockQueue.claim(...args),
    release: (...args: unknown[]) => mockQueue.release(...args),
    update: (...args: unknown[]) => mockQueue.update(...args),
    markSynced: (...args: unknown[]) => mockQueue.markSynced(...args),
    clearSynced: (...args: unknown[]) => mockQueue.clearSynced(...args),
    getQueue: (...args: unknown[]) => mockQueue.getQueue(...args),
    isSending: (...args: unknown[]) => mockQueue.isSending(...args),
  },
}));
jest.mock('@/services/evesense/dispatchHistory', () => ({
  ...jest.requireActual('@/services/evesense/dispatchHistory'),
  dispatchTrackedTask: (...args: unknown[]) => mockDispatch(...args),
}));
jest.mock('@/services/device/captureTools', () => ({
  ...jest.requireActual('@/services/device/captureTools'),
  isUnmeteredNetwork: () => mockUnmetered(),
}));

const { Buffer: NodeBuffer } = require('buffer');
const link = (data: unknown) => `evesense://pair?d=${NodeBuffer.from(JSON.stringify(data)).toString('base64url')}`;
const SECRET = 'A'.repeat(43);
const NOW = 1_800_000_000_000;
const stamp = new Date(NOW).toISOString();
const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('pairing', () => {
  const base = { v: 1, webhook_url: 'https://hooks.example.com/run', secret: SECRET };

  test('base64url rejects characters outside the alphabet and impossible lengths', () => {
    expect(() => decodeBase64Url('ab$c')).toThrow(new PairingLinkError('invalidPayload'));
    expect(() => decodeBase64Url('abcde')).toThrow(new PairingLinkError('invalidPayload'));
    expect(() => parsePairingLink('evesense://pair?d=abcde', NOW)).toThrow(new PairingLinkError('invalidPayload'));
  });

  test('a JSON null payload or a non-string webhook is rejected', () => {
    expect(() => parsePairingLink(link(null), NOW)).toThrow(new PairingLinkError('invalidPayload'));
    expect(() => parsePairingLink(link({ ...base, webhook_url: 42 }), NOW)).toThrow(new PairingLinkError('invalidUrl'));
  });

  test('a non-numeric expiry counts as expired; no expiry leaves expiresAt empty', () => {
    expect(() => parsePairingLink(link({ ...base, exp: 'soon' }), NOW)).toThrow(new PairingLinkError('expired'));
    expect(parsePairingLink(link(base)).expiresAt).toBeUndefined();
  });

  test('the provider is inferred from the host and the name falls back to it', () => {
    const make = parsePairingLink(link({ ...base, webhook_url: 'https://hook.eu1.make.com/abc' }), NOW);
    expect(make).toMatchObject({ provider: 'make', name: 'hook.eu1.make.com', secret: SECRET, profile: undefined });
    expect(parsePairingLink(link({ ...base, webhook_url: 'https://hooks.zapier.com/x' }), NOW).provider).toBe('zapier');
    expect(parsePairingLink(link({ ...base, name: '   ' }), NOW)).toMatchObject({ provider: 'custom', name: 'hooks.example.com' });
    expect(parsePairingLink(link({ ...base, provider: 'gateway' }), NOW).provider).toBe('gateway');
  });

  test('profile values of the wrong type are dropped one by one', () => {
    const payload = parsePairingLink(
      link({ ...base, profile: { capture_mode: 'photo', voice: true, gps: 'yes', locale: 5 } }),
      NOW,
    );
    expect(payload.profile).toEqual({ captureMode: 'photo', voice: true, gps: undefined, locale: undefined });
    const other = parsePairingLink(link({ ...base, profile: { capture_mode: 1, voice: 'x', gps: false, locale: 'en' } }), NOW);
    expect(other.profile).toEqual({ captureMode: undefined, voice: undefined, gps: false, locale: 'en' });
  });

  test('an invite with a non-string code or claim URL is invalid', () => {
    const invite = { ...base, secret: undefined, claim_url: 'https://hooks.example.com/claim' };
    expect(() => parsePairingLink(link({ ...invite, invite_code: 1234 }), NOW)).toThrow(new PairingLinkError('invalidInvite'));
    expect(() => parsePairingLink(link({ ...invite, invite_code: 'INV-1234', claim_url: 7 }), NOW)).toThrow(
      new PairingLinkError('invalidInvite'),
    );
  });

  test('a claim refusal without a message reports the HTTP status; bad JSON is tolerated', async () => {
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 503,
      json: async () => {
        throw new Error('not json');
      },
    }) as unknown as typeof fetch;
    await expect(claimGatewayInvite({ code: 'INV-1', claimUrl: 'https://gw.test/claim' })).rejects.toEqual(
      new GatewayClaimError('HTTP 503'),
    );
    const body = JSON.parse((globalThis.fetch as jest.Mock).mock.calls[0][1].body);
    expect(body).toEqual({ inviteCode: 'INV-1', deviceName: 'EveSense Mobile' });
  });

  test('aborts become "timeout", other failures "network"; optional keys may be missing', async () => {
    const abort = new Error('aborted');
    abort.name = 'AbortError';
    globalThis.fetch = jest.fn().mockRejectedValue(abort) as unknown as typeof fetch;
    await expect(claimGatewayInvite({ code: 'c', claimUrl: 'https://gw.test/c' })).rejects.toThrow('timeout');
    globalThis.fetch = jest.fn().mockRejectedValue('boom') as unknown as typeof fetch;
    await expect(claimGatewayInvite({ code: 'c', claimUrl: 'https://gw.test/c' })).rejects.toThrow('network');
    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ deviceId: ' d1 ', deviceToken: 't1', encryptionKey: ' ' }),
    }) as unknown as typeof fetch;
    await expect(claimGatewayInvite({ code: 'c', claimUrl: 'https://gw.test/c' })).resolves.toEqual({
      deviceId: 'd1',
      deviceToken: 't1',
      encryptionKey: undefined,
      signingSecret: undefined,
    });
  });
});

describe('hitl', () => {
  const lanWebhook = 'http://192.168.1.20:5678/webhook/x';
  const request = {
    action: 'confirm',
    title: 'Pick one',
    options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
    callback_url: 'http://192.168.1.20:5678/webhook/choice',
  };

  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  test('LAN HTTP callbacks are allowed for a LAN webhook; summary and timeout default', () => {
    expect(parseHitlRequest(request, lanWebhook)).toEqual({
      action: 'confirm',
      title: 'Pick one',
      summary: [],
      options: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
      callbackUrl: request.callback_url,
      timeoutSeconds: 15,
    });
    expect(parseHitlRequest({ ...request, timeout_seconds: 7.8 }, lanWebhook)?.timeoutSeconds).toBe(7);
    expect(parseHitlRequest({ ...request, timeout_seconds: -1 }, lanWebhook)?.timeoutSeconds).toBe(15);
  });

  test('a summary row without a value, or a non-object payload, is rejected', () => {
    expect(parseHitlRequest({ ...request, summary: [{ label: 'Amount' }] }, lanWebhook)).toBeUndefined();
    expect(parseHitlRequest({ ...request, summary: [null] }, lanWebhook)).toBeUndefined();
    expect(parseHitlRequest({ ...request, summary: [{ label: 'Amount', value: 45 }] }, lanWebhook)?.summary).toEqual([
      { label: 'Amount', value: '45' },
    ]);
    expect(parseHitlRequest('confirm', lanWebhook)).toBeUndefined();
  });

  test('a stored value that is not a list reads as empty; updates leave other records alone', async () => {
    await AsyncStorage.setItem('@evesense_hitl_v1', JSON.stringify({ broken: true }));
    await expect(hitlStore.list()).resolves.toEqual([]);
    const listener = jest.fn();
    const off = onHitlChanged(listener);
    const record = (eventId: string, status: HitlRecord['status']): HitlRecord => ({
      eventId,
      connectionId: 'c',
      taskName: 't',
      request: parseHitlRequest(request, lanWebhook)!,
      receivedAt: stamp,
      status,
    });
    await hitlStore.save(record('e1', 'awaiting'));
    await hitlStore.save(record('e2', 'sent'));
    await hitlStore.update('e1', { status: 'expired' });
    expect((await hitlStore.list()).map(item => [item.eventId, item.status])).toEqual([
      ['e2', 'sent'],
      ['e1', 'expired'],
    ]);
    await expect(hitlStore.pending()).resolves.toEqual([]);
    expect(listener).toHaveBeenCalledTimes(3);
    off();
    DeviceEventEmitter.emit('evesense.hitl.changed');
    expect(listener).toHaveBeenCalledTimes(3);
  });

  describe('sendHitlChoice', () => {
    const record: HitlRecord = {
      eventId: 'e9',
      connectionId: 'conn',
      taskName: 'Task',
      request: {
        action: 'confirm',
        title: 'T',
        summary: [],
        options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }],
        callbackUrl: 'https://hooks.example.com/choice',
        timeoutSeconds: 15,
      },
      receivedAt: stamp,
      status: 'awaiting',
    };
    const connection = (overrides: Partial<AutomationConnection>): AutomationConnection => ({
      id: 'conn',
      name: 'C',
      provider: 'n8n',
      webhookUrl: 'https://hooks.example.com/hook',
      createdAt: stamp,
      updatedAt: stamp,
      ...overrides,
    });

    test('an option the request did not offer is refused before anything is sent', async () => {
      globalThis.fetch = jest.fn() as unknown as typeof fetch;
      await expect(sendHitlChoice(record, 'maybe', [])).rejects.toThrow('unknownOption');
      expect(globalThis.fetch).not.toHaveBeenCalled();
    });

    test('the auth header is added unsigned and the 404 reply means expired', async () => {
      const fetchMock = jest.fn().mockResolvedValue({ status: 404 });
      globalThis.fetch = fetchMock as unknown as typeof fetch;
      await hitlStore.save(record);
      const result = await sendHitlChoice(record, 'yes', [
        connection({ authHeaderKey: ' X-Key ', authHeaderValue: ' v1 ' }),
      ]);
      expect(result).toBe('expired');
      const headers = fetchMock.mock.calls[0][1].headers;
      expect(headers).toEqual({ 'Content-Type': 'application/json', 'X-Key': 'v1' });
      expect((await hitlStore.list())[0]).toMatchObject({ status: 'expired', chosenOptionId: 'yes' });
    });

    test('a header key without a value is skipped; thrown errors are stored as failures', async () => {
      const fetchMock = jest.fn().mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce('weird');
      globalThis.fetch = fetchMock as unknown as typeof fetch;
      await hitlStore.save(record);
      await expect(sendHitlChoice(record, 'no', [connection({ authHeaderKey: 'X-Key' })])).resolves.toBe('failed');
      expect(fetchMock.mock.calls[0][1].headers).toEqual({ 'Content-Type': 'application/json' });
      expect((await hitlStore.list())[0]).toMatchObject({ status: 'failed', lastError: 'offline' });
      await expect(sendHitlChoice(record, 'no', [])).resolves.toBe('failed');
      expect((await hitlStore.list())[0]).toMatchObject({ status: 'failed', lastError: 'network' });
    });
  });
});

describe('queueSync', () => {
  const make: AutomationConnection = {
    id: 'make',
    name: 'Make',
    provider: 'make',
    webhookUrl: 'https://hook.make.com/x',
    createdAt: stamp,
    updatedAt: stamp,
  };
  const n8n: AutomationConnection = { ...make, id: 'n8n', provider: 'n8n' };
  const deviceConn: AutomationConnection = { ...make, id: 'dev', provider: 'device' };

  function item(overrides: Partial<QueuedOfflineEvent> = {}): QueuedOfflineEvent {
    return {
      id: 'q1',
      taskId: 'adhoc',
      taskName: 'Ad hoc',
      templateId: 'not-a-template',
      payload: { routingMode: 'hybrid_auto' } as QueuedOfflineEvent['payload'],
      queuedAt: stamp,
      retryCount: 0,
      status: 'pending',
      ...overrides,
    };
  }

  beforeEach(() => {
    Object.values(mockQueue).forEach(fn => fn.mockReset());
    mockDispatch.mockReset();
    mockUnmetered.mockReset();
    mockQueue.claim.mockImplementation(async (id: string) => item({ id }));
    mockQueue.getQueue.mockResolvedValue([]);
    mockQueue.isSending.mockReturnValue(false);
  });

  test('a capture already being sent is skipped and never released twice', async () => {
    mockQueue.claim.mockResolvedValue(undefined);
    await expect(resendQueuedEvent(item(), [], [make])).resolves.toEqual({ status: 'skipped' });
    expect(mockQueue.release).not.toHaveBeenCalled();
    expect(mockDispatch).not.toHaveBeenCalled();
  });

  test('an ad-hoc capture with an unknown template is sent as an expense with its own id as event id', async () => {
    mockDispatch.mockResolvedValue({ success: true, delivery: 'remote' });
    const outcome = await resendQueuedEvent(item(), [], [deviceConn, n8n]);
    expect(outcome.status).toBe('sent');
    const [connection, task, payload, options] = mockDispatch.mock.calls[0];
    expect(connection).toBe(n8n);
    expect(task).toMatchObject({ id: 'adhoc', templateId: 'expense', name: 'Ad hoc', createdAt: stamp });
    expect(payload).toMatchObject({ eventId: 'q1', routingMode: 'hybrid_auto' });
    expect(options).toEqual({ queueOnFailure: false });
    expect(mockQueue.markSynced).toHaveBeenCalledWith('q1');
    expect(mockQueue.release).toHaveBeenCalledWith('q1');
  });

  test('an ad-hoc capture goes back to the connection it was sent to, not the first Make', async () => {
    mockQueue.claim.mockResolvedValue(item({ connectionId: 'n8n' } as Partial<QueuedOfflineEvent>));
    mockDispatch.mockResolvedValue({ success: true, delivery: 'remote' });
    await resendQueuedEvent(item(), [], [make, n8n]);
    expect(mockDispatch.mock.calls[0][0]).toBe(n8n);
  });

  test('a known template id is kept for the ad-hoc task', async () => {
    mockQueue.claim.mockResolvedValue(item({ templateId: 'inventory' }));
    mockDispatch.mockResolvedValue({ success: true, delivery: 'remote' });
    await resendQueuedEvent(item(), [], [make]);
    expect(mockDispatch.mock.calls[0][1].templateId).toBe('inventory');
  });

  test('a manual failure keeps the old auto-attempt count', async () => {
    mockQueue.claim.mockResolvedValue(item({ autoAttempts: 2, retryCount: 4 }));
    mockDispatch.mockResolvedValue({ success: false, status: 400, remoteAttempted: true });
    await expect(resendQueuedEvent(item(), [], [make])).resolves.toMatchObject({ status: 'failed' });
    expect(mockQueue.update).toHaveBeenCalledWith('q1', {
      status: 'failed',
      autoAttempts: 2,
      retryCount: 5,
      nextAttemptAt: undefined,
      lastHttpStatus: 400,
    });
  });

  test('a second automatic pass while one runs does nothing', async () => {
    let release!: (value: QueuedOfflineEvent[]) => void;
    mockQueue.getQueue.mockReturnValueOnce(new Promise(resolve => { release = resolve; }));
    const first = runDueDeliveries([], [make], NOW);
    await expect(runDueDeliveries([], [make], NOW)).resolves.toEqual({ attempted: 0, sent: 0 });
    release([]);
    await expect(first).resolves.toEqual({ attempted: 0, sent: 0, nextDueAt: undefined });
  });

  test('Wi-Fi-only items wait on mobile data (also when the check fails) and send on Wi-Fi', async () => {
    const wifi = (id: string) => item({ id, payload: { routingMode: 'hybrid_auto', data: { wifiOnly: true } } as never });
    mockQueue.getQueue.mockResolvedValueOnce([wifi('w3'), wifi('w2'), wifi('w1')]).mockResolvedValue([]);
    mockQueue.claim.mockImplementation(async (id: string) => wifi(id));
    mockUnmetered.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('no')).mockResolvedValueOnce(true);
    mockDispatch.mockResolvedValue({ success: true, delivery: 'remote' });
    const result = await runDueDeliveries([], [make], NOW);
    expect(result).toEqual({ attempted: 3, sent: 1, nextDueAt: undefined });
    const later = new Date(NOW + 10 * 60 * 1000).toISOString();
    expect(mockQueue.update).toHaveBeenCalledWith('w1', { nextAttemptAt: later });
    expect(mockQueue.update).toHaveBeenCalledWith('w2', { nextAttemptAt: later });
    expect(mockDispatch).toHaveBeenCalledTimes(1);
  });

  test('without any cloud connection the item is retried in an hour; items without a time are not "upcoming"', async () => {
    mockQueue.getQueue
      .mockResolvedValueOnce([item()])
      .mockResolvedValueOnce([item({ nextAttemptAt: undefined }), item({ id: 'q2', nextAttemptAt: new Date(NOW + 5000).toISOString() })]);
    const result = await runDueDeliveries([], [deviceConn], NOW);
    expect(mockQueue.update).toHaveBeenCalledWith('q1', { status: 'pending' });
    expect(mockQueue.update).toHaveBeenCalledWith('q1', { nextAttemptAt: new Date(NOW + 60 * 60 * 1000).toISOString() });
    expect(result).toEqual({ attempted: 1, sent: 0, nextDueAt: NOW + 5000 });
  });

  test('resending everything counts skipped items separately', async () => {
    mockQueue.claim.mockResolvedValueOnce(undefined).mockImplementation(async (id: string) => item({ id }));
    mockDispatch.mockResolvedValueOnce({ success: true, delivery: 'remote' }).mockResolvedValueOnce({ success: false });
    await expect(
      resendAllQueued([item({ id: 'a' }), item({ id: 'b' }), item({ id: 'c' })], [], [make]),
    ).resolves.toEqual({ sent: 1, failed: 1, skipped: 1 });
  });

  test('the destination picked in the chat wins unless it is the device', async () => {
    const chosen = (connectionId: string) =>
      item({ payload: { routingMode: 'edge_local', data: { connectionId } } as never });
    mockDispatch.mockResolvedValue({ success: true, delivery: 'remote' });
    mockQueue.claim.mockResolvedValueOnce(chosen('n8n')).mockResolvedValueOnce(chosen('dev'));
    await resendQueuedEvent(item(), [], [make, n8n, deviceConn]);
    await resendQueuedEvent(item(), [], [make, n8n, deviceConn]);
    expect(mockDispatch.mock.calls.map(call => call[0].id)).toEqual(['n8n', 'make']);
    expect(mockDispatch.mock.calls[0][2].routingMode).toBe('hybrid_auto');
  });

  test('a saved task is used when it exists', async () => {
    const task = { id: 'saved', name: 'Saved', templateId: 'inventory' } as QuickTask;
    mockQueue.claim.mockResolvedValue(item({ taskId: 'saved' }));
    mockDispatch.mockResolvedValue({ success: true, delivery: 'local' });
    await expect(resendQueuedEvent(item(), [task], [make])).resolves.toMatchObject({ status: 'failed' });
    expect(mockDispatch.mock.calls[0][1]).toBe(task);
  });
});

describe('recordingSession', () => {
  function deferred<T>() {
    let resolve!: (value: T) => void;
    let reject!: (error: unknown) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  }

  const file = { id: 'f', name: 'a.m4a', uri: '/rec/a.m4a', mimeType: 'audio/mp4' as const, byteLength: 1, base64: 'YQ==' };

  function setup(overrides: Partial<RecordingPort> = {}) {
    let onProgress: (value: RecordingProgress) => void = () => undefined;
    const port = {
      requestPermission: jest.fn(async (): Promise<void> => undefined),
      start: jest.fn(async (callback: (value: RecordingProgress) => void) => {
        onProgress = callback;
        return file.uri;
      }),
      stop: jest.fn(async () => file.uri),
      read: jest.fn(async () => file),
      removeOwned: jest.fn(async () => undefined),
      release: jest.fn(async () => undefined),
      ...overrides,
    };
    const states = jest.fn();
    const session = createRecordingSession(port as RecordingPort, states);
    return { port, states, session, progress: (value: RecordingProgress) => onProgress(value) };
  }

  test('start is shared while pending, a no-op while recording, and refused after dispose', async () => {
    const { session, port } = setup();
    const first = session.start();
    expect(session.start()).toBe(first);
    await first;
    await expect(session.start()).resolves.toBeUndefined();
    expect(port.start).toHaveBeenCalledTimes(1);
    await session.dispose();
    await expect(session.start()).rejects.toThrow('captureCancelled');
    await expect(session.stop()).rejects.toThrow('captureCancelled');
  });

  test('progress only moves forward and only while recording', async () => {
    const { session, states, progress } = setup();
    await session.start();
    states.mockClear();
    progress({ durationMs: 500, metering: -20 });
    progress({ durationMs: 100 });
    progress({ durationMs: Number.NaN });
    expect(states.mock.calls).toEqual([['recording', { durationMs: 500, metering: -20 }]]);
    await session.stop();
    states.mockClear();
    progress({ durationMs: 900 });
    expect(states).not.toHaveBeenCalled();
  });

  test('closing while permission is pending never starts the recorder', async () => {
    const permission = deferred<void>();
    const { session, port, states } = setup({ requestPermission: jest.fn(() => permission.promise) });
    const starting = session.start();
    const disposing = session.dispose();
    permission.resolve();
    await expect(starting).rejects.toThrow('captureCancelled');
    await disposing;
    expect(port.start).not.toHaveBeenCalled();
    expect(session.phase).toBe('disposed');
    expect(states).toHaveBeenCalledTimes(1);
    expect(session.dispose()).toBe(disposing);
  });

  test('closing while the recorder starts leaves it unpublished and cleans the file up', async () => {
    const started = deferred<string>();
    const { session, port, states, progress } = setup({
      start: jest.fn(() => started.promise),
    });
    const starting = session.start();
    await Promise.resolve();
    await Promise.resolve();
    const disposing = session.dispose();
    started.resolve(file.uri);
    await starting;
    await disposing;
    progress({ durationMs: 10 });
    expect(states.mock.calls.map(call => call[0])).toEqual(['starting']);
    expect(port.removeOwned).toHaveBeenCalledWith(file.uri);
  });

  test('stop is shared while pending and refuses a new start meanwhile', async () => {
    const stopped = deferred<string>();
    const { session } = setup({ stop: jest.fn(() => stopped.promise) });
    await session.start();
    const stopping = session.stop();
    expect(session.stop()).toBe(stopping);
    await Promise.resolve();
    await Promise.resolve();
    expect(session.phase).toBe('stopping');
    await expect(session.start()).rejects.toThrow('captureBusy');
    stopped.resolve(file.uri);
    await expect(stopping).resolves.toBe(file);
  });

  test('stop without a recording, or with a different path, is cancelled or invalid', async () => {
    const idle = setup();
    await expect(idle.session.stop()).rejects.toThrow('captureCancelled');

    const wrong = setup({ stop: jest.fn(async () => '/elsewhere.m4a') });
    await wrong.session.start();
    await expect(wrong.session.stop()).rejects.toThrow('invalidRecordingPath');
    expect(wrong.port.removeOwned).toHaveBeenCalledWith(file.uri);
    expect(wrong.session.phase).toBe('idle');
  });

  test('closing after the recorder stops, or while the file is read, cancels and removes it', async () => {
    const stopped = deferred<string>();
    const a = setup({ stop: jest.fn(() => stopped.promise) });
    await a.session.start();
    const stopA = a.session.stop();
    await Promise.resolve();
    await Promise.resolve();
    const disposeA = a.session.dispose();
    stopped.resolve(file.uri);
    await expect(stopA).rejects.toThrow('captureCancelled');
    await disposeA;
    expect(a.port.read).not.toHaveBeenCalled();
    expect(a.port.removeOwned).toHaveBeenCalledWith(file.uri);

    const read = deferred<typeof file>();
    const readMock = jest.fn(() => read.promise);
    const b = setup({ read: readMock });
    await b.session.start();
    const stopB = b.session.stop();
    for (let i = 0; i < 6 && readMock.mock.calls.length === 0; i += 1) await Promise.resolve();
    expect(readMock).toHaveBeenCalled();
    const disposeB = b.session.dispose();
    read.resolve(file);
    await expect(stopB).rejects.toThrow('captureCancelled');
    await disposeB;
    expect(b.port.removeOwned).toHaveBeenCalledWith(file.uri);
  });
});

describe('workflowFields', () => {
  const field = (overrides: Partial<WorkflowField>): WorkflowField => ({
    key: 'note',
    label: 'note',
    kind: 'text',
    value: '',
    ...overrides,
  });

  test('values and errors for blank, boolean and json fields', () => {
    expect(fieldValue(field({ value: '   ' }))).toBeNull();
    expect(fieldError(field({ kind: 'boolean', value: 'yes' }))).toBe('choice');
    expect(fieldError(field({ kind: 'boolean', value: 'false' }))).toBeUndefined();
    expect(fieldError(field({ kind: 'json', value: '{bad' }))).toBe('json');
    expect(fieldError(field({ kind: 'json', value: '{"api_key": 1}' }))).toBe('json');
    expect(fieldError(field({ kind: 'json', value: '{"ok": [1, null]}' }))).toBeUndefined();
  });

  test('non-object replies and over-long structured values give no fields', () => {
    expect(parseWorkflowFields('text')).toEqual([]);
    expect(parseWorkflowFields(null)).toEqual([]);
    const big = { data: { blob: { a: 'x'.repeat(3990), b: 'y'.repeat(100) }, ok: 'fine' } };
    expect(parseWorkflowFields(big).map(item => item.key)).toEqual(['ok']);
  });

  test('merging keeps earlier choices and adds new ones; no choices stays without the key', () => {
    const current = [field({ key: 'size', choices: ['S', 'M'] }), field({ key: 'plain' })];
    const merged = mergeWorkflowFields(current, [
      field({ key: 'size', value: 'S' }),
      field({ key: 'plain', value: 'p' }),
      field({ key: 'color', choices: ['red'] }),
    ]);
    expect(merged.find(item => item.key === 'size')?.choices).toEqual(['S', 'M']);
    expect(merged.find(item => item.key === 'plain')).not.toHaveProperty('choices');
    expect(merged.find(item => item.key === 'color')?.choices).toEqual(['red']);
  });

  test('standard keys map their aliases', () => {
    expect(standardFieldKey('total')).toBe('amount');
    expect(standardFieldKey('merchant')).toBe('vendor');
    expect(standardFieldKey('vendor')).toBe('vendor');
    expect(standardFieldKey('category')).toBe('category');
    expect(standardFieldKey('location')).toBe('location');
    expect(standardFieldKey('other')).toBeUndefined();
  });

  test('capture values skip unsafe keys and prefer the edited standard field', () => {
    expect(captureFieldValues({ amount: '5' })).toEqual({ amount: '5' });
    const values = captureFieldValues({
      amount: '120',
      workflow: [
        field({ key: 'total', kind: 'number', value: '99' }),
        field({ key: 'api_token', value: 'secret' }),
        field({ key: 'qty', kind: 'number', value: 'abc' }),
      ],
    });
    expect(values).toMatchObject({ amount: '120', total: 120 });
    expect(values).not.toHaveProperty('api_token');
    expect(values).not.toHaveProperty('qty');
  });

  test('the first invalid field label is reported, using the standard value when present', () => {
    expect(captureFieldsError({})).toBeUndefined();
    expect(captureFieldsError({ amount: '12', workflow: [field({ key: 'amount', label: 'Amount', kind: 'number', value: 'x' })] })).toBeUndefined();
    expect(captureFieldsError({ workflow: [field({ key: 'due', label: 'Due', kind: 'date', value: '2026-13-40' })] })).toBe('Due');
  });

  test('masking keeps json structure and number fields untouched', () => {
    const json = maskWorkflowField(field({ kind: 'json', value: '{"card":"4111 1111 1111 1111","n":5,"list":["1234567890123"]}' }));
    expect(JSON.parse(json.value)).toEqual({ card: '••••111', n: 5, list: ['••••123'] });
    const number = field({ kind: 'number', value: '1234567890123' });
    expect(maskWorkflowField(number)).toBe(number);
    expect(maskWorkflowField(field({ value: 'card 1234567890123' })).value).toBe('card ••••123');
  });
});
