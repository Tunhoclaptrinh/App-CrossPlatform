import i18n from '@/i18n';
import { GIB, modelFitsDevice } from '@/services/ai/onDevice/compatibility';
import { cleanLocalReply, findInstalledModel, firstSentence, generateLocalReply, releaseLocalModel, replyLanguage } from '@/services/ai/onDevice/localModel';
import type { ModelArtifactPort } from '@/services/ai/onDevice/modelInstaller';
import { MODEL_PACKAGES, modelFileName } from '@/services/ai/onDevice/modelPackages';
import { isGroundedReply, noteLanguage } from '@/services/ai/onDevice/replyGuard';

const mockCompletion = jest.fn();
let mockInstalled = '';
jest.mock('llama.rn', () => ({
  initLlama: async () => ({
    completion: mockCompletion,
    stopCompletion: async () => undefined,
    release: async () => undefined,
  }),
}));
jest.mock('@/services/ai/onDevice/modelFiles', () => ({
  modelFilePort: {
    exists: async (file: string) => file.startsWith(mockInstalled),
    size: async () =>
      jest.requireActual('@/services/ai/onDevice/modelPackages').getModelPackage(mockInstalled).bytes,
    uri: (file: string) => file,
  },
}));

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

test('the note language wins when clear, otherwise the app setting', () => {
  expect(noteLanguage('Cất đồ trong tủ', 'en')).toBe('vi');
  expect(noteLanguage('Bought a 45k coffee at Highlands', 'vi')).toBe('en');
  expect(noteLanguage('Ghi nho do cat trong tu', 'vi')).toBe('vi');
  expect(noteLanguage('Ghi nho do cat trong tu', 'en')).toBe('en');
  expect(noteLanguage('Mua the o My Dinh', 'en')).toBe('en');
  expect(noteLanguage('Taxi 60k', 'vi')).toBe('vi');
});

test('replies may not state anything the note does not', () => {
  const note = 'Ghi nho do cat trong tu';
  expect(isGroundedReply('Got it, I saved your 30000 taxi to the airport.', note, 'en')).toBe(false);
  expect(isGroundedReply('Đã lưu khoản taxi 60 nghìn ra sân bay.', note, 'vi')).toBe(false);
  expect(isGroundedReply('Đã lưu ghi chú cất đồ trong tủ nhé! 👍', note, 'vi')).toBe(true);
  expect(isGroundedReply('Đã lưu ghi chú trong tủ lạnh.', note, 'vi')).toBe(false);
  expect(isGroundedReply('Got it, I saved your note.', note, 'en')).toBe(true);
  expect(isGroundedReply('Saved your 30.000 parking fee.', 'Parking fee 30000', 'en')).toBe(true);
  expect(isGroundedReply('Saved your 40000 parking fee.', 'Parking fee 30000', 'en')).toBe(false);
  expect(isGroundedReply('已保存。', note, 'vi')).toBe(false);
});

describe('generateLocalReply', () => {
  const [small, qwen] = MODEL_PACKAGES;
  beforeEach(async () => {
    mockCompletion.mockReset();
    mockInstalled = qwen.id;
    await releaseLocalModel();
    await i18n.changeLanguage('vi');
  });
  afterAll(() => i18n.changeLanguage('vi'));

  test('drops an invented expense so only the plain saved message shows', async () => {
    mockCompletion.mockResolvedValue({ text: 'Đã lưu khoản taxi 30000 ra sân bay.' });
    expect(await generateLocalReply('Ghi nho do cat trong tu')).toBeUndefined();
  });

  test('answers an ambiguous note in the app language', async () => {
    mockCompletion.mockResolvedValue({ text: 'Đã lưu ghi chú của bạn.' });
    expect(await generateLocalReply('Ghi nho do cat trong tu')).toEqual({
      text: 'Đã lưu ghi chú của bạn.',
      language: 'vi-VN',
    });
    await i18n.changeLanguage('en');
    mockCompletion.mockResolvedValue({ text: 'Got it, I saved your note.' });
    expect(await generateLocalReply('Ghi nho do cat trong tu')).toEqual({
      text: 'Got it, I saved your note.',
      language: 'en-US',
    });
  });

  test('an English-only model stays silent when the reply should be Vietnamese', async () => {
    mockInstalled = small.id;
    expect(await generateLocalReply('Ghi nho do cat trong tu')).toBeUndefined();
    expect(mockCompletion).not.toHaveBeenCalled();
    mockCompletion.mockResolvedValue({ text: 'Got it, I saved your coffee.' });
    expect(await generateLocalReply('Bought a coffee this morning')).toMatchObject({ language: 'en-US' });
  });
});
