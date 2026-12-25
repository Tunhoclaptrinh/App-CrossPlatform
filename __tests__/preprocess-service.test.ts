import { findAmounts, findDates, isGroundedValue } from '@/services/ai/onDevice/extractFields';
import { releaseLocalModel } from '@/services/ai/onDevice/localModel';
import {
  parseModelJson,
  prefillFields,
  preprocessCapture,
  preprocessWithRules,
  type PreprocessInput,
} from '@/services/ai/onDevice/preprocess';
import { detectIntentCandidates } from '@/services/ai/localParser';
import type { WorkflowField } from '@/services/evesense/workflowFields';

const mockCompletion = jest.fn();
const mockStop = jest.fn(async () => undefined);
let mockInstalled = '';
jest.mock('llama.rn', () => ({
  initLlama: async () => ({
    completion: mockCompletion,
    stopCompletion: mockStop,
    release: async () => undefined,
  }),
}));
jest.mock('@/services/ai/onDevice/modelFiles', () => ({
  modelFilePort: {
    exists: async (file: string) => Boolean(mockInstalled) && file.startsWith(mockInstalled),
    size: async () =>
      jest.requireActual('@/services/ai/onDevice/modelPackages').getModelPackage(mockInstalled).bytes,
    uri: (file: string) => file,
  },
}));

const expenseForm: WorkflowField[] = [
  { key: 'total', label: 'Tổng tiền', kind: 'number', value: '' },
  { key: 'merchant', label: 'Nơi mua', kind: 'text', value: '' },
  { key: 'date', label: 'Ngày', kind: 'date', value: '' },
];
const tasks = [
  { id: 'task-expense', name: 'Chi tiêu nhà', templateId: 'expense' },
  { id: 'task-repair', name: 'Báo hỏng', templateId: 'maintenance_request' },
  { id: 'task-items', name: 'Đồ đạc', templateId: 'inventory' },
];
const input = (changes: Partial<PreprocessInput> = {}): PreprocessInput => ({
  text: '',
  selectedIntent: 'expense',
  templateId: 'expense',
  taskLocked: true,
  form: expenseForm,
  tasks,
  ...changes,
});
const reply = (value: unknown) => ({ text: JSON.stringify(value) });

beforeEach(() => {
  mockInstalled = 'qwen3-0.6b-q8';
  mockCompletion.mockReset();
  mockStop.mockClear();
});
afterEach(async () => {
  await releaseLocalModel();
});

describe('rules', () => {
  test('amounts and dates are read without taking years, phones or counts as money', () => {
    expect(findAmounts('Ăn trưa 65.000đ, cà phê 30k, tổng 95000 đồng')).toEqual([65000, 30000, 95000]);
    expect(findAmounts('Gọi 0912345678 ngày 12/03/2026, gửi 3 cái hộp')).toEqual([]);
    expect(findDates('Mua ngày 12/03/2026 và 2026-03-14')).toEqual(['2026-03-14', '2026-03-12']);
    expect(findDates('30/02/2026')).toEqual([]);
  });

  test('keyword clashes give several candidate kinds; a negated note gives none', () => {
    expect(detectIntentCandidates('Hóa đơn sửa ống nước bị rò rỉ')).toEqual(['expense', 'incident']);
    expect(detectIntentCandidates('Không phải hóa đơn')).toEqual([]);
  });

  test('a single clear amount, the vendor and the date fill empty fields', () => {
    const result = preprocessWithRules(input({ text: 'Highlands Coffee 12/03/2026 tổng 65.000đ' }));
    expect(result.source).toBe('rules');
    expect(result.fields.map(field => [field.key, field.value])).toEqual([
      ['total', '65000'],
      ['merchant', 'Highlands Coffee'],
      ['date', '2026-03-12'],
    ]);
    expect(result.missing).toEqual([]);
    expect(result.question).toBeUndefined();
  });

  test('missing amount asks with the amounts found in the text', () => {
    const result = preprocessWithRules(input({ text: 'Mua đồ 45.000 và 30.000 ở chợ' }));
    expect(result.missing).toEqual(['total']);
    expect(result.question).toEqual({ key: 'amountWhich', field: 'total' });
    expect(result.suggestions).toEqual([
      { kind: 'field', key: 'total', label: '45.000 đ', value: '45000' },
      { kind: 'field', key: 'total', label: '30.000 đ', value: '30000' },
      { kind: 'skip' },
    ]);
  });

  test('no amount at all offers the amounts the user often enters', () => {
    const result = preprocessWithRules(input({ text: 'Ăn trưa với khách', recentAmounts: ['50000'] }));
    expect(result.question).toEqual({ key: 'amount', field: 'total' });
    expect(result.suggestions?.[0]).toEqual({ kind: 'field', key: 'total', label: '50.000 đ', value: '50000' });
  });

  test('an unclear kind asks which kind, with the user task names as answers', () => {
    const result = preprocessWithRules(
      input({ text: 'Hóa đơn sửa ống nước bị rò rỉ', selectedIntent: 'auto', taskLocked: false, form: [] }),
    );
    expect(result.question).toEqual({ key: 'kind' });
    expect(result.suggestions).toEqual([
      { kind: 'task', taskId: 'task-expense', label: 'Chi tiêu nhà' },
      { kind: 'task', taskId: 'task-repair', label: 'Báo hỏng' },
      { kind: 'skip' },
    ]);
  });

  test('a note that is not about money asks nothing', () => {
    const result = preprocessWithRules(input({ text: 'Mua sữa', selectedIntent: 'auto', taskLocked: false }));
    expect(result.question).toBeUndefined();
    expect(result.missing).toEqual([]);
  });

  test('a field the user edited is never overwritten; one filled before may be updated', () => {
    const form: WorkflowField[] = [
      { key: 'total', label: 'Tổng tiền', kind: 'number', value: '70000', edited: true },
      { key: 'merchant', label: 'Nơi mua', kind: 'text', value: 'Quán A' },
      { key: 'date', label: 'Ngày', kind: 'date', value: '' },
    ];
    const suggested: WorkflowField[] = [
      { ...form[0], value: '65000', edited: false },
      { ...form[1], value: 'Quán B' },
      { ...form[2], value: '2026-03-12' },
    ];
    expect(prefillFields(form, suggested, {}).map(field => field.key)).toEqual(['date']);
    expect(prefillFields(form, suggested, { merchant: 'Quán A' }).map(field => field.key)).toEqual(['merchant', 'date']);
    const rules = preprocessWithRules(input({ text: 'tổng 65.000đ', form }));
    expect(rules.fields.some(field => field.key === 'total')).toBe(false);
  });
});

describe('grounding', () => {
  test('only values found in the source text pass', () => {
    const source = 'Ăn phở 45.000 ở quán Bà Lan ngày 12/03/2026';
    expect(isGroundedValue('45000', 'number', source)).toBe(true);
    expect(isGroundedValue('45.000', 'number', source)).toBe(true);
    expect(isGroundedValue('99000', 'number', source)).toBe(false);
    expect(isGroundedValue('quán Bà Lan', 'text', source)).toBe(true);
    expect(isGroundedValue('quan ba lan', 'text', source)).toBe(true);
    expect(isGroundedValue('Highlands Coffee', 'text', source)).toBe(false);
    expect(isGroundedValue('2026-03-12', 'date', source)).toBe(true);
    expect(isGroundedValue('2026-03-13', 'date', source)).toBe(false);
    expect(isGroundedValue('["phở"]', 'json', source)).toBe(false);
  });

  test('model output is parsed defensively', () => {
    expect(parseModelJson('<think>x</think> ok {"task":null,"fields":{}} done')).toEqual({ task: null, fields: {} });
    expect(parseModelJson('not json')).toBeUndefined();
    expect(parseModelJson('[1,2]')).toBeUndefined();
  });

  test('invented values and unknown tasks from the model are dropped', async () => {
    mockCompletion.mockResolvedValue(
      reply({ task: 'task-hacked', fields: { total: 99000, merchant: 'Highlands Coffee', date: '2026-01-01' } }),
    );
    const result = await preprocessCapture(input({ text: 'Ăn trưa với khách' }));
    expect(mockCompletion).toHaveBeenCalledTimes(1);
    expect(result.source).toBe('model');
    expect(result.taskId).toBeUndefined();
    expect(result.fields).toEqual([]);
    expect(result.missing).toEqual(['total']);
    expect(result.question).toEqual({ key: 'amount', field: 'total' });
  });

  test('grounded model values fill the form and clear the question', async () => {
    mockCompletion.mockResolvedValue(reply({ task: null, fields: { total: '45.000', merchant: 'chị Lan' } }));
    const result = await preprocessCapture(input({ text: 'Mua đồ 45.000 và 30.000 với chị Lan' }));
    expect(result.fields.map(field => [field.key, field.value])).toEqual([
      ['total', '45000'],
      ['merchant', 'chị Lan'],
    ]);
    expect(result.missing).toEqual([]);
    expect(result.question).toBeUndefined();
    const request = mockCompletion.mock.calls[0][0];
    expect(request.response_format.json_schema.schema.properties.fields.properties).toHaveProperty('total');
    expect(request.enable_thinking).toBe(false);
  });

  test("the model's pick goes first among the user's tasks but is not applied", async () => {
    mockCompletion.mockResolvedValue(reply({ task: 'task-repair', fields: {} }));
    const result = await preprocessCapture(
      input({ text: 'Hóa đơn sửa ống nước bị rò rỉ', selectedIntent: 'auto', taskLocked: false, form: [] }),
    );
    expect(result.taskId).toBe('task-repair');
    expect(result.intent).toBe('auto');
    expect(result.suggestions?.[0]).toEqual({ kind: 'task', taskId: 'task-repair', label: 'Báo hỏng' });
    const schema = mockCompletion.mock.calls[0][0].response_format.json_schema.schema;
    expect(schema.properties.task.enum).toEqual(['task-expense', 'task-repair', null]);
  });
});

describe('model limits', () => {
  test('no model installed: rules only, no spinner', async () => {
    mockInstalled = '';
    const onModelStart = jest.fn();
    const result = await preprocessCapture(input({ text: 'Ăn trưa với khách' }), { onModelStart });
    expect(onModelStart).not.toHaveBeenCalled();
    expect(mockCompletion).not.toHaveBeenCalled();
    expect(result.source).toBe('rules');
    expect(result.question).toEqual({ key: 'amount', field: 'total' });
  });

  test('the English-only small model is not used for pre-routing', async () => {
    mockInstalled = 'smollm2-135m-q8';
    const onModelStart = jest.fn();
    await preprocessCapture(input({ text: 'Lunch with a client' }), { onModelStart });
    expect(onModelStart).not.toHaveBeenCalled();
  });

  test('nothing missing: the model is not loaded', async () => {
    const onModelStart = jest.fn();
    await preprocessCapture(input({ text: 'tổng 65.000đ' }), { onModelStart });
    expect(onModelStart).not.toHaveBeenCalled();
  });

  test('a timeout falls back to the rules result and stops the generation', async () => {
    mockCompletion.mockReturnValue(new Promise(() => undefined));
    const onModelStart = jest.fn();
    const result = await preprocessCapture(input({ text: 'Mua đồ 45.000 và 30.000' }), { timeoutMs: 20, onModelStart });
    expect(onModelStart).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ source: 'rules', timedOut: true, question: { key: 'amountWhich' } });
    expect(mockStop).toHaveBeenCalled();
  });

  test('cancel stops at once and gives the rules result', async () => {
    mockCompletion.mockReturnValue(new Promise(() => undefined));
    const controller = new AbortController();
    const pending = preprocessCapture(input({ text: 'Ăn trưa với khách' }), {
      signal: controller.signal,
      timeoutMs: 60_000,
      onModelStart: () => setTimeout(() => controller.abort(), 5),
    });
    const result = await pending;
    expect(result).toMatchObject({ source: 'rules', cancelled: true });
    expect(result.timedOut).toBeUndefined();
  });

  test('pre-processing never sends anything', async () => {
    const fetchSpy = jest.fn();
    const original = globalThis.fetch;
    globalThis.fetch = fetchSpy as unknown as typeof fetch;
    try {
      mockCompletion.mockResolvedValue(reply({ task: null, fields: { total: 45000 } }));
      await preprocessCapture(input({ text: 'Mua đồ 45.000 và 30.000' }));
      mockInstalled = '';
      await preprocessCapture(input({ text: 'Ăn trưa' }));
    } finally {
      globalThis.fetch = original;
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
