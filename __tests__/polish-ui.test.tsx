import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { Sparkles } from 'lucide-react-native';
import { Colors, Palette } from '@/constants';
import { RadiusPresets } from '@/constants/theme';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import { ChatHeader } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/ChatHeader';
import { ComposerStatus } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/ComposerStatus';
import { ReplyBubble } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/DeliveryStatus';
import { DestinationPill, DraftCard } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/DraftCard';
import { ERROR_LINES, RecentRow } from '@/screens/EveSenseHome/components/RecentRow';
import { createRecentStyles } from '@/screens/EveSenseHome/components/RecentCaptures/styles';
import { createHeroStyles } from '@/screens/EveSenseHome/components/CaptureHero/styles';
import { createEveSenseStyles } from '@/screens/eveSenseStyles';

const light = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });
const dark = createChatStyles(Colors.dark, true, RadiusPresets.sharp, { top: 0, bottom: 0 });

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
  act(() => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
});

/** The rendered text node holding exactly `text`. */
const textNode = (root: TestRenderer.ReactTestInstance, text: string) =>
  root.findAll(node => typeof node.type !== 'string' && node.props?.children === text)[0];

describe('long text is not cut off', () => {
  it('lets the Home recent row show a full failure reason', () => {
    const reason = 'Không đọc được bộ nhớ máy. Hãy kiểm tra dung lượng lưu trữ rồi mở lại ứng dụng.';
    const root = mount(<RecentRow error={reason} onOpen={jest.fn()} />);
    expect(ERROR_LINES).toBeGreaterThanOrEqual(2);
    expect(textNode(root, reason).props.numberOfLines).toBe(ERROR_LINES);
  });

  it('shows every draft value and the destination in full', () => {
    const value = 'Một ghi chú rất dài '.repeat(8);
    const root = mount(
      <>
        <DraftCard title="Bản nháp" rows={[{ id: 'note', label: 'Ghi chú', value }]}>
          {null}
        </DraftCard>
        <DestinationPill name={'Nhóm kế toán chi nhánh Hà Nội '.repeat(3)} local={false} onPress={jest.fn()} />
      </>,
    );
    expect(textNode(root, value).props.numberOfLines).toBeUndefined();
    const destination = root.findAll(
      node => typeof node.type !== 'string' && String(node.props?.children ?? '').includes('Nhóm kế toán'),
    )[0];
    expect(destination.props.numberOfLines).toBeUndefined();
  });

  it('gives the detected type title and subtitle two lines', () => {
    const root = mount(
      <ChatHeader
        styles={light}
        icon={Sparkles}
        title="Hóa đơn chi phí công tác"
        subtitle="Gửi tới nhóm kế toán chi nhánh"
        closeDisabled={false}
        titleDisabled={false}
        optionsOpen={false}
        onClose={jest.fn()}
        onTitlePress={jest.fn()}
        onHistory={jest.fn()}
        onToggleOptions={jest.fn()}
      />,
    );
    expect(textNode(root, 'Hóa đơn chi phí công tác').props.numberOfLines).toBe(2);
    expect(textNode(root, 'Gửi tới nhóm kế toán chi nhánh').props.numberOfLines).toBe(2);
  });
});

describe('chat links use the shared text link', () => {
  it('renders the reply listen/copy links as TextLinkButton and wires them', () => {
    const onSpeak = jest.fn();
    const onCopy = jest.fn();
    const root = mount(
      <ReplyBubble styles={light} message="Đã gửi" error={false} actions onSpeak={onSpeak} onCopy={onCopy} />,
    );
    const links = root.findAllByType(TextLinkButton);
    expect(links.map(link => link.props.testID)).toEqual(['reply-speak', 'reply-copy']);
    act(() => {
      links[0].props.onPress();
      links[1].props.onPress();
    });
    expect(onSpeak).toHaveBeenCalledTimes(1);
    expect(onCopy).toHaveBeenCalledTimes(1);
  });

  it('renders the finished-capture links as TextLinkButton', () => {
    const onOpenActivity = jest.fn();
    const onNewCapture = jest.fn();
    const root = mount(
      <ComposerStatus
        styles={light}
        completed
        notice=""
        recording={false}
        holding={false}
        editing={false}
        editLocked={false}
        slashMenu={null}
        onCancelEdit={jest.fn()}
        onOpenActivity={onOpenActivity}
        onNewCapture={onNewCapture}
      />,
    );
    const links = root.findAllByType(TextLinkButton);
    expect(links.map(link => link.props.testID)).toEqual(['reply-activity', 'new-capture']);
    act(() => {
      links[0].props.onPress();
      links[1].props.onPress();
    });
    expect(onOpenActivity).toHaveBeenCalledTimes(1);
    expect(onNewCapture).toHaveBeenCalledTimes(1);
  });
});

describe('colours come from theme tokens', () => {
  it('uses the theme background for the chat page in light and dark', () => {
    expect(light.screen.backgroundColor).toBe(Colors.light.background);
    expect(dark.screen.backgroundColor).toBe(Colors.dark.background);
    expect(light.screen.backgroundColor).not.toBe(dark.screen.backgroundColor);
    expect(light.penColor).toBe(Palette.rose[600]);
  });

  it('builds the chat veils from the slate ink', () => {
    expect(light.veil.backgroundColor).toBe('rgba(15, 23, 42, 0.45)');
    expect(light.modalVeil.backgroundColor).toBe('rgba(15, 23, 42, 0.4)');
  });

  it('paints Home tiles and the hero stage over the theme card', () => {
    const recentDark = createRecentStyles(Colors.dark, true);
    const recentLight = createRecentStyles(Colors.light, false);
    expect(recentDark.stripDot.borderColor).toBe(Colors.dark.card);
    expect(recentLight.stripDot.borderColor).toBe(Palette.white);
    const heroDark = createHeroStyles(Palette.primary[600], Colors.dark, true, RadiusPresets.sharp, 'md');
    const heroLight = createHeroStyles(Palette.primary[600], Colors.light, false, RadiusPresets.sharp, 'md');
    expect(JSON.stringify(heroDark)).not.toBe(JSON.stringify(heroLight));
  });

  it('uses the white token for text on the install button', () => {
    const styles = createEveSenseStyles(Colors.light);
    expect(styles.installTemplateBtnText.color).toBe(Palette.white);
  });
});
