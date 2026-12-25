import React from 'react';
import { Image, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { MultimodalDialogueSheet, type MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import type { CaptureDraft } from '@/screens/EveSenseHome/types';
import type { QuickTask } from '@/types/evesense';
import * as tools from '@/services/device/captureTools';
import * as nativeMedia from '@/services/evesense/nativeMedia';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { captureFieldValues, parseWorkflowFields } from '@/services/evesense/workflowFields';

const expense: QuickTask = {
  id: 'expense-qa', templateId: 'expense', templateVersion: 1, name: 'Hóa đơn / chi tiêu',
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true,
  createdAt: '2026-12-11T00:00:00Z', updatedAt: '2026-12-11T00:00:00Z',
};
const evidence: QuickTask = { ...expense, id: 'evidence-qa', templateId: 'expense_evidence', name: 'Hóa đơn có minh chứng' };
const debt: QuickTask = { ...expense, id: 'debt-qa', templateId: 'debt_note', name: 'Ghi nợ, cho vay' };
const invoice = 'HÓA ĐƠN QA\nTỔNG CỘNG: 45.000 đ';
let view: TestRenderer.ReactTestRenderer;
let props: MultimodalDialogueSheetProps;
const draftChange = jest.fn<void, [CaptureDraft]>();
const dispatch = jest.fn<Promise<void>, [CaptureDraft]>();
const button = (id: string) => view.root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function')[0];
const latest = () => draftChange.mock.calls.at(-1)![0];
const title = () => view.root.findAll(node => node.props.testID === 'detected-intent')[0].props.children;
const render = () => (
  <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
    <MultimodalDialogueSheet {...props} />
  </SafeAreaProvider>
);
const press = async (id: string) => { await act(async () => { await button(id).props.onPress(); }); };
async function mount(changes: Partial<MultimodalDialogueSheetProps> = {}) {
  props = {
    visible: true, onClose: jest.fn(), selectedTask: expense, activeProfileLabel: expense.name,
    activeProfileColor: '#000000', destinationLabel: 'Trên máy', routingMode: 'edge_local', inferredIntent: 'expense',
    isTransmitting: false, transmissionFeedback: { type: 'idle', message: '' },
    onDraftChange: draftChange, onConfirmDispatch: dispatch, onPickTask: jest.fn(), ...changes,
  };
  await act(async () => { view = TestRenderer.create(render()); });
}
async function update(changes: Partial<MultimodalDialogueSheetProps>) {
  props = { ...props, ...changes };
  await act(async () => view.update(render()));
}
async function attach(base64 = 'photo-a') {
  jest.spyOn(nativeMedia, 'pickNativeImage').mockResolvedValue({ base64, mimeType: 'image/png', uri: `data:image/png;base64,${base64}` });
  await press('attach-image');
  await press('pick-photos');
  const image = view.root.findAllByType(Image).find(node => typeof node.props.onLoad === 'function')!;
  await act(async () => image.props.onLoad());
}
async function editAmount(value: string) {
  await press('draft-field-amount');
  // The field starts blank while OCR is pending.
  for (const digit of value) await press(`key-${digit}`);
  await press('field-save');
}
function pendingText() {
  let resolve!: (text: string) => void;
  const promise = new Promise<string>(done => { resolve = done; });
  jest.spyOn(tools, 'recognizeText').mockReturnValue(promise);
  return async (text = invoice) => { await act(async () => { resolve(text); await promise; }); };
}

beforeEach(async () => {
  await i18n.changeLanguage('vi');
  useAppStore.setState({ quickTasks: [expense, evidence] });
  draftChange.mockClear();
  dispatch.mockReset().mockResolvedValue(undefined);
  jest.spyOn(tools, 'hasCaptureTools').mockReturnValue(true);
  jest.spyOn(tools, 'editImage').mockImplementation(async base64 => ({ base64, width: 100, height: 100 }));
  jest.spyOn(tools, 'recognizeText').mockResolvedValue(invoice);
  jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

describe('installed task titles', () => {
  test.each([debt.name, 'Sổ cho vay của tôi'])('an installed debt task uses its name (%s) in the header and draft type', async name => {
    const task = { ...debt, name };
    useAppStore.setState({ quickTasks: [task] });
    // Capture ids differ from installed task ids; matching remains by name.
    await mount({ selectedTask: { ...task, id: 'capture-qa' }, inferredIntent: 'auto', activeProfileLabel: 'Tự động' });
    expect(title()).toBe(name);
    const composer = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
    await act(async () => composer.props.onChangeText('QA ghi nợ'));
    expect(button('draft-field-type').findByType(Text).props.children).toBe(name);
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('switching from invoice to debt on photo confirmation updates both labels and preserves photo and amount', async () => {
    useAppStore.setState({ quickTasks: [expense, debt] });
    const onSelectIntent = jest.fn();
    await mount({ onSelectIntent });
    await attach();
    expect(title()).toBe(expense.name);
    await press('confirm-change-task');
    await press(`confirm-task-${debt.id}`);
    expect(props.onPickTask).toHaveBeenLastCalledWith(debt);
    await update({ selectedTask: { ...debt, id: expense.id }, inferredIntent: 'auto', activeProfileLabel: 'Tự động' });
    expect(title()).toBe(debt.name);
    expect(latest().imageBase64).toBe('photo-a');
    expect(latest().fields?.amount).toBe('45000');
    await press('confirm-details');
    expect(button('draft-field-type').findByType(Text).props.children).toBe(debt.name);
    expect(button('draft-field-amount').props.accessibilityLabel).toContain('45.000 đ');
    expect(onSelectIntent).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
  });

  test('Auto without an installed task keeps the new-capture heading', async () => {
    await mount({ selectedTask: null, inferredIntent: 'auto', activeProfileLabel: 'Tự động' });
    expect(title()).toBe('Ghi chép mới');
  });

  test('a quick capture outside installed tasks keeps the profile label', async () => {
    await mount({ selectedTask: debt, inferredIntent: 'inventory', activeProfileLabel: 'Đồ vật' });
    expect(title()).toBe('Đồ vật');
  });

  test('an archive capture outside installed tasks keeps the task heading', async () => {
    await mount({
      selectedTask: { ...debt, name: 'Hồ sơ riêng', archive: { enabled: true, destination: 'local', policyId: 'documents-v1', includeConversation: true, includeImages: true } },
      inferredIntent: 'auto', activeProfileLabel: 'Tự động',
    });
    expect(title()).toBe('Hồ sơ riêng');
  });
});

test('photo amount reaches details and the template total without being marked edited', async () => {
  await mount();
  await attach();
  expect(JSON.stringify(view.toJSON())).toContain('45.000 đ');
  await press('confirm-details');
  expect(button('draft-field-amount').props.accessibilityLabel).toContain('45.000 đ');
  expect(latest().fields?.amount).toBe('45000');
  expect(latest().fields?.workflow?.find(field => field.key === 'total')).toMatchObject({ value: '45000' });
  expect(latest().fields?.workflow?.find(field => field.key === 'total')?.edited).not.toBe(true);
});

test('direct confirmation sends the amount and local receipt keeps it', async () => {
  await mount();
  await attach();
  expect(button('confirm-capture').props.disabled).toBe(false);
  await press('confirm-capture');
  expect(dispatch).toHaveBeenCalledTimes(1);
  const sent = dispatch.mock.calls[0][0];
  expect(captureFieldValues(sent.fields!)).toMatchObject({ amount: '45000', total: 45000 });
  await update({ transmissionFeedback: { type: 'success', processingState: 'local', message: 'Đã lưu' } });
  expect(captureDrafts.save).toHaveBeenCalledWith(expect.objectContaining({ status: 'sent', delivery: 'local', fields: expect.objectContaining({ amount: '45000' }) }));
});

test('templates with an amount key expose a numeric amount to the dispatch payload', async () => {
  await mount({ selectedTask: { ...expense, templateId: 'shared_savings' } });
  await attach();
  await press('confirm-capture');
  expect(captureFieldValues(dispatch.mock.calls[0][0].fields!)).toMatchObject({ amount: 45000 });
});

test.each(['90000', ''])('a user amount or explicit blank (%s) wins over a late reading and photo removal', async value => {
  const finish = pendingText();
  await mount();
  await attach();
  await editAmount(value);
  await finish();
  expect(latest().fields?.amount).toBe(value || undefined);
  expect(latest().fields?.workflow?.find(field => field.key === 'total')).toMatchObject({ value, edited: true });
  await press('remove-attachment');
  expect(latest().fields?.amount).toBe(value || undefined);
  expect(latest().fields?.workflow?.find(field => field.key === 'total')).toMatchObject({ value, edited: true });
});

test('removing a photo clears its automatic amount and total', async () => {
  await mount();
  await attach();
  await press('remove-attachment');
  expect(latest().fields?.amount).toBeUndefined();
  expect(latest().fields?.workflow?.find(field => field.key === 'total')?.value).toBe('');
});

test('saving the same amount explicitly transfers ownership to the user', async () => {
  await mount();
  await attach();
  await press('confirm-details');
  await press('draft-field-amount');
  await press('field-save');
  await press('remove-attachment');
  expect(latest().fields?.amount).toBe('45000');
  expect(latest().fields?.workflow?.find(field => field.key === 'total')).toMatchObject({ value: '45000', edited: true });
});

test('clearing a populated amount remains blank even after another photo reading', async () => {
  await mount();
  await attach();
  await press('confirm-details');
  await press('draft-field-amount');
  for (let count = 0; count < 5; count += 1) await press('key-⌫');
  await press('field-save');
  await attach('photo-b');
  expect(latest().fields?.amount).toBeUndefined();
  expect(latest().fields?.workflow?.find(field => field.key === 'total')).toMatchObject({ value: '', edited: true });
});

test('replacing a photo clears its old amount before the next reading', async () => {
  await mount();
  await attach();
  const finish = pendingText();
  await attach('photo-b');
  expect(latest().fields?.amount).toBeUndefined();
  await finish('HÓA ĐƠN QA\nTỔNG CỘNG: 72.000 đ');
  expect(latest().fields?.amount).toBe('72000');
});

test('reselecting the same photo reads it again instead of losing its amount', async () => {
  await mount();
  await attach();
  await attach();
  expect(latest().fields?.amount).toBe('45000');
});

test('changing the confirmation task preserves amount, photo and compatible form values', async () => {
  await mount();
  await attach();
  await press('confirm-change-task');
  await press(`confirm-task-${evidence.id}`);
  // Home keeps the capture id when switching its workflow.
  await update({ selectedTask: { ...evidence, id: expense.id } });
  expect(latest().imageBase64).toBe('photo-a');
  expect(latest().fields?.amount).toBe('45000');
  expect(latest().fields?.workflow?.find(field => field.key === 'total')).toMatchObject({ value: '45000' });
  await press('confirm-details');
  expect(button('draft-field-amount').props.accessibilityLabel).toContain('45.000 đ');
});

test('automatic task detection preserves the same photo and its amount', async () => {
  await mount({ selectedTask: { ...evidence, id: expense.id } });
  await attach();
  expect(props.onPickTask).toHaveBeenCalledWith(expense);
  await update({ selectedTask: expense });
  expect(latest().imageBase64).toBe('photo-a');
  expect(latest().fields?.amount).toBe('45000');
  await press('confirm-details');
  expect(button('draft-field-amount').props.accessibilityLabel).toContain('45.000 đ');
});

test('the completed workflow can replace the automatic amount', async () => {
  await mount();
  await attach();
  await press('confirm-capture');
  await update({ transmissionFeedback: { type: 'success', processingState: 'completed', message: 'Đã ghi', fields: parseWorkflowFields({ fields: { total: 47000 } }) } });
  expect(latest().fields?.amount).toBe('47000');
  const amount = view.root.findAll(node => node.props.testID === 'draft-field-amount' && node.props.accessibilityLabel)[0];
  expect(amount.props.accessibilityLabel).toContain('47.000 đ');
  expect(amount.props.disabled).toBe(true);
});

test.each(['removed', 'replaced', 'sent', 'hidden'] as const)('a late reading is ignored after the photo is %s', async reason => {
  const finish = pendingText();
  await mount();
  await attach();
  if (reason === 'removed') await press('remove-attachment');
  if (reason === 'replaced') {
    jest.spyOn(tools, 'recognizeText').mockResolvedValue('HÓA ĐƠN QA\nTỔNG CỘNG: 72.000 đ');
    await attach('photo-b');
  }
  if (reason === 'sent') await press('confirm-capture');
  if (reason === 'hidden') await update({ visible: false });
  await finish();
  expect(latest().fields?.amount).toBe(reason === 'replaced' ? '72000' : undefined);
  if (reason === 'sent') expect(dispatch.mock.calls[0][0].fields?.amount).toBeUndefined();
});
