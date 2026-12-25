import React from 'react';
import { Modal, StyleSheet, TextInput } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { BorderRadius } from '@/constants';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import type { MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { jpegRotation } from '@/services/evesense/media';
import { SLASH_COMMANDS } from '@/services/evesense/captureText';
import * as captureTools from '@/services/device/captureTools';
import { parseWorkflowFields, captureFieldValues } from '@/services/evesense/workflowFields';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { DiscardDialog } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/DiscardDialog';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';

const mockFiles: Record<string, string> = {};
const mockBase64 = (value: string) => (globalThis as unknown as { btoa(data: string): string }).btoa(value);
jest.mock('react-native-file-access', () => ({
  Dirs: { CacheDir: '/cache' },
  FileSystem: {
    stat: jest.fn(async (path: string) => {
      if (!(path in mockFiles)) throw new Error('missing');
      return { size: mockFiles[path].length };
    }),
    readFile: jest.fn(async (path: string, encoding: string) =>
      encoding === 'base64' ? mockBase64(mockFiles[path]) : mockFiles[path],
    ),
    exists: jest.fn(async () => false),
    unlink: jest.fn(),
  },
}));

const base: MultimodalDialogueSheetProps = {
  visible: true,
  onClose: jest.fn(),
  selectedTask: null,
  activeProfileLabel: 'Tự động',
  activeProfileColor: '#000000',
  destinationLabel: 'Trên máy',
  triggerSource: 'quick_chip',
  routingMode: 'edge_local',
  inferredIntent: 'auto',
  onDraftChange: jest.fn(),
  onConfirmDispatch: jest.fn(async () => undefined),
  isTransmitting: false,
  transmissionFeedback: { type: 'idle', message: '' },
};

const focus = jest.fn();
let view: TestRenderer.ReactTestRenderer;
const sheet = (props: Partial<MultimodalDialogueSheetProps>) => (
  <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, bottom: 0, left: 0, right: 0 } }}>
    <MultimodalDialogueSheet {...base} {...props} />
  </SafeAreaProvider>
);
const find = (testID: string, handler = 'onPress') =>
  view.root.findAll(node => node.props.testID === testID && typeof node.props[handler] === 'function')[0];
const composer = () => find('capture-note', 'onChangeText');
const text = () => JSON.stringify(view.toJSON());

async function mount(props: Partial<MultimodalDialogueSheetProps> = {}) {
  await act(async () => {
    view = TestRenderer.create(sheet(props), {
      createNodeMock: () => ({ blur: jest.fn(), scrollTo: jest.fn(), scrollToEnd: jest.fn() }),
    });
  });
}

beforeAll(() => i18n.changeLanguage('vi'));
beforeEach(() => focus.mockClear());
afterEach(async () => {
  await act(async () => view.unmount());
  jest.restoreAllMocks();
});

test('attachment layers return to the main menu on Android Back before closing', async () => {
  const onClose = jest.fn();
  await mount({ onClose, onSelectIntent: jest.fn(), onHandsFree: jest.fn() });
  await act(async () => find('attach-image').props.onPress());
  expect(find('pick-camera')).toBeDefined();
  expect(find('pick-photos')).toBeDefined();
  expect(find('pick-document')).toBeDefined();
  expect(find('attach-record')).toBeUndefined();
  expect(find('advanced-attachment')).toBeUndefined();
  for (const id of ['attach-voice', 'attach-templates', 'attach-other']) {
    await act(async () => find(id).props.onPress());
    expect(find('attach-back')).toBeDefined();
    expect(find('pick-camera')).toBeUndefined();
    await act(async () => view.root.findByType(Modal).props.onRequestClose());
    expect(find('pick-camera')).toBeDefined();
    expect(onClose).not.toHaveBeenCalled();
  }
  await act(async () => view.root.findByType(Modal).props.onRequestClose());
  expect(find('pick-camera')).toBeUndefined();
  expect(onClose).not.toHaveBeenCalled();
  await act(async () => view.root.findByType(Modal).props.onRequestClose());
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('voice actions and optional capture tools remain reachable in their layers', async () => {
  jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(true);
  const onHandsFree = jest.fn();
  await mount({ onHandsFree });
  await act(async () => find('attach-image').props.onPress());
  expect(find('attach-scan')).toBeDefined();
  expect(find('attach-location')).toBeDefined();
  await act(async () => find('attach-voice').props.onPress());
  for (const id of ['attach-record', 'dictate-speech', 'attach-hands-free']) {
    expect(find(id).props.disabled).toBe(false);
  }
  await act(async () => find('attach-hands-free').props.onPress());
  expect(onHandsFree).toHaveBeenCalledTimes(1);
  expect(find('attach-back')).toBeUndefined();
});

test('unavailable capture tools stay hidden and disabled actions survive the new navigation', async () => {
  jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(false);
  await mount();
  await act(async () => find('attach-image').props.onPress());
  expect(find('attach-scan')).toBeUndefined();
  expect(find('attach-location')).toBeUndefined();
  await act(async () => find('attach-voice').props.onPress());
  expect(find('attach-hands-free')).toBeUndefined();
  await act(async () => view.update(sheet({ isTransmitting: true })));
  expect(find('attach-record').props.disabled).toBe(true);
  expect(find('dictate-speech').props.disabled).toBe(true);
  await act(async () => find('attach-back').props.onPress());
  for (const id of ['pick-camera', 'pick-photos', 'pick-document', 'attach-voice']) {
    expect(find(id).props.disabled).toBe(true);
  }
  await act(async () => find('attach-other').props.onPress());
  expect(find('advanced-attachment').props.disabled).toBe(true);
});

test('the template layer lists every slash command and applies the selected template', async () => {
  const onSelectTemplate = jest.fn();
  await mount({ onSelectTemplate });
  await act(async () => find('attach-image').props.onPress());
  await act(async () => find('attach-templates').props.onPress());
  for (const item of SLASH_COMMANDS) {
    expect(find(`attach-template-${item.templateId}`)).toBeDefined();
  }
  await act(async () => find('attach-template-inventory').props.onPress());
  expect(onSelectTemplate).toHaveBeenCalledWith('inventory');
  expect(find('attach-back')).toBeUndefined();
});

test('More retains intent chips for empty captures and draft options once content is entered', async () => {
  jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(true);
  const onSelectIntent = jest.fn();
  const onToggleArchive = jest.fn();
  await mount({ onSelectIntent, onToggleArchive });
  await act(async () => find('attach-image').props.onPress());
  expect(text()).toContain(i18n.t('evesense.chat.attach.other'));
  await act(async () => find('attach-other').props.onPress());
  for (const intent of ['auto', 'expense', 'inventory', 'calendar', 'incident']) {
    expect(find(`chat-intent-${intent}`)).toBeDefined();
  }
  expect(find('advanced-attachment')).toBeDefined();
  await act(async () => find('chat-intent-inventory').props.onPress());
  expect(onSelectIntent).toHaveBeenCalledWith('inventory');
  await act(async () => composer().props.onChangeText('Chia tiền bữa trưa 120000'));
  await act(async () => find('attach-image').props.onPress());
  expect(text()).toContain(i18n.t('evesense.chat.attach.captureOptions'));
  await act(async () => find('attach-other').props.onPress());
  for (const id of ['pill-remind', 'pill-split', 'pill-archive', 'pill-field', 'advanced-attachment']) {
    expect(find(id)).toBeDefined();
  }
  expect(find('chat-intent-auto')).toBeUndefined();
  await act(async () => find('pill-field').props.onPress());
  expect(find('custom-save')).toBeDefined();
  await act(async () => view.root.findByType(Modal).props.onRequestClose());
  expect(composer().props.value).toBe('Chia tiền bữa trưa 120000');
  await act(async () => find('attach-image').props.onPress());
  expect(find('pick-camera')).toBeDefined();
  expect(find('pill-field')).toBeUndefined();
  await act(async () => find('attach-panel-backdrop').props.onPress());
  expect(find('pick-camera')).toBeUndefined();
  expect(composer().props.value).toBe('Chia tiền bữa trưa 120000');
});

test('capture options show Gateway workflows and personal connections without the Gateway management row', async () => {
  const root = {
    id: 'gateway-root', name: 'Gateway EveSense', provider: 'gateway' as const,
    webhookUrl: 'https://gw.example.com/v1/tasks/dispatch', createdAt: '', updatedAt: '',
  };
  const onSelectDestination = jest.fn();
  await mount({
    onSelectDestination,
    connections: [
      root,
      { ...root, id: 'workflow', name: 'So thu chi', deviceId: 'phone' },
      { ...root, id: 'personal', name: 'Thu chi ca nhan', provider: 'make', webhookUrl: 'https://hook.eu1.make.com/personal' },
    ],
  });
  await act(async () => find('chat-routing-details').props.onPress());
  expect(find('destination-gateway-root')).toBeUndefined();
  expect(find('destination-personal')).toBeDefined();
  expect(find('destination-device')).toBeDefined();
  await act(async () => find('destination-workflow').props.onPress());
  expect(onSelectDestination).toHaveBeenCalledWith('workflow');
});

test('opening the chat leaves the keyboard down until the field or a writing tile is used', async () => {
  await mount();
  const field = view.root.findAllByType(TextInput).find(node => node.props.testID === 'capture-note')!;
  field.instance.focus = focus;
  await act(async () => view.root.findByType(Modal).props.onShow());
  expect(focus).not.toHaveBeenCalled();
  await act(async () => find('chat-ideas').props.onPress());
  await act(async () => find('tile-stash').props.onPress());
  expect(focus).toHaveBeenCalled();
});

test('shared text and files join the draft, keep what was typed and are never sent', async () => {
  const onSharedConsumed = jest.fn();
  const onConfirmDispatch = jest.fn(async () => undefined);
  await mount({ onSharedConsumed, onConfirmDispatch });
  await act(async () => composer().props.onChangeText('Đã gõ sẵn'));
  mockFiles['/cache/note.txt'] = 'xin chao';
  const shared = {
    text: 'Chữ được chia sẻ',
    files: [
      { uri: 'file:///cache/note.txt', mimeType: 'text/plain', name: 'note.txt' },
      { uri: 'file:///cache/movie.mp4', mimeType: 'video/mp4', name: 'movie.mp4' },
    ],
  };
  await act(async () => view.update(sheet({ shared, onSharedConsumed, onConfirmDispatch })));
  expect(composer().props.value).toBe('Đã gõ sẵn\nChữ được chia sẻ');
  expect(text()).toContain('note.txt');
  expect(text()).toContain(i18n.t('evesense.chat.shared.reasons.unsupported'));
  expect(onSharedConsumed).toHaveBeenCalledTimes(1);
  expect(onConfirmDispatch).not.toHaveBeenCalled();
  // The same object is not added twice.
  await act(async () => view.update(sheet({ shared, onSharedConsumed, onConfirmDispatch })));
  expect(composer().props.value).toBe('Đã gõ sẵn\nChữ được chia sẻ');
});

test('opening with shared text shows it in the composer without sending', async () => {
  const onSharedConsumed = jest.fn();
  const onConfirmDispatch = jest.fn(async () => undefined);
  await mount({ shared: { text: 'https://example.com', files: [] }, onSharedConsumed, onConfirmDispatch });
  expect(composer().props.value).toBe('https://example.com');
  expect(onSharedConsumed).toHaveBeenCalledTimes(1);
  expect(onConfirmDispatch).not.toHaveBeenCalled();
});

test('a slash command lists templates instead of becoming a draft', async () => {
  const onSelectTemplate = jest.fn();
  await mount({ onSelectTemplate });
  await act(async () => composer().props.onChangeText('/c'));
  expect(find('slash-expense_evidence')).toBeDefined();
  expect(view.root.findAll(node => node.props.testID === 'draft-card')).toHaveLength(0);
  await act(async () => find('slash-inventory').props.onPress());
  expect(onSelectTemplate).toHaveBeenCalledWith('inventory');
  expect(composer().props.value).toBe('');
});

test('reads the rotation a shared photo asks for before the tag is dropped', () => {
  const exif = (orientation: number) =>
    mockBase64(String.fromCharCode(
      0xff, 0xd8, 0xff, 0xe1, 0x00, 0x22, 0x45, 0x78, 0x69, 0x66, 0x00, 0x00,
      0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, 0x00, 0x01,
      0x01, 0x12, 0x00, 0x03, 0x00, 0x00, 0x00, 0x01, 0x00, orientation, 0x00, 0x00,
      0x00, 0x00, 0x00, 0x00,
    ));
  expect(jpegRotation(exif(6))).toBe(90);
  expect(jpegRotation(exif(8))).toBe(270);
  expect(jpegRotation(exif(1))).toBe(0);
  expect(jpegRotation('/9j/4AAQ')).toBe(0);
});

test('compact draft card shows type chip, filled rows only, compact add chips, destination line and send controls', async () => {
  const onSelectIntent = jest.fn();
  await mount({
    inferredIntent: 'expense',
    activeProfileLabel: 'Chi tiêu',
    routingMode: 'hybrid_auto',
    boundConnection: { id: 'conn-1', name: 'Make.com Webhook', provider: 'make', webhookUrl: 'https://example.invalid/hook', createdAt: '2026-01-01T00:00:00Z', updatedAt: '2026-01-01T00:00:00Z' },
    destinationLabel: 'Make.com Webhook',
    onSelectIntent,
  });
  await act(async () => composer().props.onChangeText('Mua cà phê 65000'));
  expect(view.root.findAll(node => typeof node.type === 'string' && node.props.testID === 'draft-card')).toHaveLength(1);
  expect(text()).toContain('Bản nháp');
  expect(text()).not.toContain('BẢN NHÁP · CHƯA GỬI');
  expect(text()).not.toContain('chạm để sửa');

  // Header type chip opens the type picker.
  const typeChip = find('draft-field-type');
  expect(typeChip.props.accessibilityLabel).toContain('Chi tiêu');
  await act(async () => typeChip.props.onPress());
  expect(find('field-type-expense')).toBeDefined();
  await act(async () => find('field-type-inventory').props.onPress());
  expect(onSelectIntent).toHaveBeenCalledWith('inventory');

  // Amount is filled (>= 44 row); vendor and category have no value so they render as compact add chips that still open FieldPanel.
  const amountRow = find('draft-field-amount');
  expect(amountRow.props.accessibilityLabel).toContain('65.000');
  expect(StyleSheet.flatten(amountRow.props.style)).toMatchObject({ minHeight: 44 });
  expect(find('draft-field-vendor').props.accessibilityLabel).toBe('Thêm: Nơi bán');
  expect(find('draft-field-category').props.accessibilityLabel).toBe('Thêm: Danh mục');
  await act(async () => find('draft-field-vendor').props.onPress());
  await act(async () => find('field-vendor', 'onChangeText').props.onChangeText('Highlands Coffee'));
  await act(async () => find('field-save').props.onPress());
  expect(find('draft-field-vendor').props.accessibilityLabel).toBe('Nơi bán: Highlands Coffee');

  // Destination line shows cloud destination or local-only message, and opens Options.
  expect(text()).toContain('Gửi đến Make.com Webhook');
  expect(find('draft-destination').props.accessibilityLabel).toContain('Make.com Webhook');
  await act(async () => view.update(sheet({
    inferredIntent: 'expense',
    activeProfileLabel: 'Chi tiêu',
    routingMode: 'edge_local',
    destinationLabel: 'Trên máy',
    onSelectIntent,
  })));
  expect(text()).toContain('Chỉ lưu trên máy, không gửi đi');
  await act(async () => find('draft-destination').props.onPress());
  expect(view.root.findAll(node => typeof node.type === 'string' && node.props.testID === 'options-panel')).toHaveLength(1);
  await act(async () => view.root.findByType(Modal).props.onRequestClose());

  // Send can grow with the label. The circular menu keeps its 48dp touch target.
  const sendButton = find('confirm-capture');
  const sendMenu = find('send-menu');
  expect(sendButton.props.disabled).toBe(false);
  expect(StyleSheet.flatten(sendButton.props.style)).toMatchObject({ height: 'auto', minHeight: 48, borderRadius: BorderRadius.pill });
  expect(StyleSheet.flatten(sendMenu.props.style)).toMatchObject({ width: 48, height: 48 });
  expect(sendMenu.props.accessibilityLabel).toBe('Cách gửi khác');
  await act(async () => sendMenu.props.onPress());
  expect(view.root.findAll(node => typeof node.type === 'string' && node.props.testID === 'send-panel')).toHaveLength(1);
});

test('more than six workflow fields are shown, required values can be corrected, and user edits survive another reply', async () => {
  const onDraftChange = jest.fn();
  const onConfirmDispatch = jest.fn(async () => undefined);
  const responseFields = parseWorkflowFields({
    fields: { customer: 'An', order_code: 'A1', address: 'Hà Nội', phone: '012345', email: 'a@example.invalid', contact: 'Bình', note: 'Giao sáng', quantity: null },
    fieldSchema: [{ key: 'quantity', label: 'Số lượng', type: 'number', required: true }],
  });
  const feedback: MultimodalDialogueSheetProps['transmissionFeedback'] = {
    type: 'error', message: 'Cần bổ sung', reply: 'Số lượng bao nhiêu?', processingState: 'review_required', fields: responseFields,
  };
  const props = { onDraftChange, onConfirmDispatch, transmissionFeedback: feedback };
  await mount(props);
  expect(find('confirm-capture').props.disabled).toBe(true);
  for (const field of responseFields) expect(find(`draft-field-workflow-${field.key}`)).toBeDefined();
  await act(async () => find('draft-field-workflow-quantity').props.onPress());
  expect(find('workflow-field-save').props.disabled).toBe(true);
  await act(async () => find('workflow-field-value', 'onChangeText').props.onChangeText('12.5'));
  await act(async () => find('workflow-field-save').props.onPress());
  expect(find('confirm-capture').props.disabled).toBe(false);
  const updated = { ...feedback, fields: parseWorkflowFields({ fields: { quantity: 99, customer: 'An', new_column: 'Mới' } }) };
  await act(async () => view.update(sheet({ ...props, transmissionFeedback: updated })));
  expect(find('draft-field-workflow-new_column')).toBeDefined();
  const draft = onDraftChange.mock.calls.at(-1)[0];
  expect(captureFieldValues(draft.fields)).toMatchObject({ quantity: 12.5, new_column: 'Mới' });
  await act(async () => find('confirm-capture').props.onPress());
  expect(onConfirmDispatch).toHaveBeenCalledTimes(1);
});

test('adding a custom field starts blank and an existing custom value opens with its own value', async () => {
  await mount();
  await act(async () => composer().props.onChangeText('Cafe 65000'));
  await act(async () => find('attach-image').props.onPress());
  await act(async () => find('attach-other').props.onPress());
  await act(async () => find('pill-field').props.onPress());
  expect(find('custom-value', 'onChangeText').props.value).toBe('');
  await act(async () => find('custom-label', 'onChangeText').props.onChangeText('Dự án'));
  await act(async () => find('custom-value', 'onChangeText').props.onChangeText('Apollo'));
  await act(async () => find('custom-save').props.onPress());
  await act(async () => find('draft-field-custom-0').props.onPress());
  expect(find('custom-value', 'onChangeText').props.value).toBe('Apollo');
  expect(find('custom-label', 'onChangeText').props.value).toBe('Dự án');
});

test('workflow values persist through saving and resuming a draft, and a fresh capture clears them', async () => {
  const onDraftChange = jest.fn();
  const entry = {
    id: 'dynamic-draft', status: 'draft' as const, intent: 'auto' as const, note: 'Phiếu giao hàng', pinned: false, updatedAt: new Date().toISOString(),
    fields: { workflow: parseWorkflowFields({ fields: { customer: 'An', quantity: 3, paid: false } }) },
  };
  jest.spyOn(captureDrafts, 'list').mockResolvedValue([entry]);
  const save = jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
  await mount({ onDraftChange });
  await act(async () => find('resume-draft').props.onPress());
  expect(find('draft-field-workflow-customer')).toBeDefined();
  await act(async () => find('cancel-capture').props.onPress());
  await act(async () => find('save-capture-draft').props.onPress());
  expect(captureFieldValues(save.mock.calls.at(-1)![0].fields)).toMatchObject({ customer: 'An', quantity: 3, paid: false });
  await act(async () => view.update(sheet({ visible: false, onDraftChange })));
  await act(async () => view.update(sheet({ visible: true, onDraftChange })));
  expect(find('draft-field-workflow-customer')).toBeUndefined();
});

test('a completed reply keeps its field values in the saved receipt without enabling edits or replaying', async () => {
  const save = jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
  const onConfirmDispatch = jest.fn(async () => undefined);
  await mount({ onConfirmDispatch });
  await act(async () => composer().props.onChangeText('Giao hàng'));
  await act(async () => view.update(sheet({ onConfirmDispatch, transmissionFeedback: {
    type: 'success', processingState: 'completed', message: 'Đã ghi', fields: parseWorkflowFields({ fields: { order_code: 'A1' } }),
  } })));
  expect(captureFieldValues(save.mock.calls.at(-1)![0].fields)).toMatchObject({ order_code: 'A1' });
  const row = view.root.findAll(node => node.props.testID === 'draft-field-workflow-order_code' && typeof node.props.disabled === 'boolean')[0];
  expect(row).toBeDefined();
  expect(row.props.disabled).toBe(true);
  expect(onConfirmDispatch).not.toHaveBeenCalled();
});

test('users can add and edit a seventh custom field without replacing earlier fields', async () => {
  const onDraftChange = jest.fn();
  await mount({ onDraftChange });
  await act(async () => composer().props.onChangeText('Bản nháp nhiều trường'));
  for (let index = 0; index < 7; index += 1) {
    await act(async () => find('attach-image').props.onPress());
    await act(async () => find('attach-other').props.onPress());
    expect(find('pill-field').props.disabled).toBe(false);
    await act(async () => find('pill-field').props.onPress());
    await act(async () => find('custom-label', 'onChangeText').props.onChangeText(`Trường ${index + 1}`));
    await act(async () => find('custom-value', 'onChangeText').props.onChangeText(`Giá trị ${index + 1}`));
    await act(async () => find('custom-save').props.onPress());
  }
  const draft = onDraftChange.mock.calls.at(-1)[0];
  expect(draft.fields.custom).toHaveLength(7);
  expect(draft.fields.custom[0]).toEqual({ label: 'Trường 1', value: 'Giá trị 1' });
  await act(async () => find('draft-field-custom-6').props.onPress());
  expect(find('custom-value', 'onChangeText').props.value).toBe('Giá trị 7');
});

test('a suggested answer can ask AI to fill a missing field while ordinary form submission stays blocked', async () => {
  const onConfirmDispatch = jest.fn(async (_draft: Parameters<MultimodalDialogueSheetProps['onConfirmDispatch']>[0]) => undefined);
  await mount({ onConfirmDispatch });
  await act(async () => composer().props.onChangeText('Chia hóa đơn'));
  await act(async () => view.update(sheet({ onConfirmDispatch, transmissionFeedback: {
    type: 'error', message: 'Cần bổ sung', reply: 'Mấy người?', processingState: 'review_required', suggestions: ['2', '3'],
    fields: parseWorkflowFields({ fieldSchema: [{ key: 'people_count', type: 'number', required: true }] }),
  } })));
  expect(find('confirm-capture').props.disabled).toBe(true);
  await act(async () => find('suggestion-0').props.onPress());
  expect(onConfirmDispatch).toHaveBeenCalledTimes(1);
  expect(onConfirmDispatch.mock.calls[0][0].note).toBe('Chia hóa đơn\n2');
  expect(onConfirmDispatch.mock.calls[0][0].fields?.workflow?.[0]).toMatchObject({ key: 'people_count', required: false, value: '' });
  expect(find('confirm-capture').props.disabled).toBe(true);
});

test('a typed answer to the workflow question is sent with the arrow, like a chat', async () => {
  const onConfirmDispatch = jest.fn(async (_draft: Parameters<MultimodalDialogueSheetProps['onConfirmDispatch']>[0]) => undefined);
  await mount({ onConfirmDispatch });
  await act(async () => composer().props.onChangeText('an lau 600k'));
  await act(async () => find('chat-add-note').props.onPress());
  await act(async () => view.update(sheet({ onConfirmDispatch, transmissionFeedback: {
    type: 'error', message: 'Cần bổ sung', reply: 'Ai trả, chia mấy người?', processingState: 'review_required', suggestions: [],
    fields: parseWorkflowFields({ fieldSchema: [{ key: 'payer', type: 'text', required: true }, { key: 'people_count', type: 'number', required: true }] }),
  } })));
  expect(find('confirm-capture').props.disabled).toBe(true);
  await act(async () => composer().props.onChangeText('Toi tra, chia 4'));
  await act(async () => find('chat-add-note').props.onPress());
  expect(onConfirmDispatch).toHaveBeenCalledTimes(1);
  const sent = onConfirmDispatch.mock.calls[0][0];
  expect(sent.note).toBe('an lau 600k\nToi tra, chia 4');
  expect(sent.fields?.workflow?.map(field => field.required)).toEqual([false, false]);
  expect(composer().props.value).toBe('');
});

test('discard dialog shows centered save prompt, handles backdrop, save errors and unsavable drafts', async () => {
  const onClose = jest.fn();
  const save = jest.spyOn(captureDrafts, 'save').mockRejectedValueOnce(new Error('disk full'));
  await mount({ onClose });
  await act(async () => composer().props.onChangeText('Nội dung nháp'));
  await act(async () => find('cancel-capture').props.onPress());

  expect(text()).toContain('Lưu bản nháp?');
  expect(text()).toContain('Bạn chưa gửi nội dung này. Lưu lại để viết tiếp sau.');
  const titleNode = view.root.findAll(node => node.props.accessibilityRole === 'alert' && node.props.accessibilityLiveRegion === 'polite')[0];
  expect(titleNode).toBeDefined();
  expect(find('save-capture-draft').props.variant).toBe('primary');
  expect(find('keep-capture-draft').type).toBe(TextLinkButton);
  expect(StyleSheet.flatten(find('save-capture-draft').props.style)).toMatchObject({ height: 48 });
  const keepTarget = find('keep-capture-draft').findAll(node => node.props.accessibilityRole === 'button' && node.props.style)[0];
  expect(StyleSheet.flatten(keepTarget.props.style)).toMatchObject({ minHeight: 44, borderWidth: 0, backgroundColor: 'transparent' });
  expect(StyleSheet.flatten(find('discard-capture-draft').props.style)).toMatchObject({ height: 48 });

  // Backdrop dismisses dialog without discarding.
  await act(async () => find('discard-draft-backdrop').props.onPress());
  expect(view.root.findAll(node => node.props.testID === 'discard-draft-notice')).toHaveLength(0);
  expect(onClose).not.toHaveBeenCalled();

  // Save failure keeps dialog open and shows storage error.
  await act(async () => find('cancel-capture').props.onPress());
  await act(async () => find('save-capture-draft').props.onPress());
  expect(save).toHaveBeenCalledTimes(1);
  expect(onClose).not.toHaveBeenCalled();
  expect(view.root.findAll(node => typeof node.type === 'string' && node.props.testID === 'discard-draft-notice')).toHaveLength(1);
  expect(text()).toContain(i18n.t('evesense.storageError'));

  // Transmitting disables all dialog actions and backdrop.
  await act(async () => view.update(sheet({ onClose, isTransmitting: true })));
  expect(find('save-capture-draft').props.disabled).toBe(true);
  expect(find('keep-capture-draft').props.disabled).toBe(true);
  expect(find('discard-capture-draft').props.disabled).toBe(true);
  expect(find('discard-draft-backdrop').props.disabled).toBe(true);

  // Unsavable draft (no text, photo or fields) hides Save draft and promotes Keep editing to primary.
  await act(async () => view.update(sheet({ onClose, isTransmitting: false })));
  await act(async () => find('keep-capture-draft').props.onPress());
  await act(async () => composer().props.onChangeText(''));
  await act(async () => find('attach-image').props.onPress());
  await act(async () => find('attach-other').props.onPress());
  await act(async () => find('advanced-attachment').props.onPress());
  await act(async () => find('attachment-data-uri', 'onChangeText').props.onChangeText('data:image/png;base64,abc'));
  await act(async () => find('cancel-capture').props.onPress());

  expect(find('save-capture-draft')).toBeUndefined();
  expect(find('keep-capture-draft').props.variant).toBe('primary');
  expect(text()).toContain('Bỏ bản nháp?');
  expect(text()).toContain('Nội dung này không lưu nháp được. Đóng sẽ bỏ toàn bộ.');
  expect(text()).not.toContain('Lưu lại để viết tiếp sau');
});

test('discard dialog recording mode shows keep-recording as primary and stop-and-discard action', async () => {
  const onKeep = jest.fn();
  const onSave = jest.fn();
  const onDiscard = jest.fn();
  let dialogView: TestRenderer.ReactTestRenderer;
  await act(async () => {
    dialogView = TestRenderer.create(
      <DiscardDialog
        recording
        canSave={false}
        disabled={false}
        onKeep={onKeep}
        onSave={onSave}
        onDiscard={onDiscard}
      />,
    );
  });
  const dump = JSON.stringify(dialogView!.toJSON());
  expect(dump).toContain('Đang ghi âm');
  expect(dump).toContain('Đóng bây giờ sẽ mất đoạn đang ghi.');
  expect(dump).toContain('Tiếp tục ghi');
  expect(dump).toContain('Dừng và bỏ');
  expect(dialogView!.root.findAll(node => node.props.testID === 'save-capture-draft')).toHaveLength(0);
  const keepBtn = dialogView!.root.findAll(node => node.props.testID === 'keep-capture-draft' && typeof node.props.onPress === 'function')[0];
  expect(keepBtn.props.variant).toBe('primary');
  await act(async () => keepBtn.props.onPress());
  expect(onKeep).toHaveBeenCalledTimes(1);
  const discardBtn = dialogView!.root.findAll(node => node.props.testID === 'discard-capture-draft' && typeof node.props.onPress === 'function')[0];
  await act(async () => discardBtn.props.onPress());
  expect(onDiscard).toHaveBeenCalledTimes(1);
  await act(async () => dialogView!.unmount());
});

test('the Send button keeps the filled primary style so it stands out', async () => {
  await mount();
  await act(async () => composer().props.onChangeText('Đổ xăng 200k'));
  expect(find('confirm-capture').props.variant).toBe('primary');
});
