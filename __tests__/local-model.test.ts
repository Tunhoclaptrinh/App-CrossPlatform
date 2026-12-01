import { GIB, modelFitsDevice } from '@/services/ai/onDevice/compatibility';
import { cleanLocalReply, findInstalledModel, firstSentence, replyLanguage } from '@/services/ai/onDevice/localModel';
import type { ModelArtifactPort } from '@/services/ai/onDevice/modelInstaller';
import { MODEL_PACKAGES, modelFileName } from '@/services/ai/onDevice/modelPackages';

jest.mock('@/services/ai/onDevice/deviceProbe', () => ({ readDeviceAiSnapshot: jest.fn() }));
jest.mock('@/services/ai/onDevice/runtimeProbe', () => ({ readNativeRuntimeSnapshot: jest.fn() }));

const snapshot = (total: number, available: number, disk: number) => ({
  platform: 'android' as const,
  deviceName: 'QA',
  totalMemoryBytes: Math.round(total * GIB),
  availableMemoryBytes: Math.round(available * GIB),
  freeDiskBytes: Math.round(disk * GIB),
  measuredAt: Date.now(),
});

function port(files: Record<string, number>): ModelArtifactPort {
  return {
    mkdir: jest.fn(),
    exists: async file => file in files,
    size: async file => files[file],
    hash: jest.fn(),
    move: jest.fn(),
    remove: jest.fn(),
    uri: file => `/models/${file}`,
    download: jest.fn(),
  };
}

test('model fit follows each model budget and rejects stale or desktop readings', () => {
  expect(modelFitsDevice(snapshot(2.4, 1, 4), 'smollm2-135m')).toBe(true);
  expect(modelFitsDevice(snapshot(2.4, 1, 4), 'qwen3-0.6b')).toBe(false);
  expect(modelFitsDevice(snapshot(4, 2, 4), 'qwen3-0.6b')).toBe(true);
  expect(modelFitsDevice({ ...snapshot(8, 4, 8), measuredAt: Date.now() - 120_000 }, 'qwen3-0.6b')).toBe(false);
  expect(modelFitsDevice({ ...snapshot(8, 4, 8), platform: 'other' }, 'qwen3-0.6b')).toBe(false);
  expect(modelFitsDevice(snapshot(8, 4, 8), 'unknown')).toBe(false);
});

test('an installed model needs the exact audited size; partial files do not count', async () => {
  const [small, qwen] = MODEL_PACKAGES;
  expect(await findInstalledModel(port({}))).toBeUndefined();
  expect(await findInstalledModel(port({ [modelFileName(qwen)]: qwen.bytes - 1 }))).toBeUndefined();
  expect(await findInstalledModel(port({ [`${modelFileName(qwen)}.partial`]: qwen.bytes }))).toBeUndefined();
  const found = await findInstalledModel(port({ [modelFileName(small)]: small.bytes }));
  expect(found).toEqual({ model: small, path: `/models/${modelFileName(small)}` });
});

test('replies drop thinking blocks and special tokens', () => {
  expect(cleanLocalReply('<think>plan</think>\n Đã lưu khoản chi 45k. ')).toBe('Đã lưu khoản chi 45k.');
  expect(cleanLocalReply('Saved.<|im_end|>')).toBe('Saved.');
  expect(cleanLocalReply('<think>only thoughts</think>')).toBeUndefined();
});

test('replies keep one sentence and models answer in their own language', () => {
  expect(firstSentence('Got it, I saved your coffee. Do not invent facts.')).toBe('Got it, I saved your coffee.');
  expect(firstSentence('<think>x</think>Đã lưu khoản cà phê 45 nghìn!\nThêm dòng')).toBe('Đã lưu khoản cà phê 45 nghìn!');
  expect(firstSentence('No punctuation here')).toBe('No punctuation here');
  expect(replyLanguage(MODEL_PACKAGES[0])).toBe('en');
  expect(replyLanguage(MODEL_PACKAGES[1])).toBe('vi');
});
