/**
 * QA pins for the three processing modes and the on-device model, as they
 * behave today. See docs/eveSense/DE_XUAT_AI_TREN_MAY.md.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/i18n';
import { dispatchTaskEvent } from '@/services/evesense/dispatcher';
import { offlineQueue } from '@/services/evesense/offlineQueue';
import { isAutoDeliverable } from '@/services/evesense/queueSync';
import { resolveIntent } from '@/services/evesense/intentRouter';
import {
  captureRoutingMode,
  destinationForPickedTask,
  resolveCaptureConnection,
  staysOnDevice,
} from '@/screens/EveSenseHome/captureDestination';
import { fanOutPayload } from '@/screens/EveSenseHome/captureSend';
import { generateLocalReply, releaseLocalModel } from '@/services/ai/onDevice/localModel';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const mockInit = jest.fn();
jest.mock('llama.rn', () => ({ initLlama: (...args: unknown[]) => mockInit(...args) }));
jest.mock('@/services/ai/onDevice/modelFiles', () => ({
  modelFilePort: {
    exists: async (file: string) => file.startsWith('qwen3-0.6b-q8'),
    size: async () => jest.requireActual('@/services/ai/onDevice/modelPackages').getModelPackage('qwen3-0.6b-q8').bytes,
    uri: (file: string) => `/models/${file}`,
  },
}));
jest.mock('@/services/ai/onDevice/deviceProbe', () => ({ readDeviceAiSnapshot: jest.fn() }));
jest.mock('@/services/ai/onDevice/runtimeProbe', () => ({ readNativeRuntimeSnapshot: jest.fn() }));

const now = new Date().toISOString();
const make: AutomationConnection = {
  id: 'make', name: 'My Make', provider: 'make', webhookUrl: 'https://hook.example.com/x', createdAt: now, updatedAt: now,
};
const task: QuickTask = {
  id: 'task', name: 'Chi tiêu', templateId: 'expense', templateVersion: 1, pinned: false,
  reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: now, updatedAt: now,
};
const NOTE = 'hoa don ca phe 45.000 d';

let request: jest.SpyInstance;

beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  request = jest.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    status: 200,
    headers: { get: () => null },
    json: async () => ({}),
    text: async () => '{}',
  } as unknown as Response);
});

afterEach(async () => {
  request.mockRestore();
  mockInit.mockReset();
  await releaseLocalModel();
});

describe('processing modes, capture to result', () => {
  test('on device: nothing is requested even with a connection, and the save is never auto-sent later', async () => {
    const result = await dispatchTaskEvent(make, task, { routingMode: 'edge_local', transcript: NOTE });
    expect(request).not.toHaveBeenCalled();
    expect(result).toMatchObject({ success: true, delivery: 'local' });
    const [item] = await offlineQueue.getQueue();
    expect(item.localResult).toMatchObject({ localOnly: true, inferredIntent: 'expense', totalAmount: 45000 });
    expect(isAutoDeliverable(item)).toBe(false);
  });

  test('hybrid with no connection keeps the capture on the phone', async () => {
    const result = await dispatchTaskEvent(undefined, task, { routingMode: 'hybrid_auto', transcript: NOTE });
    expect(request).not.toHaveBeenCalled();
    expect(result.delivery).toBe('local');
  });

  test('hybrid with a connection sends a text-only note to the cloud too (no photo, nothing "hard")', async () => {
    await dispatchTaskEvent(make, task, { routingMode: 'hybrid_auto', transcript: NOTE });
    expect(request).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String((request.mock.calls[0][1] as RequestInit).body));
    expect(body).toMatchObject({ routingMode: 'hybrid_auto', inferredIntent: 'expense', voice: { transcript: NOTE } });
    expect(body.image).toBeUndefined();
  });

  test('cloud only with no connection refuses: nothing requested, nothing kept', async () => {
    const result = await dispatchTaskEvent(undefined, task, { routingMode: 'cloud_ai', transcript: NOTE });
    expect(request).not.toHaveBeenCalled();
    expect(result.success).toBe(false);
    expect(await offlineQueue.getQueue()).toEqual([]);
  });

  test('the keyword classifier runs on the phone for hybrid and on device, never for cloud only', () => {
    expect(resolveIntent('hybrid_auto', 'auto', NOTE).intent).toBe('expense');
    expect(resolveIntent('edge_local', 'auto', NOTE).intent).toBe('expense');
    expect(resolveIntent('cloud_ai', 'auto', NOTE)).toEqual({ intent: 'auto', confidence: 0, matchedKeywords: [] });
    expect(resolveIntent('cloud_ai', 'calendar', NOTE).intent).toBe('calendar');
  });

  test('only an explicitly picked destination lets an on-device capture go out', () => {
    expect(captureRoutingMode('edge_local')).toBe('edge_local');
    expect(captureRoutingMode('edge_local', 'make')).toBe('hybrid_auto');
    expect(captureRoutingMode('cloud_ai', 'device')).toBe('edge_local');
    expect(staysOnDevice('edge_local', make)).toBe(true);
    expect(staysOnDevice('hybrid_auto', make)).toBe(false);
    expect(staysOnDevice('hybrid_auto', undefined)).toBe(true);
    expect(fanOutPayload({ routingMode: 'edge_local' }, { index: 0, connectionId: 'make', newId: () => 'n' }).routingMode)
      .toBe('hybrid_auto');
  });

  test('edge_local never resolves to a connection even when the task has one', () => {
    const receipts: QuickTask = { ...task, id: 'receipts', connectionId: 'make' };
    // A task picked for the user (photo read as a receipt) brings no one-off destination.
    const destinationId = destinationForPickedTask('edge_local', receipts);
    expect(destinationId).toBeUndefined();
    const mode = captureRoutingMode('edge_local', destinationId);
    expect(mode).toBe('edge_local');
    const bound = resolveCaptureConnection({
      mode, destinationId, selectedTask: receipts, tasks: [receipts], connections: [make],
    });
    expect(bound).toBeUndefined();
    expect(staysOnDevice(mode, bound)).toBe(true);
    // Other modes still follow the picked task to its connection.
    expect(destinationForPickedTask('hybrid_auto', receipts)).toBe('make');
    expect(destinationForPickedTask('cloud_ai', receipts)).toBe('make');
  });
});

describe('on-device model reply', () => {
  test('a reply is produced on the phone without any request and only confirms the save', async () => {
    mockInit.mockResolvedValue({
      completion: async () => ({ text: 'Đã lưu ghi chú của bạn.' }),
      stopCompletion: async () => undefined,
      release: async () => undefined,
    });
    const reply = await generateLocalReply('Tưới cây ngoài ban công');
    expect(reply).toEqual({ text: 'Đã lưu ghi chú của bạn.', language: 'vi-VN' });
    expect(request).not.toHaveBeenCalled();
  });

  test('a reply that states a fact the note does not have is dropped', async () => {
    mockInit.mockResolvedValue({
      completion: async () => ({ text: 'Đã lưu khoản chi 90.000 đồng.' }),
      stopCompletion: async () => undefined,
      release: async () => undefined,
    });
    expect(await generateLocalReply('Tưới cây ngoài ban công')).toBeUndefined();
  });

  test('the reply time limit also covers loading the model', async () => {
    mockInit.mockReturnValue(new Promise(() => undefined)); // model load that never finishes
    const outcome = await Promise.race([
      generateLocalReply('Tưới cây ngoài ban công', 20).then(reply => ({ reply })),
      new Promise(resolve => setTimeout(() => resolve('still waiting'), 500)),
    ]);
    // Same fallback as a reply that runs out of time: no text, the plain "saved" message.
    expect(outcome).toEqual({ reply: undefined });
  });

  test('a model that finishes loading after the limit is kept for the next reply', async () => {
    let finishLoad: (value: unknown) => void = () => undefined;
    const completion = jest.fn(async () => ({ text: 'Đã lưu ghi chú của bạn.' }));
    mockInit.mockReturnValue(new Promise(resolve => { finishLoad = resolve; }));
    expect(await generateLocalReply('Tưới cây ngoài ban công', 20)).toBeUndefined();
    finishLoad({ completion, stopCompletion: async () => undefined, release: async () => undefined });
    expect(await generateLocalReply('Tưới cây ngoài ban công', 1000)).toEqual({ text: 'Đã lưu ghi chú của bạn.', language: 'vi-VN' });
    expect(mockInit).toHaveBeenCalledTimes(1);
    expect(completion).toHaveBeenCalledTimes(1);
  });

  test('a model released while still loading is freed when the load lands', async () => {
    let finishLoad: (value: unknown) => void = () => undefined;
    const release = jest.fn(async () => undefined);
    mockInit.mockReturnValue(new Promise(resolve => { finishLoad = resolve; }));
    expect(await generateLocalReply('Tưới cây ngoài ban công', 20)).toBeUndefined();
    await releaseLocalModel();
    finishLoad({ completion: jest.fn(), stopCompletion: async () => undefined, release });
    await new Promise<void>(resolve => { setTimeout(() => resolve(), 0); });
    expect(release).toHaveBeenCalledTimes(1);
  });

  test('a reply that runs past the limit is stopped and falls back', async () => {
    const stopCompletion = jest.fn(async () => undefined);
    mockInit.mockResolvedValue({
      completion: () => new Promise(() => undefined),
      stopCompletion,
      release: async () => undefined,
    });
    expect(await generateLocalReply('Tưới cây ngoài ban công', 20)).toBeUndefined();
    expect(stopCompletion).toHaveBeenCalledTimes(1);
  });
});
