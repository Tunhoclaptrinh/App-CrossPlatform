import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Image } from 'react-native';
import { Play, Square } from 'lucide-react-native';
import { Colors } from '@/constants';
import { RadiusPresets } from '@/constants/theme';
import type { CapturedFile } from '@/services/evesense/fileAttachments';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import { PhotoCard, base64Kilobytes, type PhotoCardProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/PhotoCard';
import { MediaFileRow, type MediaFileRowProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/MediaFileRow';
import { MessageBubble, type MessageBubbleProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/MessageBubble';

const styles = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });

// Unmount after each test so looping animations (the playing wave) do not keep Jest alive.
const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element);
  });
  mounted.push(tree);
  return tree.root;
};
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
});

const pressable = (root: TestRenderer.ReactTestInstance, id: string) =>
  root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function')[0];
const has = (root: TestRenderer.ReactTestInstance, id: string) =>
  root.findAll(node => node.props.testID === id).length > 0;
const hasText = (root: TestRenderer.ReactTestInstance, text: string) =>
  root.findAll(node => {
    const children = ([] as unknown[]).concat(node.props.children ?? []);
    return children.join('') === text;
  }).length > 0;

describe('PhotoCard', () => {
  const props = (overrides: Partial<PhotoCardProps> = {}): PhotoCardProps => ({
    styles,
    attachment: { uri: 'file:///photo.jpg', base64: 'A'.repeat(4096), mimeType: 'image/jpeg' },
    previewKey: 3,
    ready: true,
    error: false,
    viewDisabled: false,
    editDisabled: false,
    removeDisabled: false,
    onOpen: jest.fn(),
    onLoad: jest.fn(),
    onError: jest.fn(),
    onEdit: jest.fn(),
    onRemove: jest.fn(),
    ...overrides,
  });

  it('estimates the decoded size from base64', () => {
    expect(base64Kilobytes('A'.repeat(4096))).toBe(3);
    expect(base64Kilobytes('')).toBe(0);
  });

  it('shows the format and size, and wires open, edit and remove', () => {
    const p = props();
    const root = mount(<PhotoCard {...p} />);
    expect(hasText(root, 'JPEG · 3 KB')).toBe(true);
    act(() => pressable(root, 'open-photo-viewer').props.onPress());
    act(() => pressable(root, 'edit-photo').props.onPress());
    act(() => pressable(root, 'remove-attachment').props.onPress());
    expect(p.onOpen).toHaveBeenCalled();
    expect(p.onEdit).toHaveBeenCalled();
    expect(p.onRemove).toHaveBeenCalled();
  });

  it('reports load and error with the preview key it was rendered for', () => {
    const p = props({ previewKey: 7 });
    const root = mount(<PhotoCard {...p} />);
    const image = root.findByType(Image);
    act(() => image.props.onLoad());
    act(() => image.props.onError());
    expect(p.onLoad).toHaveBeenCalledWith(7);
    expect(p.onError).toHaveBeenCalledWith(7);
  });

  it('labels PNG files and respects disabled actions', () => {
    const root = mount(
      <PhotoCard {...props({ attachment: { uri: 'file:///a.png', base64: 'AAAA', mimeType: 'image/png' }, editDisabled: true, viewDisabled: true })} />,
    );
    expect(hasText(root, 'PNG · 1 KB')).toBe(true);
    expect(pressable(root, 'edit-photo').props.disabled).toBe(true);
    expect(pressable(root, 'open-photo-viewer').props.disabled).toBe(true);
  });
});

describe('MediaFileRow', () => {
  const audio: CapturedFile = {
    id: 'a1',
    name: 'ghi-am.m4a',
    mimeType: 'audio/mp4',
    byteLength: 2048,
    base64: 'AAAA',
    durationMs: 65000,
    uri: 'file:///a.m4a',
  } as CapturedFile;
  const doc = { ...audio, id: 'f1', name: 'hoa-don.pdf', mimeType: 'application/pdf', durationMs: undefined } as CapturedFile;
  const props = (overrides: Partial<MediaFileRowProps> = {}): MediaFileRowProps => ({
    styles,
    file: audio,
    playing: false,
    disabled: false,
    formatDuration: ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`,
    onPlay: jest.fn(),
    onRemove: jest.fn(),
    ...overrides,
  });

  it('shows a voice bubble with duration and play control', () => {
    const p = props();
    const root = mount(<MediaFileRow {...p} />);
    expect(hasText(root, '1:05')).toBe(true);
    expect(root.findAllByType(Play)).toHaveLength(1);
    act(() => pressable(root, 'play-audio').props.onPress());
    act(() => pressable(root, 'remove-file').props.onPress());
    expect(p.onPlay).toHaveBeenCalledWith(audio);
    expect(p.onRemove).toHaveBeenCalledWith(audio);
  });

  it('switches to a stop icon while playing', () => {
    const root = mount(<MediaFileRow {...props({ playing: true })} />);
    expect(root.findAllByType(Square)).toHaveLength(1);
  });

  it('shows other files by name and size without a play control', () => {
    const root = mount(<MediaFileRow {...props({ file: doc })} />);
    expect(has(root, 'play-audio')).toBe(false);
    expect(hasText(root, 'hoa-don.pdf')).toBe(true);
    expect(hasText(root, '2 KB')).toBe(true);
  });

  it('blocks play and remove when disabled', () => {
    const root = mount(<MediaFileRow {...props({ disabled: true })} />);
    expect(pressable(root, 'play-audio').props.disabled).toBe(true);
    expect(pressable(root, 'remove-file').props.disabled).toBe(true);
  });
});

describe('MessageBubble', () => {
  const props = (overrides: Partial<MessageBubbleProps> = {}): MessageBubbleProps => ({
    styles,
    id: 'm1',
    text: 'ăn phở 50k',
    selected: false,
    menuDisabled: false,
    onOpenMenu: jest.fn(),
    ...overrides,
  });

  it('shows the text and opens the menu from the button', () => {
    const p = props();
    const root = mount(<MessageBubble {...p} />);
    expect(hasText(root, 'ăn phở 50k')).toBe(true);
    act(() => pressable(root, 'message-menu-m1').props.onPress());
    expect(p.onOpenMenu).toHaveBeenCalledWith('m1');
  });

  it('opens the menu on long press of the bubble', () => {
    const p = props();
    const root = mount(<MessageBubble {...p} />);
    const bubble = root.findAll(node => typeof node.props.onLongPress === 'function')[0];
    act(() => bubble.props.onLongPress());
    expect(p.onOpenMenu).toHaveBeenCalledWith('m1');
  });

  it('only shows a send state when one is given', () => {
    const quiet = mount(<MessageBubble {...props()} />);
    const footer = (root: TestRenderer.ReactTestInstance) =>
      root.findAll(node => node.props.style === styles.muted && typeof node.props.children === 'string');
    expect(footer(quiet)).toHaveLength(0);
    const sent = mount(<MessageBubble {...props({ state: 'unsent' })} />);
    expect(footer(sent).length).toBeGreaterThan(0);
  });

  it('marks the menu as expanded when selected and respects disabled', () => {
    const root = mount(<MessageBubble {...props({ selected: true, menuDisabled: true })} />);
    const menu = pressable(root, 'message-menu-m1');
    expect(menu.props.accessibilityState).toMatchObject({ expanded: true });
    expect(menu.props.disabled).toBe(true);
  });
});
