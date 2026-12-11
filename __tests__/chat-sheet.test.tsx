import React from 'react';
import { Modal, TextInput } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import type { MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { jpegRotation } from '@/services/evesense/media';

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
});

test('opening the chat leaves the keyboard down until the field or a writing tile is used', async () => {
  await mount();
  const field = view.root.findAllByType(TextInput).find(node => node.props.testID === 'capture-note')!;
  field.instance.focus = focus;
  await act(async () => view.root.findByType(Modal).props.onShow());
  expect(focus).not.toHaveBeenCalled();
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
