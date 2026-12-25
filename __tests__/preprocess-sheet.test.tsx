import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { MultimodalDialogueSheet, type MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import type { CaptureDraft } from '@/screens/EveSenseHome/types';
import type { AutomationConnection, QuickTask } from '@/types/evesense';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { releaseLocalModel } from '@/services/ai/onDevice/localModel';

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
    exists: async (file: string) => Boolean(mockInstalled) && file.startsWith(mockInstalled),
    size: async () =>
      jest.requireActual('@/services/ai/onDevice/modelPackages').getModelPackage(mockInstalled).bytes,
    uri: (file: string) => file,
  },
}));

const expense: QuickTask = {
  id: 'expense-qa', templateId: 'expense', templateVersion: 1, name: 'Chi tiêu nhà',
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true,
  createdAt: '2026-12-11T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z',
};
const repair: QuickTask = { ...expense, id: 'repair-qa', templateId: 'maintenance_request', name: 'Báo hỏng' };
const cloud: AutomationConnection = {
  id: 'qa-n8n', name: 'Máy chủ QA', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/qa', createdAt: '', updatedAt: '',
} as AutomationConnection;

let view: TestRenderer.ReactTestRenderer;
let props: MultimodalDialogueSheetProps;
const draftChange = jest.fn<void, [CaptureDraft]>();
const dispatch = jest.fn<Promise<void>, [CaptureDraft]>();
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function');
const press = async (id: string) => { await act(async () => { await nodes(id)[0].props.onPress(); }); };
const latest = () => draftChange.mock.calls.at(-1)![0];
const total = () => latest().fields?.workflow?.find(field => field.key === 'total');
const shows = (id: string) => view.root.findAll(node => node.props.testID === id).length > 0;
const text = () => JSON.stringify(view.toJSON());
const wait = (ms: number) => act(async () => { await new Promise<void>(resolve => setTimeout(() => resolve(), ms)); });

const render = () => (
  <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
    <MultimodalDialogueSheet {...props} />
  </SafeAreaProvider>
);
async function mount(changes: Partial<MultimodalDialogueSheetProps> = {}) {
  props = {
    visible: true, onClose: jest.fn(), selectedTask: expense, activeProfileLabel: expense.name,
    activeProfileColor: '#000000', destinationLabel: 'Trên máy', routingMode: 'edge_local', inferredIntent: 'expense',
    isTransmitting: false, transmissionFeedback: { type: 'idle', message: '' },
    onDraftChange: draftChange, onConfirmDispatch: dispatch, onPickTask: jest.fn(), ...changes,
  };
  await act(async () => { view = TestRenderer.create(render()); });
}
async function type(value: string) {
  const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => { input.props.onChangeText(value); });
}

beforeEach(async () => {
  await i18n.changeLanguage('vi');
  mockInstalled = '';
  mockCompletion.mockReset();
  useAppStore.setState({ quickTasks: [expense, repair] });
  draftChange.mockClear();
  dispatch.mockReset().mockResolvedValue(undefined);
  jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
  jest.spyOn(captureDrafts, 'list').mockResolvedValue([]);
});
afterEach(async () => {
  await act(async () => view?.unmount());
  await releaseLocalModel();
  jest.restoreAllMocks();
});

test('on device, a missing amount is asked on the phone instead of sending; the answer fills it', async () => {
  await mount();
  await type('Mua đồ 45.000 và 30.000 ở chợ');
  await press('confirm-capture');
  expect(dispatch).not.toHaveBeenCalled();
  expect(text()).toContain(i18n.t('evesense.preprocess.ask.amountWhich', { field: 'tổng tiền' }));
  expect(text()).toContain('45.000 đ');
  expect(text()).toContain('30.000 đ');
  await press('local-suggestion-1');
  // Answering never sends by itself.
  expect(dispatch).not.toHaveBeenCalled();
  expect(shows('local-answer')).toBe(true);
  expect(total()).toMatchObject({ value: '30000', edited: true });
  expect(latest().fields?.amount).toBe('30000');
  await press('confirm-capture');
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0][0].fields?.amount).toBe('30000');
});

test('skipping the question lets the next Send go as it is', async () => {
  await mount();
  await type('Ăn trưa với khách');
  await press('confirm-capture');
  expect(dispatch).not.toHaveBeenCalled();
  expect(text()).toContain(i18n.t('evesense.preprocess.ask.amount', { field: 'tổng tiền' }));
  await press('local-suggestion-0');
  expect(text()).toContain(i18n.t('evesense.preprocess.skip'));
  await press('confirm-capture');
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('an unclear kind asks which task, with the user task names; picking one does not send', async () => {
  const onPickTask = jest.fn();
  await mount({ selectedTask: { ...expense, id: 'capture-1', name: 'Tự động' }, inferredIntent: 'auto', activeProfileLabel: 'Tự động', onPickTask });
  await type('Hóa đơn sửa ống nước bị rò rỉ');
  await press('confirm-capture');
  expect(dispatch).not.toHaveBeenCalled();
  expect(text()).toContain(i18n.t('evesense.preprocess.ask.kind'));
  expect(text()).toContain('Chi tiêu nhà');
  expect(text()).toContain('Báo hỏng');
  await press('local-suggestion-1');
  expect(onPickTask).toHaveBeenCalledWith(repair);
  expect(dispatch).not.toHaveBeenCalled();
});

test('Hybrid with a connection never holds the send back', async () => {
  await mount({ routingMode: 'hybrid_auto', boundConnection: cloud, destinationLabel: cloud.name });
  await type('Ăn trưa với khách');
  await press('confirm-capture');
  expect(shows('local-question')).toBe(false);
  expect(dispatch).toHaveBeenCalledTimes(1);
});

test('after typing settles, a clear amount is pre-filled but a user-edited amount is kept', async () => {
  await mount();
  await type('Ăn trưa 65.000đ');
  await wait(900);
  expect(total()?.value).toBe('65000');
  expect(total()?.edited).toBeFalsy();
  // A later, different amount replaces what this step filled.
  await type('Ăn trưa 70.000đ');
  await wait(900);
  expect(total()?.value).toBe('70000');
  expect(dispatch).not.toHaveBeenCalled();
});

test('a value the user set is never overwritten by pre-filling', async () => {
  await mount();
  await type('Ăn trưa');
  await press('draft-field-amount');
  for (const digit of '90000') await press(`key-${digit}`);
  await press('field-save');
  await type('Ăn trưa 65.000đ');
  await wait(900);
  expect(total()).toMatchObject({ value: '90000', edited: true });
});

test('no model installed: rules only, no analysing status', async () => {
  await mount();
  await type('Ăn trưa với khách');
  await wait(900);
  expect(shows('preprocess-analyzing')).toBe(false);
  expect(mockCompletion).not.toHaveBeenCalled();
});

test('with a model, the analysing status shows and can be cancelled; nothing is sent', async () => {
  mockInstalled = 'qwen3-0.6b-q8';
  mockCompletion.mockReturnValue(new Promise(() => undefined));
  await mount();
  await type('Ăn trưa với khách');
  await wait(900);
  expect(shows('preprocess-analyzing')).toBe(true);
  expect(text()).toContain(i18n.t('evesense.preprocess.analyzing'));
  await press('preprocess-cancel');
  expect(shows('preprocess-analyzing')).toBe(false);
  expect(dispatch).not.toHaveBeenCalled();
});

test('Cloud AI does not read the capture on the phone', async () => {
  mockInstalled = 'qwen3-0.6b-q8';
  await mount({ routingMode: 'cloud_ai', boundConnection: cloud, destinationLabel: cloud.name });
  await type('Ăn trưa 65.000đ');
  await wait(900);
  expect(total()?.value).toBe('');
  expect(mockCompletion).not.toHaveBeenCalled();
});
