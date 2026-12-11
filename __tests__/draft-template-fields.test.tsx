import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { MultimodalDialogueSheet, type MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import definitions from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/templateFields.json';
import { templateForm } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/workflowForm';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { parseWorkflowFields } from '@/services/evesense/workflowFields';
import * as captureTools from '@/services/device/captureTools';
import type { EveSenseTemplateId, QuickTask } from '@/types/evesense';

const task = (templateId: EveSenseTemplateId): QuickTask => ({
  id: `qa-${templateId}`, templateId, templateVersion: 1, name: `QA ${templateId}`,
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false,
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
});
const amountFields = parseWorkflowFields({ fields: { amount: 45000 } });
let view: TestRenderer.ReactTestRenderer;
let props: MultimodalDialogueSheetProps;
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const button = (id: string) => nodes(id).find(node => typeof node.props.onPress === 'function')!;
const press = async (id: string) => { await act(async () => button(id).props.onPress()); };
const render = () => (
  <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
    <MultimodalDialogueSheet {...props} />
  </SafeAreaProvider>
);
async function mount(templateId: EveSenseTemplateId = 'debt_note', changes: Partial<MultimodalDialogueSheetProps> = {}) {
  props = {
    visible: true, selectedTask: task(templateId), activeProfileLabel: 'Tự động', activeProfileColor: '#000000',
    destinationLabel: 'Thiết bị', routingMode: 'edge_local', inferredIntent: 'auto', isTransmitting: false,
    onClose: jest.fn(), onDraftChange: jest.fn(), onConfirmDispatch: jest.fn(async () => undefined),
    transmissionFeedback: { type: 'idle', message: '', fields: amountFields }, ...changes,
  };
  await act(async () => { view = TestRenderer.create(render()); });
}
async function complete() {
  props = { ...props, transmissionFeedback: { ...props.transmissionFeedback, type: 'success', processingState: 'local', message: 'QA đã lưu' } };
  await act(async () => view.update(render()));
}

beforeEach(async () => {
  await i18n.changeLanguage('vi');
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network is disabled in this test'));
  jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(true);
  jest.spyOn(captureDrafts, 'list').mockResolvedValue([]);
  jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
});
afterEach(async () => {
  await act(async () => view?.unmount());
  expect(globalThis.fetch).not.toHaveBeenCalled();
  jest.restoreAllMocks();
});

test.each(['debt_note', 'utility_bill', 'shared_savings'] as const)('%s keeps its amount without adding vendor/category or a split-bill reminder', async templateId => {
  await mount(templateId);
  expect(button('draft-field-amount').props.accessibilityLabel).toContain('45.000 đ');
  expect(nodes('draft-field-vendor')).toHaveLength(0);
  expect(nodes('draft-field-category')).toHaveLength(0);
  await complete();
  expect(nodes('split-reminder')).toHaveLength(0);
});

test.each(['expense', 'ai_invoice', 'expense_evidence'] as const)('%s retains amount, vendor/category controls and its split reminder', async templateId => {
  await mount(templateId, { inferredIntent: 'expense', activeProfileLabel: 'Chi tiêu' });
  expect(button('draft-field-amount').props.accessibilityLabel).toContain('45.000 đ');
  expect(button('draft-field-vendor')).toBeDefined();
  expect(button('draft-field-category')).toBeDefined();
  await complete();
  expect(nodes('split-reminder').length).toBeGreaterThan(0);
});

test('a completed debt capture does not ask to split a bill even if its profile is expense', async () => {
  await mount('debt_note', { inferredIntent: 'expense' });
  await complete();
  expect(nodes('split-reminder')).toHaveLength(0);
});

test('split_bill exposes the merchant from its form and keeps the split reminder without inventing a category', async () => {
  await mount('split_bill');
  expect(button('draft-field-vendor')).toBeDefined();
  expect(nodes('draft-field-category')).toHaveLength(0);
  await complete();
  expect(nodes('split-reminder').length).toBeGreaterThan(0);
});

test('saved user vendor/category values remain visible and editable even when the template has neither field', async () => {
  jest.spyOn(captureDrafts, 'list').mockResolvedValue([{
    id: 'qa-saved-fields', status: 'draft', intent: 'auto', note: 'QA saved values', pinned: false,
    updatedAt: '2026-12-12T00:00:00Z',
    fields: { amount: '45000', vendor: 'QA vendor', category: 'QA category', workflow: templateForm('debt_note', 'vi') },
  }]);
  await mount('debt_note', { transmissionFeedback: { type: 'idle', message: '' } });
  await press('resume-draft');
  expect(button('draft-field-vendor').props.accessibilityLabel).toContain('QA vendor');
  expect(button('draft-field-category').props.accessibilityLabel).toContain('QA category');
  await press('draft-field-vendor');
  const input = nodes('field-vendor').find(node => typeof node.props.onChangeText === 'function')!;
  await act(async () => input.props.onChangeText('QA corrected'));
  await press('field-save');
  expect(button('draft-field-vendor').props.accessibilityLabel).toContain('QA corrected');
  expect(button('draft-field-category').props.accessibilityLabel).toContain('QA category');
});

test('a quick expense without a template form retains its existing standard controls', async () => {
  await mount('expense', { selectedTask: null, inferredIntent: 'expense' });
  expect(button('draft-field-amount')).toBeDefined();
  expect(button('draft-field-vendor')).toBeDefined();
  expect(button('draft-field-category')).toBeDefined();
});

test('a zero amount still appears for a non-expense form', async () => {
  await mount('debt_note', { transmissionFeedback: { type: 'idle', message: '', fields: parseWorkflowFields({ fields: { amount: 0 } }) } });
  expect(button('draft-field-amount').props.accessibilityLabel).toContain('0 đ');
  expect(nodes('draft-field-vendor')).toHaveLength(0);
});

test.each(['vi', 'en'] as const)('all bundled %s labels start with an uppercase letter', language => {
  for (const fields of Object.values(definitions)) {
    for (const field of fields) expect(field.label[language][0]).toBe(field.label[language][0].toLocaleUpperCase(language));
  }
  expect(templateForm('debt_note', language)[0].label).toBe(language === 'vi' ? 'Người nợ hoặc cho nợ' : 'Counterparty');
});
