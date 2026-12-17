import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { TextInput } from 'react-native';
import { Camera, Sparkles } from 'lucide-react-native';
import { Colors } from '@/constants';
import { RadiusPresets } from '@/constants/theme';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import { ChatHeader } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/ChatHeader';
import { ComposerStatus } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/ComposerStatus';
import { Composer, type ComposerProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/Composer';

const styles = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });

// Unmount after each test so looping animations (the live recording wave) do not keep Jest alive.
const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element);
  });
  mounted.push(tree);
  return tree;
};
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
});

const byId = (root: TestRenderer.ReactTestInstance, id: string) =>
  root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function')[0];
const has = (root: TestRenderer.ReactTestInstance, id: string) =>
  root.findAll(node => node.props.testID === id).length > 0;

describe('ChatHeader', () => {
  const render = (overrides: Partial<React.ComponentProps<typeof ChatHeader>> = {}) => {
    const props: React.ComponentProps<typeof ChatHeader> = {
      styles,
      icon: Sparkles,
      title: 'Hóa đơn',
      subtitle: 'Trên máy',
      closeDisabled: false,
      titleDisabled: false,
      optionsOpen: false,
      onClose: jest.fn(),
      onTitlePress: jest.fn(),
      onHistory: jest.fn(),
      onToggleOptions: jest.fn(),
      ...overrides,
    };
    const tree = mount(<ChatHeader {...props} />);
    return { root: tree.root, props };
  };

  it('shows the title and wires every button', () => {
    const { root, props } = render();
    expect(root.findAll(node => node.props.children === 'Hóa đơn').length).toBeGreaterThan(0);
    act(() => byId(root, 'cancel-capture').props.onPress());
    act(() => byId(root, 'chat-title').props.onPress());
    act(() => byId(root, 'chat-history').props.onPress());
    act(() => byId(root, 'chat-routing-details').props.onPress());
    expect(props.onClose).toHaveBeenCalledTimes(1);
    expect(props.onTitlePress).toHaveBeenCalledTimes(1);
    expect(props.onHistory).toHaveBeenCalledTimes(1);
    expect(props.onToggleOptions).toHaveBeenCalledTimes(1);
  });

  it('reports the options panel state and blocks close while sending', () => {
    const { root } = render({ optionsOpen: true, closeDisabled: true });
    expect(byId(root, 'chat-routing-details').props.accessibilityState).toMatchObject({ expanded: true });
    expect(byId(root, 'cancel-capture').props.disabled).toBe(true);
  });
});

describe('ComposerStatus', () => {
  const base: React.ComponentProps<typeof ComposerStatus> = {
    styles,
    completed: false,
    notice: '',
    recording: false,
    holding: false,
    editing: false,
    editLocked: false,
    onCancelEdit: jest.fn(),
  };
  const render = (overrides: Partial<React.ComponentProps<typeof ComposerStatus>>) => {
    const tree = mount(<ComposerStatus {...base} {...overrides} />);
    return tree.root;
  };

  it('renders nothing extra when idle', () => {
    const root = render({});
    expect(has(root, 'workflow-validation')).toBe(false);
    expect(has(root, 'capture-error')).toBe(false);
    expect(has(root, 'capture-status')).toBe(false);
  });

  it('hides the field error once the send has completed', () => {
    expect(has(render({ invalidField: 'Số tiền' }), 'workflow-validation')).toBe(true);
    expect(has(render({ invalidField: 'Số tiền', completed: true }), 'workflow-validation')).toBe(false);
  });

  it('shows media errors and status lines', () => {
    const root = render({ mediaError: 'Không mở được camera', mediaStatus: 'Đang nghe…' });
    expect(has(root, 'capture-error')).toBe(true);
    expect(has(root, 'capture-status')).toBe(true);
  });

  it('lets the user cancel an edit and offers follow-up links after sending', () => {
    const onCancelEdit = jest.fn();
    const onNewCapture = jest.fn();
    const root = render({ editing: true, onCancelEdit, completed: true, onNewCapture });
    act(() => byId(root, 'cancel-edit-message').props.onPress());
    act(() => byId(root, 'new-capture').props.onPress());
    expect(onCancelEdit).toHaveBeenCalled();
    expect(onNewCapture).toHaveBeenCalled();
    expect(has(root, 'reply-activity')).toBe(false);
  });
});

describe('Composer', () => {
  const base = (): ComposerProps => ({
    styles,
    inputRef: React.createRef(),
    value: '',
    onChangeText: jest.fn(),
    placeholder: 'Nhập ghi chú',
    editable: true,
    recording: false,
    holding: false,
    recordingClock: '0:00',
    editing: false,
    toolsDisabled: false,
    micDisabled: false,
    micActive: false,
    micLabel: 'Micro',
    canSend: true,
    audioBusy: false,
    onAttach: jest.fn(),
    onCamera: jest.fn(),
    onSend: jest.fn(),
    onDiscardRecording: jest.fn(),
    onStopRecording: jest.fn(),
    onMicPress: jest.fn(),
    onMicLongPress: jest.fn(),
    onMicLock: jest.fn(),
    onMicHoldRelease: jest.fn(),
    onMicHoldCancel: jest.fn(),
  });
  const render = (props: ComposerProps) => {
    const tree = mount(<Composer {...props} />);
    return tree.root;
  };

  it('offers camera and mic while the field is empty', () => {
    const props = base();
    const root = render(props);
    expect(has(root, 'composer-camera')).toBe(true);
    expect(has(root, 'composer-mic')).toBe(true);
    expect(has(root, 'chat-add-note')).toBe(false);
    act(() => byId(root, 'composer-camera').props.onPress());
    act(() => byId(root, 'attach-image').props.onPress());
    expect(props.onCamera).toHaveBeenCalled();
    expect(props.onAttach).toHaveBeenCalled();
    expect(root.findByType(Camera)).toBeTruthy();
  });

  it('swaps camera and mic for the send arrow once there is text', () => {
    const props = { ...base(), value: 'ăn phở 50k' };
    const root = render(props);
    expect(has(root, 'composer-camera')).toBe(false);
    expect(has(root, 'composer-mic')).toBe(false);
    act(() => byId(root, 'chat-add-note').props.onPress());
    expect(props.onSend).toHaveBeenCalled();
  });

  it('keeps the mic instead of send while audio is busy', () => {
    const root = render({ ...base(), value: 'ghi chú', audioBusy: true });
    expect(has(root, 'chat-add-note')).toBe(false);
    expect(has(root, 'composer-mic')).toBe(true);
  });

  it('shows the recording wave and allows discarding only when locked', () => {
    const locked = { ...base(), recording: true, recordingClock: '0:07' };
    const root = render(locked);
    expect(has(root, 'attach-image')).toBe(false);
    expect(has(root, 'record-audio')).toBe(true);
    expect(root.findAll(node => node.props.children === '0:07').length).toBeGreaterThan(0);
    act(() => byId(root, 'record-cancel').props.onPress());
    expect(locked.onDiscardRecording).toHaveBeenCalled();
    expect(has(render({ ...locked, holding: true }), 'record-cancel')).toBe(false);
  });

  it('passes typing through to the caller', () => {
    const props = base();
    const root = render(props);
    act(() => root.findByType(TextInput).props.onChangeText('xin chào'));
    expect(props.onChangeText).toHaveBeenCalledWith('xin chào');
  });
});
