import React from 'react';
import { ActivityIndicator, Animated, Keyboard, Modal, Platform, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { BlurView } from '@react-native-community/blur';
import { AlertCircle, Bell, ChevronRight, Inbox, RefreshCw, Trash2 } from 'lucide-react-native';
import { Colors } from '@/constants/colors';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { WidgetCard } from '@/components/common/WidgetCard/WidgetCard';
import { AppDivider } from '@/components/common/AppDivider/AppDivider';
import { CupertinoIconTile } from '@/components/common/CupertinoIconTile/CupertinoIconTile';
import { PaginationDots } from '@/components/common/PaginationDots/PaginationDots';
import { AppleMeshBackground } from '@/components/common/AppleMeshBackground/AppleMeshBackground';
import { AppActionSheet } from '@/components/common/AppActionSheet/AppActionSheet';
import { EmptyState } from '@/components/common/EmptyState/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog/ConfirmDialog';
import type { AppActionSheetProps } from '@/components/common/AppActionSheet/types';

type Style = Record<string, unknown>;
const flat = (style: unknown): Style =>
  Array.isArray(style)
    ? style.reduce<Style>((acc, item) => ({ ...acc, ...flat(item) }), {})
    : style && typeof style === 'object' ? (style as Style) : {};

const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(element);
  });
  mounted.push(tree);
  return tree;
};
const texts = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));

const realOS = Platform.OS;
const setOS = (os: string) => Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });

beforeEach(() => {
  useAppStore.setState({ themeMode: 'dark', globalContrast: 'normal', reduceMotion: false, globalControlSize: 'md' });
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
});
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  setOS(realOS);
  useAppStore.setState({ themeMode: 'dark', globalContrast: 'normal', reduceMotion: false, globalControlSize: 'md' });
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('WidgetCard', () => {
  it('renders title only when the optional parts are missing', () => {
    const tree = mount(<WidgetCard title="Steps" />);
    expect(texts(tree)).toEqual(['Steps']);
    expect(tree.root.findAllByType(TouchableOpacity)).toHaveLength(0);
  });

  it('shows icon, subtitle, badge and children', () => {
    const tree = mount(
      <WidgetCard title="Steps" subtitle="Today" badge="New" icon={<Bell testID="icon" />}>
        <Text>body</Text>
      </WidgetCard>,
    );
    expect(texts(tree)).toEqual(expect.arrayContaining(['Steps', 'Today', 'New', 'body']));
    expect(tree.root.findAllByProps({ testID: 'icon' }).length).toBeGreaterThan(0);
  });

  it('refreshes with a haptic when idle', () => {
    const onRefresh = jest.fn();
    const tree = mount(<WidgetCard title="Steps" onRefresh={onRefresh} />);
    expect(tree.root.findAllByType(RefreshCw)).toHaveLength(1);
    act(() => { tree.root.findByType(TouchableOpacity).props.onPress(); });
    expect(onRefresh).toHaveBeenCalledTimes(1);
    expect(haptics.light).toHaveBeenCalledTimes(1);
  });

  it('shows a spinner and ignores taps while refreshing', () => {
    const onRefresh = jest.fn();
    const tree = mount(<WidgetCard title="Steps" onRefresh={onRefresh} isRefreshing />);
    expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(tree.root.findAllByType(RefreshCw)).toHaveLength(0);
    act(() => { tree.root.findByType(TouchableOpacity).props.onPress(); });
    expect(onRefresh).not.toHaveBeenCalled();
    expect(haptics.light).not.toHaveBeenCalled();
  });
});

describe('AppDivider', () => {
  const root = (tree: TestRenderer.ReactTestRenderer) => flat(tree.root.findAllByType(View)[0].props.style);

  it.each([
    ['sm', 0.5],
    ['md', 1],
    ['lg', 2],
    [3, 3],
  ] as const)('size %p sets thickness %p', (size, height) => {
    const tree = mount(<AppDivider size={size} />);
    expect(root(tree).height).toBe(height);
  });

  it('falls back to an explicit thickness when no size is given', () => {
    const tree = mount(<AppDivider thickness={4} inset={8} insetEnd={2} />);
    expect(root(tree)).toMatchObject({ height: 4, marginLeft: 8, marginRight: 2, borderBottomWidth: 0, borderStyle: 'solid' });
  });

  it('draws a dashed vertical line with insets', () => {
    const tree = mount(<AppDivider orientation="vertical" dashed size="md" inset={5} insetEnd={6} color="#123456" />);
    expect(root(tree)).toMatchObject({
      width: 1,
      marginTop: 5,
      marginBottom: 6,
      backgroundColor: 'transparent',
      borderLeftWidth: 1,
      borderLeftColor: '#123456',
      borderStyle: 'dashed',
    });
  });

  it('draws a solid vertical line in the divider colour', () => {
    const tree = mount(<AppDivider orientation="vertical" color="#abcdef" />);
    expect(root(tree)).toMatchObject({ backgroundColor: '#abcdef', borderLeftWidth: 0, borderLeftColor: 'transparent' });
  });

  it('puts a string label between two lines', () => {
    const tree = mount(<AppDivider label="or" labelStyle={{ color: 'red' }} dashed color="#111111" />);
    expect(texts(tree)).toEqual(['or']);
    const lines = tree.root.findAllByType(View).filter(node => flat(node.props.style).flex === 1);
    expect(lines).toHaveLength(2);
    expect(flat(lines[0].props.style)).toMatchObject({ borderBottomColor: '#111111', backgroundColor: 'transparent' });
    expect(flat(tree.root.findByType(Text).props.style).color).toBe('red');
  });

  it('renders a custom label node as is', () => {
    const tree = mount(<AppDivider label={<Bell testID="custom" />} />);
    expect(tree.root.findAllByProps({ testID: 'custom' }).length).toBeGreaterThan(0);
    expect(tree.root.findAllByType(Text)).toHaveLength(0);
  });

  it.each([
    ['high', 'dark', 'rgba(255, 255, 255, 0.40)'],
    ['high', 'light', 'rgba(0, 0, 0, 0.30)'],
    ['subtle', 'dark', 'rgba(255, 255, 255, 0.08)'],
    ['subtle', 'light', 'rgba(0, 0, 0, 0.06)'],
    ['normal', 'light', 'rgba(0, 0, 0, 0.14)'],
  ] as const)('contrast %p in %p mode uses %p', (contrast, themeMode, color) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppDivider contrast={contrast} />);
    expect(root(tree).backgroundColor).toBe(color);
  });

  it('uses the global contrast when none is given', () => {
    useAppStore.setState({ globalContrast: 'high' });
    const tree = mount(<AppDivider />);
    expect(root(tree).backgroundColor).toBe('rgba(255, 255, 255, 0.40)');
  });
});

describe('CupertinoIconTile', () => {
  const tile = (tree: TestRenderer.ReactTestRenderer) => flat(tree.root.findAllByType(View)[0].props.style);
  const glyph = (tree: TestRenderer.ReactTestRenderer) => tree.root.findByType(Bell).props;
  const stops = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => node.props.offset !== undefined && node.props.stopColor !== undefined, { deep: false })
      .map(node => node.props.stopColor);

  it.each([
    ['sm', 34],
    ['md', 44],
    ['lg', 56],
    [80, 80],
  ] as const)('size %p resolves to %p px', (size, px) => {
    const tree = mount(<CupertinoIconTile icon={Bell} size={size} />);
    expect(tile(tree)).toMatchObject({ width: px, height: px, borderRadius: Math.round(px * 0.28) });
    expect(glyph(tree).size).toBe(Math.round(px * 0.52));
  });

  it('keeps the default size for an unknown size key', () => {
    const tree = mount(<CupertinoIconTile icon={Bell} size={'xl' as never} />);
    expect(tile(tree).width).toBe(44);
  });

  it('honours custom icon size, radius and gradient', () => {
    const tree = mount(
      <CupertinoIconTile icon={Bell} iconSize={10} borderRadius={3} gradientColors={['#111111', '#222222']} />,
    );
    expect(glyph(tree).size).toBe(10);
    expect(tile(tree).borderRadius).toBe(3);
    expect(stops(tree)).toEqual(['#111111', '#222222']);
  });

  it('darkens the base colour for the gradient end', () => {
    const tree = mount(<CupertinoIconTile icon={Bell} baseColor="#808080" />);
    // -20% => -51 on each channel
    expect(stops(tree)).toEqual(['#808080', '#4d4d4d']);
  });

  it('clamps the darkened channels at zero', () => {
    const tree = mount(<CupertinoIconTile icon={Bell} baseColor="#100000" />);
    expect(stops(tree)).toEqual(['#100000', '#000000']);
  });

  it('keeps a non-hex base colour for both stops', () => {
    const tree = mount(<CupertinoIconTile icon={Bell} baseColor="red" />);
    expect(stops(tree)).toEqual(['red', 'red']);
    const short = mount(<CupertinoIconTile icon={Bell} baseColor="#fff" />);
    expect(stops(short)).toEqual(['#fff', '#fff']);
  });

  it('adds a light border in high contrast only', () => {
    const high = mount(<CupertinoIconTile icon={Bell} contrast="high" />);
    expect(tile(high)).toMatchObject({ borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.45)' });
    const normal = mount(<CupertinoIconTile icon={Bell} />);
    expect(tile(normal)).toMatchObject({ borderWidth: 0, borderColor: 'transparent' });
  });
});

describe('PaginationDots', () => {
  const dots = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root
      .findAllByType(View)
      .filter(node => Array.isArray(node.props.style) && node.props.style[1]?.height !== undefined)
      .map(node => node.props.style[1]);
  const gapOf = (tree: TestRenderer.ReactTestRenderer) => flat(tree.root.findAllByType(View)[0].props.style).gap;

  it.each([
    ['sm', 5],
    ['md', 7],
    ['lg', 9],
    [4, 6],
  ] as const)('size %p has a default gap of %p', (size, gap) => {
    const tree = mount(<PaginationDots count={2} activeIndex={0} size={size} />);
    expect(gapOf(tree)).toBe(gap);
  });

  it.each(['sm', 'md', 'lg', 4] as const)('size %p respects custom gap and active width', size => {
    const tree = mount(<PaginationDots count={2} activeIndex={0} size={size} gap={2} activeWidth={50} />);
    expect(gapOf(tree)).toBe(2);
    expect(dots(tree)[0].width).toBe(50);
  });

  it('keeps defaults for an unknown size key', () => {
    const tree = mount(<PaginationDots count={2} activeIndex={0} size={'xl' as never} />);
    expect(dots(tree)[0]).toMatchObject({ width: 24, height: 8 });
    expect(gapOf(tree)).toBe(7);
  });

  it.each([
    ['dark', 'normal', 'rgba(255, 255, 255, 0.32)', 'transparent'],
    ['light', 'normal', 'rgba(0, 0, 0, 0.28)', 'transparent'],
    ['dark', 'high', 'rgba(255, 255, 255, 0.55)', 'rgba(255, 255, 255, 0.40)'],
    ['light', 'high', 'rgba(0, 0, 0, 0.42)', 'rgba(0, 0, 0, 0.30)'],
  ] as const)('%p mode with %p contrast colours inactive dots', (themeMode, contrast, bg, border) => {
    useAppStore.setState({ themeMode, globalContrast: contrast });
    const tree = mount(<PaginationDots count={2} activeIndex={0} />);
    expect(dots(tree)[1]).toMatchObject({ backgroundColor: bg, borderColor: border });
  });
});

describe('AppleMeshBackground', () => {
  const base = (tree: TestRenderer.ReactTestRenderer) => flat(tree.root.findAllByType(View)[0].props.style).backgroundColor;

  it.each([
    ['sunset', 'dark', '#140C18'],
    ['sunset', 'light', '#FEF2F2'],
    ['ocean', 'dark', '#071626'],
    ['ocean', 'light', '#ECFEFF'],
    ['minimal', 'dark', '#0B0F19'],
    ['minimal', 'light', Colors.light.background],
    ['aurora', 'dark', '#0A0E1A'],
    ['aurora', 'light', '#EEF2FF'],
  ] as const)('%p in %p mode paints %p', (variant, themeMode, color) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppleMeshBackground variant={variant} />);
    expect(base(tree)).toBe(color);
  });

  it('defaults to aurora', () => {
    useAppStore.setState({ themeMode: 'light' });
    const tree = mount(<AppleMeshBackground />);
    expect(base(tree)).toBe('#EEF2FF');
  });

  it('falls back to aurora for an unknown variant and renders children', () => {
    const tree = mount(
      <AppleMeshBackground variant={'nope' as never}>
        <Text>inside</Text>
      </AppleMeshBackground>,
    );
    expect(base(tree)).toBe('#0A0E1A');
    expect(texts(tree)).toEqual(['inside']);
  });
});

describe('EmptyState', () => {
  it('uses the default copy and icon', () => {
    const tree = mount(<EmptyState />);
    expect(texts(tree)).toEqual(['Không có dữ liệu', 'Hiện tại chưa có mục nào được hiển thị ở đây.']);
    expect(tree.root.findByType(Inbox).props.size).toBe(60);
    expect(flat(tree.root.findAllByType(View)[0].props.style)).toMatchObject({ padding: 24 });
  });

  it.each([
    ['sm', 36, 14],
    ['lg', 76, 36],
  ] as const)('size %p uses a %p px icon and %p padding', (size, icon, padding) => {
    const tree = mount(<EmptyState size={size} />);
    expect(tree.root.findByType(Inbox).props.size).toBe(icon);
    expect(flat(tree.root.findAllByType(View)[0].props.style).padding).toBe(padding);
  });

  it('shows a custom icon and radius', () => {
    const tree = mount(<EmptyState icon={<Bell testID="bell" />} borderRadius={9} title="T" description="D" />);
    expect(tree.root.findAllByType(Inbox)).toHaveLength(0);
    expect(flat(tree.root.findAllByType(View)[0].props.style).borderRadius).toBe(9);
    expect(texts(tree)).toEqual(['T', 'D']);
  });

  it('needs both text and handler for the action button', () => {
    const tree = mount(<EmptyState actionText="Add" />);
    expect(texts(tree)).not.toContain('Add');
  });

  it('runs the action from a tonal button in normal contrast', () => {
    const onActionPress = jest.fn();
    const tree = mount(<EmptyState actionText="Add" onActionPress={onActionPress} size="lg" />);
    const button = tree.root.findAll(node => node.props.title === 'Add' && node.props.variant !== undefined, { deep: false })[0];
    expect(button.props).toMatchObject({ variant: 'tonal', size: 'md' });
    act(() => { button.props.onPress(); });
    expect(onActionPress).toHaveBeenCalled();
  });

  it.each([
    ['dark', 'rgba(255, 255, 255, 0.85)'],
    ['light', '#334155'],
  ] as const)('high contrast in %p mode uses a primary button and %p text', (themeMode, color) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<EmptyState contrast="high" actionText="Add" onActionPress={jest.fn()} />);
    const button = tree.root.findAll(node => node.props.title === 'Add' && node.props.variant !== undefined, { deep: false })[0];
    expect(button.props.variant).toBe('primary');
    const desc = tree.root.findAll(node => node.props.color === color && node.props.variant === 'body', { deep: false });
    expect(desc.length).toBeGreaterThan(0);
  });
});

describe('ConfirmDialog', () => {
  const base = { visible: true, title: 'Delete?', message: 'Gone for good', onConfirm: jest.fn(), onCancel: jest.fn() };
  const card = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => flat(node.props.style).maxWidth !== undefined && node.props.style !== undefined)[0];
  const buttons = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => typeof node.props.title === 'string' && node.props.variant !== undefined, { deep: false });

  beforeEach(() => {
    base.onConfirm = jest.fn();
    base.onCancel = jest.fn();
  });

  it('shows at full size immediately with reduce motion', () => {
    useAppStore.setState({ reduceMotion: true });
    const parallel = jest.spyOn(Animated, 'parallel');
    const tree = mount(<ConfirmDialog {...base} />);
    const style = flat(card(tree).props.style) as { opacity: Animated.Value };
    expect((style.opacity as unknown as { __getValue: () => number }).__getValue()).toBe(1);
    expect(parallel).not.toHaveBeenCalled();
  });

  it('does not animate while hidden', () => {
    const parallel = jest.spyOn(Animated, 'parallel');
    mount(<ConfirmDialog {...base} visible={false} />);
    expect(parallel).not.toHaveBeenCalled();
  });

  it.each([
    ['sm', 300, 16],
    ['lg', 380, 30],
    ['md', 340, 24],
  ] as const)('size %p gives max width %p and padding %p', (size, maxWidth, padding) => {
    const tree = mount(<ConfirmDialog {...base} size={size} borderRadius={7} />);
    expect(flat(card(tree).props.style)).toMatchObject({ maxWidth, padding, borderRadius: 7 });
    expect(buttons(tree).every(node => node.props.size === size)).toBe(true);
  });

  it('follows the global control size when none is given', () => {
    useAppStore.setState({ globalControlSize: 'sm' });
    const tree = mount(<ConfirmDialog {...base} />);
    expect(flat(card(tree).props.style).maxWidth).toBe(300);
  });

  it('falls back to md and normal contrast when the store has neither', () => {
    useAppStore.setState({ globalControlSize: undefined as never, globalContrast: undefined as never });
    const tree = mount(<ConfirmDialog {...base} />);
    expect(flat(card(tree).props.style).maxWidth).toBe(340);
    expect(buttons(tree).every(node => node.props.contrast === 'normal')).toBe(true);
  });

  it('uses a trash icon and danger button when destructive', () => {
    const tree = mount(<ConfirmDialog {...base} destructive />);
    expect(tree.root.findAllByType(Trash2)).toHaveLength(1);
    expect(tree.root.findAllByType(AlertCircle)).toHaveLength(0);
    expect(buttons(tree).map(node => node.props.variant)).toEqual(['outline', 'danger']);
  });

  it('shows a custom icon instead of the default', () => {
    const tree = mount(<ConfirmDialog {...base} icon={<Bell testID="bell" />} />);
    expect(tree.root.findAllByType(AlertCircle)).toHaveLength(0);
    expect(tree.root.findAllByProps({ testID: 'bell' }).length).toBeGreaterThan(0);
  });

  it('blocks cancel while loading', () => {
    const tree = mount(<ConfirmDialog {...base} loading />);
    act(() => { tree.root.findByType(Modal).props.onRequestClose(); });
    expect(base.onCancel).not.toHaveBeenCalled();
    expect(buttons(tree)[0].props.disabled).toBe(true);
  });

  it('cancels from the back button when idle', () => {
    const tree = mount(<ConfirmDialog {...base} />);
    act(() => { tree.root.findByType(Modal).props.onRequestClose(); });
    expect(base.onCancel).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['dark', '#E2E8F0'],
    ['light', '#1E293B'],
  ] as const)('high contrast message in %p mode is %p', (themeMode, color) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<ConfirmDialog {...base} contrast="high" />);
    const message = tree.root.findAll(node => node.props.children === 'Gone for good' && node.props.color !== undefined, { deep: false })[0];
    expect(message.props.color).toBe(color);
  });
});

describe('AppActionSheet branches', () => {
  let listeners: Map<string, Array<(payload?: unknown) => void>>;
  beforeEach(() => {
    jest.useFakeTimers();
    listeners = new Map();
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, fn: (payload?: unknown) => void) => {
      listeners.set(event, [...(listeners.get(event) ?? []), fn]);
      return { remove: () => undefined };
    }) as never);
    jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);
  });
  const emit = (event: string, payload?: unknown) =>
    act(() => (listeners.get(event) ?? []).forEach(fn => fn(payload)));

  const render = (props: Partial<AppActionSheetProps> = {}) =>
    mount(
      <AppActionSheet
        visible
        onClose={jest.fn()}
        actions={[
          { id: 'copy', label: 'Copy', onPress: jest.fn(), icon: <Bell testID="copy-icon" /> },
          { id: 'del', label: 'Delete', onPress: jest.fn(), icon: <Bell testID="del-icon" />, destructive: true },
        ]}
        {...props}
      />,
    );
  const wrapper = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => Array.isArray(node.props.style) && node.props.style.some((s: Style) => s && 'paddingBottom' in s && Object.keys(s).length === 1))[0];
  const scroll = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => node.props.indicatorMode === 'always-visible', { deep: false })[0];

  it('listens to the Android keyboard events and pads for the nav bar', () => {
    setOS('android');
    const tree = render();
    expect([...listeners.keys()]).toEqual(['keyboardDidShow', 'keyboardDidHide']);
    expect(flat(wrapper(tree).props.style).paddingBottom).toBe(20);
    expect(tree.root.findAllByType(BlurView)).toHaveLength(0);
  });

  it('treats a show event without coordinates as no keyboard', () => {
    const tree = render();
    emit('keyboardWillShow', {});
    expect(flat(wrapper(tree).props.style).paddingBottom).toBe(34);
    expect(texts(tree)).toContain('Hủy bỏ');
  });

  it('guesses an Android keyboard height when search is focused', () => {
    setOS('android');
    const tree = render({ searchable: true });
    const bar = tree.root.findAll(node => node.props.debounceDelay === 100, { deep: false })[0];
    act(() => { bar.props.onFocus(); });
    // window height in jest is 1334 → 42% = 560, clamped to 380
    expect(flat(wrapper(tree).props.style).paddingBottom).toBe(380 + 30);
    expect(flat(scroll(tree).props.style).maxHeight).toBe(Math.max(120, Math.min(220, 1334 - 380 - 190)));
    act(() => { bar.props.onBlur(); });
    expect(flat(wrapper(tree).props.style).paddingBottom).toBe(20);
  });

  it('marks icons of destructive actions and paints the chevron red', () => {
    const tree = render();
    const chevrons = tree.root.findAllByType(ChevronRight).map(node => node.props.color);
    expect(chevrons[1]).toBe('#EF4444');
    expect(chevrons[0]).not.toBe('#EF4444');
    expect(tree.root.findAllByProps({ testID: 'copy-icon' }).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({ testID: 'del-icon' }).length).toBeGreaterThan(0);
  });

  it.each([
    ['dark', 'dark', 'rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.65)'],
    ['light', 'light', 'rgba(0, 0, 0, 0.055)', undefined],
  ] as const)('%p mode styles blur, search and scrollbar', (themeMode, blurType, searchBg, indicator) => {
    useAppStore.setState({ themeMode });
    const tree = render({ searchable: true });
    expect(tree.root.findAllByType(BlurView).every(node => node.props.blurType === blurType)).toBe(true);
    const bar = tree.root.findAll(node => node.props.debounceDelay === 100, { deep: false })[0];
    expect(bar.props.backgroundColor).toBe(searchBg);
    if (indicator) expect(scroll(tree).props.indicatorColor).toBe(indicator);
    else expect(scroll(tree).props.indicatorColor).not.toBe('rgba(255, 255, 255, 0.65)');
  });

  it('runs an action with an empty id after closing', () => {
    const onClose = jest.fn();
    const onPress = jest.fn();
    const tree = render({ onClose, actions: [{ id: '', label: 'Only', onPress }] });
    const item = tree.root.findAll(node => node.props.onPress && node.props.disabled !== undefined && node.type === TouchableOpacity)[0]
      ?? tree.root.findAllByType(TouchableOpacity)[0];
    act(() => { item.props.onPress(); });
    expect(onClose).toHaveBeenCalled();
    expect(onPress).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(120); });
    expect(onPress).toHaveBeenCalled();
  });
});
