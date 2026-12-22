/**
 * QA round: what happens to an unsent capture when the user closes, switches
 * template, saves it, or leaves for hands-free, and where late photo results
 * land. Regression tests for L1-L4 in docs/eveSense/QA_BEHAVIOUR_MATRIX.md.
 */
import React from 'react';
import { AppState, Modal } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import type { MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import * as captureTools from '@/services/device/captureTools';
import * as nativeMedia from '@/services/evesense/nativeMedia';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import type { QuickTask } from '@/types/evesense';
import { templateForm } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/workflowForm';
import { switchTemplateForm } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/photoFields';

const PHOTO = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/fFoAAAAASUVORK5CYII=';
const REENCODED = '/9j/UkVFTkNPREVE';

const taskA: QuickTask = {
  id: 'qa-task-a', templateId: 'inventory', templateVersion: 1, name: 'Kho A', pinned: false,
  reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: '', updatedAt: '',
};
const taskB: QuickTask = { ...taskA, id: 'qa-task-b', name: 'Kho B' };

const base: MultimodalDialogueSheetProps = {
  visible: true,
  onClose: jest.fn(),
  selectedTask: taskA,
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

let view: TestRenderer.ReactTestRenderer;
let props: MultimodalDialogueSheetProps;
const sheet = (next: MultimodalDialogueSheetProps) => (
  <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 24, bottom: 0, left: 0, right: 0 } }}>
    <MultimodalDialogueSheet {...next} />
  </SafeAreaProvider>
);
const find = (testID: string, handler = 'onPress') =>
  view.root.findAll(node => node.props.testID === testID && typeof node.props[handler] === 'function')[0];
const composer = () => find('capture-note', 'onChangeText');
const text = () => JSON.stringify(view.toJSON());
const press = async (testID: string) => {
  const target = find(testID);
  expect(target).toBeDefined();
  await act(async () => { await target.props.onPress(); });
};
const type = async (value: string) => { await act(async () => { composer().props.onChangeText(value); }); };

async function mount(overrides: Partial<MultimodalDialogueSheetProps> = {}) {
  props = { ...base, onClose: jest.fn(), onConfirmDispatch: jest.fn(async () => undefined), onDraftChange: jest.fn(), ...overrides };
  await act(async () => {
    view = TestRenderer.create(sheet(props), {
      createNodeMock: () => ({ blur: jest.fn(), focus: jest.fn(), scrollTo: jest.fn(), scrollToEnd: jest.fn() }),
    });
  });
}
async function rerender(overrides: Partial<MultimodalDialogueSheetProps>) {
  props = { ...props, ...overrides };
  await act(async () => { view.update(sheet(props)); });
}

/** A camera photo whose re-encoding (location stripping) waits until `finish` is called. */
function slowReencode() {
  let finish!: () => void;
  jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(true);
  jest.spyOn(captureTools, 'recognizeText').mockResolvedValue('');
  jest.spyOn(captureTools, 'editImage').mockImplementation(
    () => new Promise(resolve => { finish = () => resolve({ base64: REENCODED, width: 1, height: 1 } as never); }),
  );
  jest.spyOn(nativeMedia, 'pickNativeImage').mockResolvedValue({ base64: PHOTO, mimeType: 'image/png', uri: `data:image/png;base64,${PHOTO}` });
  return { finish: async () => { await act(async () => { finish(); }); } };
}

beforeAll(() => i18n.changeLanguage('vi'));
beforeEach(() => { AppState.currentState = 'active'; });
afterEach(async () => {
  await act(async () => view.unmount());
  jest.restoreAllMocks();
});

describe('draft across template and task changes', () => {
  test('switching the template while writing keeps typed messages and the composer', async () => {
    await mount({ onSelectTemplate: jest.fn() });
    await type('Hộp ốc vít tầng 2');
    await press('chat-add-note');
    await type('Còn 15 cái');
    expect(text()).toContain('Hộp ốc vít tầng 2');
    // The parent's selectTemplate keeps the same task id and only changes the template.
    await rerender({ selectedTask: { ...taskA, templateId: 'calendar', name: 'Lịch' } });
    expect(composer().props.value).toBe('Còn 15 cái');
    expect(text()).toContain('Hộp ốc vít tầng 2');
  });

  test('switching the template keeps the photo and the text opened from hands-free', async () => {
    jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(false);
    jest.spyOn(nativeMedia, 'pickNativeImage').mockResolvedValue({ base64: PHOTO, mimeType: 'image/png', uri: `data:image/png;base64,${PHOTO}` });
    await mount({ onSelectTemplate: jest.fn(), initialNote: 'Câu nghe được' });
    await type('Câu nghe được, đã sửa');
    await press('attach-image');
    await press('pick-camera');
    expect(find('open-photo-viewer')).toBeDefined();
    await rerender({ selectedTask: { ...taskA, templateId: 'calendar', name: 'Lịch' } });
    expect(composer().props.value).toBe('Câu nghe được, đã sửa');
    expect(find('open-photo-viewer')).toBeDefined();
  });

  test('a template switch carries typed field values to the new form and keeps the rest as named fields', () => {
    const expense = templateForm('expense', 'vi');
    const filled = expense.map(field =>
      field.key === 'date' ? { ...field, value: '2026-12-22', edited: true }
        : field.key === 'items' ? { ...field, value: '' } : field);
    const inventory = templateForm('inventory', 'vi');
    const next = switchTemplateForm({ category: 'Điện', location: 'Kho 2', workflow: filled }, inventory, 64);
    expect(next.category).toBe('Điện');
    expect(next.workflow?.map(field => field.key)).toEqual(inventory.map(field => field.key));
    expect(next.workflow?.find(field => field.key === 'location')?.value).toBe('Kho 2');
    const dateLabel = expense.find(field => field.key === 'date')!.label;
    expect(next.custom).toEqual([{ label: dateLabel, value: '2026-12-22' }]);
    // Switching back does not add the same value twice.
    expect(switchTemplateForm(next, inventory, 64).custom).toHaveLength(1);
    // Nothing typed, nothing added.
    expect(switchTemplateForm({ workflow: expense }, inventory, 64).custom).toBeUndefined();
  });

  test('a recording or file survives the template switch together with the text around it', async () => {
    jest.spyOn(nativeMedia, 'pickNativeDocument').mockResolvedValue({
      id: 'qa-file', name: 'bien-ban.txt', mimeType: 'text/plain', byteLength: 4, base64: 'dGVzdA==',
      textContent: 'test', uri: 'file:///cache/bien-ban.txt', ownedCachePath: '/cache/bien-ban.txt',
    });
    await mount({ onSelectTemplate: jest.fn() });
    await type('Ghi chú đi kèm biên bản');
    await press('attach-image');
    await press('pick-document');
    expect(text()).toContain('bien-ban.txt');
    await rerender({ selectedTask: { ...taskA, templateId: 'calendar', name: 'Lịch' } });
    expect(text()).toContain('bien-ban.txt');
    expect(composer().props.value).toBe('Ghi chú đi kèm biên bản');
  });

  test('picking another task (new id) starts a clean draft and deletes the old owned files', async () => {
    const remove = jest.spyOn(nativeMedia, 'removeOwnedMedia').mockResolvedValue(undefined);
    jest.spyOn(nativeMedia, 'pickNativeDocument').mockResolvedValue({
      id: 'qa-file-2', name: 'phieu.txt', mimeType: 'text/plain', byteLength: 4, base64: 'dGVzdA==',
      textContent: 'test', uri: 'file:///cache/phieu.txt', ownedCachePath: '/cache/phieu.txt',
    });
    await mount();
    await press('attach-image');
    await press('pick-document');
    await rerender({ selectedTask: taskB });
    expect(text()).not.toContain('phieu.txt');
    expect(remove).toHaveBeenCalledWith('/cache/phieu.txt');
  });
});

describe('late photo results', () => {
  test('a photo is attached after re-encoding, without its original bytes', async () => {
    const photo = slowReencode();
    await mount();
    await press('attach-image');
    await press('pick-camera');
    expect(find('open-photo-viewer')).toBeUndefined();
    await photo.finish();
    expect(find('open-photo-viewer')).toBeDefined();
  });

  test('a photo still being re-encoded when the task changes is dropped, not added to the next task draft', async () => {
    const photo = slowReencode();
    await mount();
    await press('attach-image');
    await press('pick-camera');
    await rerender({ selectedTask: taskB });
    expect(find('open-photo-viewer')).toBeUndefined();
    await photo.finish();
    expect(find('open-photo-viewer')).toBeUndefined();
  });

  test('a photo still being re-encoded when the sheet closes does not show up in the next capture', async () => {
    const photo = slowReencode();
    await mount();
    await press('attach-image');
    await press('pick-camera');
    await rerender({ visible: false });
    await rerender({ visible: true, selectedTask: taskB });
    expect(find('open-photo-viewer')).toBeUndefined();
    await photo.finish();
    expect(find('open-photo-viewer')).toBeUndefined();
  });

  test('a photo finishing re-encoding while the sheet is closed is dropped', async () => {
    const photo = slowReencode();
    await mount();
    await press('attach-image');
    await press('pick-camera');
    await rerender({ visible: false });
    await photo.finish();
    await rerender({ visible: true });
    expect(find('open-photo-viewer')).toBeUndefined();
  });

  test('a photo still being re-encoded during a template switch stays with the same capture', async () => {
    const photo = slowReencode();
    await mount({ onSelectTemplate: jest.fn() });
    await press('attach-image');
    await press('pick-camera');
    await rerender({ selectedTask: { ...taskA, templateId: 'calendar', name: 'Lịch' } });
    await photo.finish();
    expect(find('open-photo-viewer')).toBeDefined();
  });

  test('text read from a photo (scan) after the task changed is not added to the next task composer', async () => {
    let read!: (value: string) => void;
    jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(true);
    jest.spyOn(captureTools, 'editImage').mockResolvedValue({ base64: REENCODED, width: 1, height: 1 } as never);
    jest.spyOn(nativeMedia, 'pickNativeImage').mockResolvedValue({ base64: PHOTO, mimeType: 'image/png', uri: `data:image/png;base64,${PHOTO}` });
    await mount();
    await press('attach-image');
    await press('pick-camera');
    // The automatic read of the attached photo finds nothing; the explicit scan waits.
    jest.spyOn(captureTools, 'recognizeText').mockImplementation(() => new Promise(resolve => { read = resolve; }));
    await press('attach-image');
    await press('attach-scan');
    await rerender({ selectedTask: taskB });
    await act(async () => { read('TỔNG CỘNG 99.000'); });
    expect(composer().props.value).not.toContain('TỔNG CỘNG 99.000');
    expect(text()).not.toContain(i18n.t('evesense.chat.photo.scanned'));
  });

  test('text read from a photo (scan) in the same capture is added to the composer', async () => {
    let read!: (value: string) => void;
    jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(true);
    jest.spyOn(captureTools, 'editImage').mockResolvedValue({ base64: REENCODED, width: 1, height: 1 } as never);
    jest.spyOn(nativeMedia, 'pickNativeImage').mockResolvedValue({ base64: PHOTO, mimeType: 'image/png', uri: `data:image/png;base64,${PHOTO}` });
    await mount();
    await press('attach-image');
    await press('pick-camera');
    jest.spyOn(captureTools, 'recognizeText').mockImplementation(() => new Promise(resolve => { read = resolve; }));
    await press('attach-image');
    await press('attach-scan');
    await act(async () => { read('TỔNG CỘNG 99.000'); });
    expect(composer().props.value).toContain('TỔNG CỘNG 99.000');
  });

  test('a camera result that arrives after the sheet closed is dropped (no re-encoding)', async () => {
    jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(false);
    let deliver!: (value: { base64: string; mimeType: 'image/png'; uri: string }) => void;
    jest.spyOn(nativeMedia, 'pickNativeImage').mockImplementation(() => new Promise(resolve => { deliver = resolve; }));
    await mount();
    await press('attach-image');
    await press('pick-camera');
    await rerender({ visible: false });
    await rerender({ visible: true, selectedTask: taskB });
    await act(async () => { deliver({ base64: PHOTO, mimeType: 'image/png', uri: `data:image/png;base64,${PHOTO}` }); });
    expect(find('open-photo-viewer')).toBeUndefined();
  });

  test('a cancelled or denied camera keeps the typed draft and allows another try', async () => {
    jest.spyOn(captureTools, 'hasCaptureTools').mockReturnValue(false);
    const pick = jest.spyOn(nativeMedia, 'pickNativeImage')
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('cameraDenied'));
    await mount();
    await type('Giữ nguyên chữ này');
    await press('attach-image');
    await press('pick-camera');
    expect(composer().props.value).toBe('Giữ nguyên chữ này');
    await press('attach-image');
    await press('pick-camera');
    expect(composer().props.value).toBe('Giữ nguyên chữ này');
    expect(text()).toContain(i18n.t('evesense.nativeMedia.errors.cameraDenied'));
    expect(pick).toHaveBeenCalledTimes(2);
    expect(find('confirm-capture').props.disabled).toBe(false);
  });
});

describe('saving a draft before leaving', () => {
  test('saving from the close prompt keeps the text and photo and reopening starts clean until resumed', async () => {
    const save = jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
    await mount();
    await type('Ghi nhớ đồ: chìa khóa');
    await press('cancel-capture');
    await press('save-capture-draft');
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft', note: 'Ghi nhớ đồ: chìa khóa' }));
    expect(props.onClose).toHaveBeenCalledTimes(1);
    await rerender({ visible: false });
    await rerender({ visible: true });
    expect(composer().props.value).toBe('');
  });

  test('saving a draft that holds a file says first that the file is not kept', async () => {
    const save = jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
    jest.spyOn(nativeMedia, 'pickNativeDocument').mockResolvedValue({
      id: 'qa-file-3', name: 'hop-dong.pdf', mimeType: 'application/pdf', byteLength: 4, base64: 'dGVzdA==',
      uri: 'file:///cache/hop-dong.pdf', ownedCachePath: '/cache/hop-dong.pdf',
    });
    const remove = jest.spyOn(nativeMedia, 'removeOwnedMedia').mockResolvedValue(undefined);
    await mount();
    await type('Hợp đồng thuê kho');
    await press('attach-image');
    await press('pick-document');
    await press('cancel-capture');
    expect(text()).toContain(i18n.t('evesense.chatDraft.filesNotSaved'));
    await press('save-capture-draft');
    const saved = save.mock.calls[0][0] as unknown as Record<string, unknown>;
    expect(saved.note).toBe('Hợp đồng thuê kho');
    expect(saved).not.toHaveProperty('files');
    await rerender({ visible: false });
    expect(remove).toHaveBeenCalledWith('/cache/hop-dong.pdf');
  });

  test('the close prompt without files does not warn about files', async () => {
    await mount();
    await type('Chỉ có chữ');
    await press('cancel-capture');
    expect(find('save-capture-draft')).toBeDefined();
    expect(text()).not.toContain(i18n.t('evesense.chatDraft.filesNotSaved'));
  });

  test('leaving for hands-free stays in the chat and says so when saving the draft failed', async () => {
    const save = jest.spyOn(captureDrafts, 'save').mockRejectedValue(new Error('disk full'));
    const onHandsFree = jest.fn();
    await mount({ onHandsFree });
    await type('Nội dung chưa gửi');
    await press('attach-image');
    await press('attach-voice');
    await press('attach-hands-free');
    expect(save).toHaveBeenCalledTimes(1);
    expect(onHandsFree).not.toHaveBeenCalled();
    expect(text()).toContain(i18n.t('evesense.storageError'));
    expect(composer().props.value).toBe('Nội dung chưa gửi');
  });

  test('leaving for hands-free waits for the draft to be saved', async () => {
    let done!: () => void;
    const save = jest.spyOn(captureDrafts, 'save').mockImplementation(() => new Promise<void>(resolve => { done = resolve; }));
    const onHandsFree = jest.fn();
    await mount({ onHandsFree });
    await type('Nội dung chưa gửi');
    await press('attach-image');
    await press('attach-voice');
    await press('attach-hands-free');
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ status: 'draft', note: 'Nội dung chưa gửi' }));
    expect(onHandsFree).not.toHaveBeenCalled();
    await act(async () => { done(); });
    expect(onHandsFree).toHaveBeenCalledTimes(1);
  });

  test('leaving for hands-free with a file attached warns once before saving the rest', async () => {
    const save = jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
    jest.spyOn(nativeMedia, 'pickNativeDocument').mockResolvedValue({
      id: 'qa-file-4', name: 'ghi-chu.txt', mimeType: 'text/plain', byteLength: 4, base64: 'dGVzdA==',
      textContent: 'test', uri: 'file:///cache/ghi-chu.txt', ownedCachePath: '/cache/ghi-chu.txt',
    });
    const onHandsFree = jest.fn();
    await mount({ onHandsFree });
    await type('Kèm tệp');
    await press('attach-image');
    await press('pick-document');
    await press('attach-image');
    await press('attach-voice');
    await press('attach-hands-free');
    expect(text()).toContain(i18n.t('evesense.chatDraft.filesNotSaved'));
    expect(save).not.toHaveBeenCalled();
    expect(onHandsFree).not.toHaveBeenCalled();
    await press('attach-image');
    await press('attach-voice');
    await press('attach-hands-free');
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ note: 'Kèm tệp' }));
    expect(onHandsFree).toHaveBeenCalledTimes(1);
  });

  test('leaving for hands-free with nothing written does not save a draft', async () => {
    const save = jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
    const onHandsFree = jest.fn();
    await mount({ onHandsFree });
    await press('attach-image');
    await press('attach-voice');
    await press('attach-hands-free');
    expect(save).not.toHaveBeenCalled();
    expect(onHandsFree).toHaveBeenCalledTimes(1);
  });

  test('Android Back during a recording asks first instead of closing', async () => {
    const port = {
      requestPermission: jest.fn(async () => undefined), start: jest.fn(async () => '/cache/qa.m4a'),
      stop: jest.fn(async () => '/cache/qa.m4a'), read: jest.fn(), removeOwned: jest.fn(async () => undefined), release: jest.fn(async () => undefined),
    };
    jest.spyOn(nativeMedia, 'requestCapturePermission').mockResolvedValue(undefined);
    jest.spyOn(nativeMedia, 'createNativeRecordingPort').mockResolvedValue(port);
    await mount();
    await press('attach-image');
    await press('attach-voice');
    await press('attach-record');
    expect(port.start).toHaveBeenCalledTimes(1);
    await act(async () => { view.root.findByType(Modal).props.onRequestClose(); });
    expect(props.onClose).not.toHaveBeenCalled();
    expect(text()).toContain(i18n.t('evesense.chatDraft.discardWhileRecording'));
    await press('discard-capture-draft');
    expect(props.onClose).toHaveBeenCalledTimes(1);
  });
});

describe('send button', () => {
  test('missing required input keeps Send off and says what is missing', async () => {
    await mount({ selectedTask: { ...taskA, templateId: 'expense_evidence', name: 'Chứng từ' } });
    await type('Hóa đơn điện');
    expect(find('confirm-capture').props.disabled).toBe(true);
    expect(text()).toContain(i18n.t('evesense.archive.required.photo'));
    await act(async () => { await find('confirm-capture').props.onPress(); });
    expect(props.onConfirmDispatch).not.toHaveBeenCalled();
  });

  test('the sheet itself does not hold back a second tap in the same moment; the Home screen must', async () => {
    await mount();
    await type('Gửi một lần');
    const confirm = find('confirm-capture');
    await act(async () => { confirm.props.onPress(); confirm.props.onPress(); });
    expect(props.onConfirmDispatch).toHaveBeenCalledTimes(2);
  });

  test('while sending, Send, close and Back are all held', async () => {
    await mount();
    await type('Đang gửi');
    await rerender({ isTransmitting: true });
    expect(find('confirm-capture').props.disabled).toBe(true);
    await act(async () => { view.root.findByType(Modal).props.onRequestClose(); });
    await press('cancel-capture');
    expect(props.onClose).not.toHaveBeenCalled();
    expect(find('discard-draft-notice')).toBeUndefined();
  });

  test('after a failed send the content stays and Send works again', async () => {
    await mount();
    await type('Thử lại được');
    await rerender({ isTransmitting: true });
    await rerender({ isTransmitting: false, transmissionFeedback: { type: 'error', message: 'Hết thời gian chờ' } });
    expect(composer().props.value).toBe('Thử lại được');
    expect(text()).toContain('Hết thời gian chờ');
    await press('confirm-capture');
    expect(props.onConfirmDispatch).toHaveBeenCalledWith(expect.objectContaining({ note: 'Thử lại được' }));
  });
});
