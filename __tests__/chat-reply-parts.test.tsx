import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { CircleCheck, Clock } from 'lucide-react-native';
import { Colors } from '@/constants';
import { RadiusPresets } from '@/constants/theme';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import { AttachmentEditor, type AttachmentEditorProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/AttachmentEditor';
import { DeliveryStatus, ReplyBubble, type ReplyBubbleProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/DeliveryStatus';
import { SplitReminder } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/SplitReminder';

const styles = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });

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

const PNG = 'data:image/png;base64,iVBORw0KGgo=';

describe('AttachmentEditor', () => {
  const props = (overrides: Partial<AttachmentEditorProps> = {}): AttachmentEditorProps => ({
    styles,
    value: '',
    error: false,
    disabled: false,
    onChange: jest.fn(),
    onUse: jest.fn(),
    onInvalid: jest.fn(),
    ...overrides,
  });

  it('passes typed text through', () => {
    const p = props();
    const root = mount(<AttachmentEditor {...p} />);
    const input = root.findAll(node => node.props.testID === 'attachment-data-uri' && node.props.onChangeText)[0];
    act(() => input.props.onChangeText('data:'));
    expect(p.onChange).toHaveBeenCalledWith('data:');
  });

  it('uses a valid data URI as the image', () => {
    const p = props({ value: PNG });
    const root = mount(<AttachmentEditor {...p} />);
    act(() => pressable(root, 'use-attached-image').props.onPress());
    expect(p.onUse).toHaveBeenCalledWith(expect.objectContaining({ mimeType: 'image/png', base64: 'iVBORw0KGgo=' }));
    expect(p.onInvalid).not.toHaveBeenCalled();
  });

  it('reports text that is not an image', () => {
    const p = props({ value: 'hello' });
    const root = mount(<AttachmentEditor {...p} />);
    act(() => pressable(root, 'use-attached-image').props.onPress());
    expect(p.onInvalid).toHaveBeenCalled();
    expect(p.onUse).not.toHaveBeenCalled();
  });

  it('shows the error and locks the input while busy', () => {
    const root = mount(<AttachmentEditor {...props({ error: true, disabled: true })} />);
    expect(root.findAll(node => node.props.accessibilityRole === 'alert').length).toBeGreaterThan(0);
    const input = root.findAll(node => node.props.testID === 'attachment-data-uri' && node.props.onChangeText)[0];
    expect(input.props.editable).toBe(false);
  });
});

describe('DeliveryStatus', () => {
  it('joins status, destination and time', () => {
    const root = mount(<DeliveryStatus styles={styles} pending={false} status="Sent" destination="Notion" time="09:15" />);
    expect(has(root, 'delivery-status')).toBe(true);
    expect(hasText(root, 'Sent · Notion · 09:15')).toBe(true);
    expect(root.findAllByType(CircleCheck)).toHaveLength(1);
    expect(root.findAllByType(Clock)).toHaveLength(0);
  });

  it('shows a clock while pending', () => {
    const root = mount(<DeliveryStatus styles={styles} pending status="Waiting" destination="Notion" time="09:15" />);
    expect(root.findAllByType(Clock)).toHaveLength(1);
    expect(root.findAllByType(CircleCheck)).toHaveLength(0);
  });
});

describe('ReplyBubble', () => {
  const props = (overrides: Partial<ReplyBubbleProps> = {}): ReplyBubbleProps => ({
    styles,
    message: 'Saved 50k for pho',
    error: false,
    actions: true,
    onSpeak: jest.fn(),
    onCopy: jest.fn(),
    ...overrides,
  });

  it('shows the reply with listen and copy', () => {
    const p = props();
    const root = mount(<ReplyBubble {...p} />);
    expect(hasText(root, 'Saved 50k for pho')).toBe(true);
    act(() => pressable(root, 'reply-speak').props.onPress());
    act(() => pressable(root, 'reply-copy').props.onPress());
    expect(p.onSpeak).toHaveBeenCalled();
    expect(p.onCopy).toHaveBeenCalled();
  });

  it('hides the actions until done', () => {
    const root = mount(<ReplyBubble {...props({ actions: false })} />);
    expect(has(root, 'reply-speak')).toBe(false);
    expect(has(root, 'reply-copy')).toBe(false);
  });
});

describe('SplitReminder', () => {
  it('reminds with a title naming the amount', () => {
    const onRemind = jest.fn();
    const root = mount(<SplitReminder styles={styles} amount="120.000 ₫" onRemind={onRemind} onDismiss={jest.fn()} />);
    act(() => pressable(root, 'split-reminder-yes').props.onPress());
    expect(onRemind).toHaveBeenCalledTimes(1);
    expect(onRemind.mock.calls[0][0]).toContain('120.000 ₫');
  });

  it('dismisses on no', () => {
    const onDismiss = jest.fn();
    const root = mount(<SplitReminder styles={styles} amount="1" onRemind={jest.fn()} onDismiss={onDismiss} />);
    act(() => pressable(root, 'split-reminder-no').props.onPress());
    expect(onDismiss).toHaveBeenCalled();
  });
});
