import React from 'react';
import { ActivityIndicator, Animated, Keyboard, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { BlurView } from '@react-native-community/blur';
import { Bell, ChevronRight, X } from 'lucide-react-native';
import { Typography } from '@/constants/theme';
import { useAppStore } from '@/hooks/useAppStore';
import { useThemeMode, type ThemeState } from '@/hooks/useThemeMode';
import { haptics } from '@/utils/haptics';
import { AppSegmentedControl } from '@/components/common/AppSegmentedControl/AppSegmentedControl';
import { createSegmentedStyles } from '@/components/common/AppSegmentedControl/styles';
import { AppButton } from '@/components/common/AppButton/AppButton';
import { AppProgressBar } from '@/components/common/AppProgressBar/AppProgressBar';
import { AppListItem } from '@/components/common/AppListItem/AppListItem';
import { AppSearchBar } from '@/components/common/AppSearchBar/AppSearchBar';
import { AppSelect } from '@/components/common/AppSelect/AppSelect';
import { AppText } from '@/components/common/AppText/AppText';
import type { AppSelectOption } from '@/components/common/AppSelect/types';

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

const STORE = {
  themeMode: 'dark',
  themeStyle: 'liquid',
  globalContrast: 'normal',
  globalShadow: 'none',
  globalControlSize: 'md',
  reduceMotion: false,
  hapticsEnabled: true,
  fontScale: 'standard',
} as const;

beforeEach(() => {
  useAppStore.setState(STORE);
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
});
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  setOS(realOS);
  useAppStore.setState(STORE);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

let themeState: ThemeState;
const Probe = () => {
  themeState = useThemeMode();
  return null;
};
const readTheme = () => {
  let probe!: TestRenderer.ReactTestRenderer;
  act(() => {
    probe = TestRenderer.create(<Probe />);
  });
  act(() => probe.unmount());
  return themeState;
};

describe('AppSegmentedControl branches', () => {
  const OPTIONS = [
    { label: 'Day', value: 'day' },
    { label: 'Week', value: 'week' },
  ];
  const track = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => node.props.accessibilityRole === 'tablist' && node.props.onLayout)[0];
  const thumb = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => node.type === Animated.View && node.props.pointerEvents === 'none')[0];
  const sized = (tree: TestRenderer.ReactTestRenderer) =>
    act(() => {
      track(tree).props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 206, height: 36 } } });
    });

  it.each([
    ['glass', 'dark', 'trackGlassDark', 'thumbActiveGlassDark'],
    ['glass', 'light', 'trackGlassLight', 'thumbActiveGlassLight'],
    ['pill', 'light', 'trackPillLight', 'thumbActivePillLight'],
    ['pill', 'dark', 'trackPillDark', 'thumbActivePillDark'],
    ['tonal', 'light', 'trackTonalLight', 'thumbActiveTonalLight'],
    ['tonal', 'dark', 'trackTonalDark', 'thumbActiveTonalDark'],
    ['outline', 'light', 'trackOutlineLight', 'thumbActiveOutlineLight'],
    ['outline', 'dark', 'trackOutlineDark', 'thumbActiveOutlineDark'],
    ['standard', 'light', 'trackStandardLight', 'thumbActiveStandardLight'],
    ['unknown', 'dark', 'trackStandardDark', 'thumbActiveStandardDark'],
  ] as const)('%p variant in %p mode uses %p and %p', (variant, themeMode, trackKey, thumbKey) => {
    useAppStore.setState({ themeMode });
    const theme = readTheme();
    const expected = createSegmentedStyles(theme.theme, theme.radiusTokens, theme.isDark, undefined, variant as never);
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="day" onChange={jest.fn()} variant={variant as never} />);
    sized(tree);
    expect(flat(track(tree).props.style)).toMatchObject(expected[trackKey]);
    expect(flat(thumb(tree).props.style)).toMatchObject(expected[thumbKey]);
  });

  it('colours the active label with the readable accent in outline mode', () => {
    useAppStore.setState({ themeMode: 'light' });
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="day" onChange={jest.fn()} variant="outline" />);
    const active = tree.root.findAllByType(Text).find(node => node.props.children === 'Day')!;
    expect(flat(active.props.style).color).not.toBe('#FFFFFF');
    expect(flat(active.props.style).color).toBeDefined();
  });

  it('uses the theme text colour for the active label in light standard mode', () => {
    useAppStore.setState({ themeMode: 'light' });
    const theme = readTheme();
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="day" onChange={jest.fn()} />);
    const active = tree.root.findAllByType(Text).find(node => node.props.children === 'Day')!;
    expect(flat(active.props.style).color).toBe(theme.theme.text);
  });

  it('wraps a non-element icon without recolouring it', () => {
    const tree = mount(
      <AppSegmentedControl options={[{ label: 'A', value: 'a', icon: 'ic' as never }]} value="a" onChange={jest.fn()} iconStyle={{ margin: 2 }} />,
    );
    expect(texts(tree)).toContain('A');
    const wrapper = tree.root.findAll(node => node.type === View && flat(node.props.style).margin === 2)[0];
    expect(wrapper.props.children).toBe('ic');
  });

  it('falls back to md and normal contrast when the store has none', () => {
    useAppStore.setState({ globalControlSize: undefined as never, globalContrast: undefined as never });
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="day" onChange={jest.fn()} />);
    expect(flat(track(tree).props.style).borderWidth).toBe(1);
  });

  it('adds a thin border in subtle contrast and a large shadow', () => {
    useAppStore.setState({ themeMode: 'light' });
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="day" onChange={jest.fn()} contrast="subtle" shadow="lg" />);
    expect(flat(track(tree).props.style)).toMatchObject({ borderWidth: 0.8, shadowOpacity: 0.12, elevation: 4 });
  });

  it.each([
    ['sm', 'dark', 0.25, 1],
    ['sm', 'light', 0.06, 1],
    ['md', 'light', 0.08, 2],
  ] as const)('shadow %p in %p mode has opacity %p', (shadow, themeMode, opacity, elevation) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="day" onChange={jest.fn()} shadow={shadow} />);
    expect(flat(track(tree).props.style)).toMatchObject({ shadowOpacity: opacity, elevation });
  });

  it.each([
    ['dark', 'rgba(255, 255, 255, 0.35)'],
    ['light', 'rgba(0, 0, 0, 0.25)'],
  ] as const)('high contrast border in %p mode is %p', (themeMode, color) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="day" onChange={jest.fn()} contrast="high" />);
    expect(flat(track(tree).props.style)).toMatchObject({ borderWidth: 1.5, borderColor: color });
  });

  it('keeps item layouts that did not change', () => {
    const tree = mount(<AppSegmentedControl options={OPTIONS} value="week" onChange={jest.fn()} fullWidth={false} />);
    const second = tree.root.findAllByType(TouchableOpacity)[1];
    sized(tree);
    const event = { nativeEvent: { layout: { x: 60, y: 0, width: 50, height: 30 } } };
    act(() => { second.props.onLayout(event); });
    const before = thumb(tree).props.style;
    act(() => { tree.root.findAllByType(TouchableOpacity)[1].props.onLayout(event); });
    expect(thumb(tree).props.style).toBe(before);
    expect(flat(before).width).toBe(50);
  });

  it('handles an empty option list', () => {
    const tree = mount(<AppSegmentedControl options={[]} value="x" onChange={jest.fn()} />);
    sized(tree);
    expect(flat(thumb(tree).props.style).width).toBe(200);
  });
});

describe('AppButton branches', () => {
  const touch = (tree: TestRenderer.ReactTestRenderer) => tree.root.findByType(TouchableOpacity);
  const surface = (tree: TestRenderer.ReactTestRenderer) => flat(touch(tree).props.style);

  it.each([
    ['sm', 'dark', 0.3, 1],
    ['sm', 'light', 0.08, 1],
    ['md', 'dark', 0.4, 2],
    ['md', 'light', 0.12, 2],
    [true, 'dark', 0.4, 2],
    ['lg', 'dark', 0.5, 4],
    ['lg', 'light', 0.18, 4],
  ] as const)('shadow %p in %p mode has opacity %p', (shadow, themeMode, opacity, elevation) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppButton title="Go" shadow={shadow as never} />);
    expect(surface(tree)).toMatchObject({ shadowOpacity: opacity, elevation });
  });

  it('follows the global shadow', () => {
    useAppStore.setState({ globalShadow: 'lg' });
    const tree = mount(<AppButton title="Go" />);
    expect(surface(tree).elevation).toBe(4);
  });

  it.each([
    ['outline', undefined, 1.8],
    ['outline', 2, 2.8],
    ['glass', undefined, 1.8],
  ] as const)('thickens %p borders in high contrast (width %p → %p)', (variant, borderWidth, expected) => {
    const tree = mount(<AppButton title="Go" variant={variant} contrast="high" borderWidth={borderWidth} />);
    expect(surface(tree).borderWidth).toBe(expected);
  });

  it('keeps the primary border width in high contrast', () => {
    const tree = mount(<AppButton title="Go" contrast="high" borderWidth={3} borderRadius={5} borderColor="#111" backgroundColor="#222" />);
    expect(surface(tree)).toMatchObject({ borderWidth: 3, borderRadius: 5, borderColor: '#111', backgroundColor: '#222' });
  });

  it('falls back to md size and normal contrast without store values', () => {
    useAppStore.setState({ globalControlSize: undefined as never, globalContrast: undefined as never });
    const tree = mount(<AppButton title="Go" variant="outline" />);
    expect(surface(tree).borderWidth).not.toBe(1.8);
  });

  it('springs on press in and out', () => {
    const spring = jest.spyOn(Animated, 'spring');
    const tree = mount(<AppButton title="Go" />);
    act(() => { touch(tree).props.onPressIn(); });
    act(() => { touch(tree).props.onPressOut(); });
    expect(spring.mock.calls.map(call => (call[1] as { toValue: number }).toValue)).toEqual([0.975, 1]);
  });

  it('does not spring with reduce motion', () => {
    useAppStore.setState({ reduceMotion: true });
    const spring = jest.spyOn(Animated, 'spring');
    const tree = mount(<AppButton title="Go" />);
    act(() => { touch(tree).props.onPressIn(); });
    act(() => { touch(tree).props.onPressOut(); });
    expect(spring).not.toHaveBeenCalled();
  });

  it('passes the press event on with a haptic', () => {
    const onPress = jest.fn();
    const tree = mount(<AppButton title="Go" onPress={onPress} />);
    act(() => { touch(tree).props.onPress('evt'); });
    expect(onPress).toHaveBeenCalledWith('evt');
    expect(haptics.light).toHaveBeenCalled();
  });

  it('can skip the haptic and works without a handler', () => {
    const tree = mount(<AppButton title="Go" haptic={false} />);
    act(() => { touch(tree).props.onPress('evt'); });
    expect(haptics.light).not.toHaveBeenCalled();
  });

  it('keeps non-element icons and preset icon colours', () => {
    const tree = mount(<AppButton title="Go" leftIcon={'L' as never} rightIcon={<Bell color="#abc" />} />);
    expect(tree.root.findByType(Bell).props.color).toBe('#abc');
    expect(tree.root.findAll(node => node.type === View && node.props.children === 'L').length).toBe(1);
  });

  it('colours an icon-only button icon with the text colour', () => {
    const tree = mount(<AppButton rightIcon={<Bell />} />);
    expect(tree.root.findByType(Bell).props.color).toBeDefined();
    expect(texts(tree)).toEqual([]);
  });

  it('copies every layout key from the style onto the wrapper', () => {
    const layout = {
      flexGrow: 1, flexShrink: 0, flexBasis: 10, alignSelf: 'center', minWidth: 5, maxWidth: 50,
      margin: 1, marginHorizontal: 2, marginVertical: 3, marginTop: 4, marginBottom: 5, marginLeft: 6, marginRight: 7,
    } as const;
    const tree = mount(<AppButton title="Go" style={layout} />);
    const wrapper = tree.root.findAll(node => node.type === Animated.View)[0];
    expect(flat(wrapper.props.style)).toMatchObject(layout);
  });

  it.each([
    [true, 'theme text'],
    [false, 'accent'],
  ] as const)('a glass request with glass theme %p uses the %p colour', (glass, expected) => {
    useAppStore.setState({ themeStyle: glass ? 'liquid' : 'default' });
    const { theme } = readTheme();
    const tree = mount(<AppButton title="Go" variant="glass" />);
    const label = tree.root.findAll(node => node.props.children === 'Go' && node.props.color !== undefined, { deep: false })[0];
    if (expected === 'theme text') expect(label.props.color).toBe(theme.text);
    else expect(label.props.color).not.toBe(theme.text);
  });

  it('fills the width for fullWidth, flex or width styles', () => {
    const full = mount(<AppButton title="Go" fullWidth />);
    expect(flat(full.root.findAll(node => node.type === Animated.View)[0].props.style).width).toBe('100%');
    expect(surface(full).width).toBe('100%');
    act(() => full.update(<AppButton title="Go" style={{ flex: 1 }} />));
    expect(flat(full.root.findAll(node => node.type === Animated.View)[0].props.style).flex).toBe(1);
    act(() => full.update(<AppButton title="Go" style={{ width: 120 }} />));
    expect(flat(full.root.findAll(node => node.type === Animated.View)[0].props.style).width).toBe(120);
  });

  it('marks a left icon in an icon-only button', () => {
    const tree = mount(<AppButton leftIcon={<Bell />} accessibilityHint="hint" />);
    const wrapper = tree.root.findAll(node => node.type === View && node.findAllByType(Bell).length === 1 && Array.isArray(node.props.style))[0];
    expect(wrapper.props.style.filter(Boolean)).toHaveLength(2);
    expect(touch(tree).props.accessibilityHint).toBe('hint');
  });

  it('shows a spinner while loading', () => {
    const tree = mount(<AppButton title="Go" loading />);
    expect(tree.root.findAllByType(ActivityIndicator)).toHaveLength(1);
    expect(touch(tree).props.disabled).toBe(true);
  });
});

describe('AppProgressBar', () => {
  const trackOf = (tree: TestRenderer.ReactTestRenderer) =>
    flat(tree.root.findAll(node => node.type === View && flat(node.props.style).height !== undefined)[0].props.style);
  const fillWidth = (tree: TestRenderer.ReactTestRenderer) => {
    const fill = tree.root.findAll(node => node.type === Animated.View)[0];
    const width = flat(fill.props.style).width as { __getValue: () => string };
    return width.__getValue();
  };

  it.each([
    [undefined, 7],
    ['sm', 4],
    ['md', 8],
    ['lg', 12],
    [15, 15],
  ] as const)('size %p gives height %p', (size, height) => {
    const tree = mount(<AppProgressBar progress={50} size={size} />);
    expect(trackOf(tree).height).toBe(height);
  });

  it('uses the height prop without a size', () => {
    const tree = mount(<AppProgressBar progress={50} height={3} />);
    expect(trackOf(tree).height).toBe(3);
  });

  it.each([
    [0.5, '50%'],
    [0, '0%'],
    [150, '100%'],
    [-5, '0%'],
    [1, '100%'],
  ])('normalises %p to %p', (progress, expected) => {
    const tree = mount(<AppProgressBar progress={progress} animated={false} />);
    expect(fillWidth(tree)).toBe(expected);
  });

  it('animates changes when allowed', () => {
    const timing = jest.spyOn(Animated, 'timing');
    mount(<AppProgressBar progress={30} />);
    expect(timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 30, duration: 320 }));
  });

  it('jumps without animation under reduce motion', () => {
    useAppStore.setState({ reduceMotion: true });
    const timing = jest.spyOn(Animated, 'timing');
    const tree = mount(<AppProgressBar progress={40} />);
    expect(timing).not.toHaveBeenCalled();
    expect(fillWidth(tree)).toBe('40%');
  });

  it.each([
    ['dark', 'normal', 'rgba(255, 255, 255, 0.14)', 'rgba(255, 255, 255, 0.10)'],
    ['light', 'normal', 'rgba(0, 0, 0, 0.10)', 'rgba(0, 0, 0, 0.08)'],
    ['dark', 'high', 'rgba(255, 255, 255, 0.20)', 'rgba(255, 255, 255, 0.35)'],
    ['light', 'high', 'rgba(0, 0, 0, 0.16)', 'rgba(0, 0, 0, 0.24)'],
  ] as const)('%p mode with %p contrast tints the track', (themeMode, contrast, bg, border) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppProgressBar progress={10} contrast={contrast} />);
    expect(trackOf(tree)).toMatchObject({ backgroundColor: bg, borderColor: border });
  });

  it('uses custom colours and radius', () => {
    const tree = mount(<AppProgressBar progress={10} color="#f00" trackColor="#0f0" borderRadius={2} />);
    expect(trackOf(tree)).toMatchObject({ backgroundColor: '#0f0', borderRadius: 2 });
    const fill = tree.root.findAll(node => node.type === Animated.View)[0];
    expect(flat(fill.props.style)).toMatchObject({ backgroundColor: '#f00', borderRadius: 2 });
  });

  it('has no label by default', () => {
    const tree = mount(<AppProgressBar progress={10} />);
    expect(texts(tree)).toEqual([]);
  });

  it('shows the percentage on the right', () => {
    const tree = mount(<AppProgressBar progress={0.426} showLabel />);
    expect(texts(tree)).toEqual(['43%']);
  });

  it.each(['top', 'bottom'] as const)('shows a caption and custom label at the %p', position => {
    const tree = mount(<AppProgressBar progress={20} showLabel labelPosition={position} labelFormat={v => `${v} of 100`} />);
    expect(texts(tree)).toEqual(['Tiến độ', '20 of 100']);
    const views = tree.root.findAllByType(View);
    const trackIndex = views.findIndex(node => flat(node.props.style).height !== undefined);
    const labelIndex = views.findIndex(node => node.findAllByType(Text).length === 2 && node !== views[0]);
    expect(position === 'top' ? labelIndex < trackIndex : labelIndex > trackIndex).toBe(true);
  });
});

describe('AppListItem branches', () => {
  it.each([
    ['dark', '#007AFF25', '#007AFF40'],
    ['light', '#007AFF15', '#007AFF25'],
  ] as const)('tints the icon box from the badge colour in %p mode', (themeMode, bg, border) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppListItem title="Row" leading={<Bell />} iconBox />);
    const box = tree.root.findAll(node => node.type === View && flat(node.props.style).backgroundColor === bg)[0];
    expect(flat(box.props.style).borderColor).toBe(border);
  });

  it('uses the given icon background and colour', () => {
    const tree = mount(<AppListItem title="Row" leading={<Bell />} iconBg="#123" iconColor="#456" />);
    const box = tree.root.findAll(node => node.type === View && flat(node.props.style).backgroundColor === '#123')[0];
    expect(flat(box.props.style).borderColor).toBe('#456');
  });

  it('renders leading as is without a box', () => {
    const tree = mount(<AppListItem title="Row" leading={<Bell testID="lead" />} />);
    expect(tree.root.findAll(node => node.type === View && flat(node.props.style).backgroundColor === '#007AFF25')).toHaveLength(0);
    expect(tree.root.findAllByProps({ testID: 'lead' }).length).toBeGreaterThan(0);
  });

  it.each([
    ['dark', '#ff000020'],
    ['light', '#ff000012'],
  ] as const)('colours a string badge in %p mode', (themeMode, bg) => {
    useAppStore.setState({ themeMode });
    const tree = mount(<AppListItem title="Row" badge="NEW" badgeColor="#ff0000" />);
    const badge = tree.root.findAllByType(Text).find(node => node.props.children === 'NEW')!;
    expect(flat(badge.props.style).color).toBe('#ff0000');
    expect(tree.root.findAll(node => node.type === View && flat(node.props.style).backgroundColor === bg).length).toBe(1);
  });

  it('renders node title, subtitle and badge directly', () => {
    const tree = mount(
      <AppListItem title={<Text>T</Text>} subtitle={<Text>S</Text>} badge={<Text>B</Text>} onPress={jest.fn()} />,
    );
    expect(texts(tree)).toEqual(['T', 'B', 'S']);
    expect(tree.root.findByType(TouchableOpacity).props.accessibilityLabel).toBe('List item');
  });

  it('shows value, trailing and a forced chevron without onPress', () => {
    const tree = mount(<AppListItem title="Row" value="42" trailing={<Text>t</Text>} showChevron />);
    expect(texts(tree)).toEqual(['Row', '42', 't']);
    expect(tree.root.findAllByType(ChevronRight)).toHaveLength(1);
  });

  it('can hide the chevron on a tappable row', () => {
    const tree = mount(<AppListItem title="Row" onPress={jest.fn()} showChevron={false} accessibilityLabel="Custom" />);
    expect(tree.root.findAllByType(ChevronRight)).toHaveLength(0);
    expect(tree.root.findByType(TouchableOpacity).props.accessibilityLabel).toBe('Custom');
  });

  it('presses without a haptic when haptics are off, and not at all when disabled', () => {
    useAppStore.setState({ hapticsEnabled: false });
    const onPress = jest.fn();
    const tree = mount(<AppListItem title="Row" onPress={onPress} />);
    act(() => { tree.root.findByType(TouchableOpacity).props.onPress(); });
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(haptics.light).not.toHaveBeenCalled();
    act(() => tree.update(<AppListItem title="Row" onPress={onPress} disabled />));
    act(() => { tree.root.findByType(TouchableOpacity).props.onPress(); });
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('marks a destructive title and buzzes when tapped', () => {
    const onPress = jest.fn();
    const tree = mount(<AppListItem title="Delete" destructive onPress={onPress} />);
    const plain = mount(<AppListItem title="Delete" />);
    const color = (t: TestRenderer.ReactTestRenderer) => flat(t.root.findAllByType(Text)[0].props.style).color;
    expect(color(tree)).not.toBe(color(plain));
    act(() => { tree.root.findByType(TouchableOpacity).props.onPress(); });
    expect(haptics.light).toHaveBeenCalled();
    expect(onPress).toHaveBeenCalled();
  });

  it('draws a divider only for the standard variant', () => {
    const standard = mount(<AppListItem title="Row" showDivider dividerInset={20} />);
    const count = standard.root.findAllByType(View).length;
    act(() => standard.update(<AppListItem title="Row" showDivider variant={'inset' as never} />));
    expect(standard.root.findAllByType(View).length).toBe(count - 1);
  });
});

describe('AppSearchBar branches', () => {
  const input = (tree: TestRenderer.ReactTestRenderer) => tree.root.findByType(TextInput);

  it('reports typed text and the debounced value', () => {
    jest.useFakeTimers();
    const onChangeText = jest.fn();
    const onDebounceChange = jest.fn();
    const tree = mount(<AppSearchBar onChangeText={onChangeText} onDebounceChange={onDebounceChange} debounceDelay={50} />);
    expect(onDebounceChange).toHaveBeenLastCalledWith('');
    act(() => { input(tree).props.onChangeText('cafe'); });
    expect(onChangeText).toHaveBeenCalledWith('cafe');
    act(() => { jest.advanceTimersByTime(50); });
    expect(onDebounceChange).toHaveBeenLastCalledWith('cafe');
  });

  it('keeps its own text without handlers and hides the placeholder', () => {
    const tree = mount(<AppSearchBar />);
    expect(texts(tree)).toEqual(['Tìm kiếm...']);
    act(() => { input(tree).props.onChangeText('x'); });
    expect(input(tree).props.value).toBe('x');
    expect(texts(tree)).toEqual([]);
  });

  it('clears and notifies both handlers', () => {
    const onChangeText = jest.fn();
    const onClear = jest.fn();
    const tree = mount(<AppSearchBar value="abc" onChangeText={onChangeText} onClear={onClear} />);
    const clear = tree.root.findAllByType(TouchableOpacity).find(node => node.findAllByType(X).length > 0)!;
    act(() => { clear.props.onPress(); });
    expect(onChangeText).toHaveBeenCalledWith('');
    expect(onClear).toHaveBeenCalled();
    expect(input(tree).props.value).toBe('');
  });

  it('clears without any handlers', () => {
    const tree = mount(<AppSearchBar placeholder="" />);
    act(() => { input(tree).props.onChangeText('abc'); });
    const clear = tree.root.findAllByType(TouchableOpacity).find(node => node.findAllByType(X).length > 0)!;
    act(() => { clear.props.onPress(); });
    expect(input(tree).props.value).toBe('');
    expect(texts(tree)).toEqual([]);
  });

  it('falls back to md when the store has no size', () => {
    useAppStore.setState({ globalControlSize: undefined as never, themeStyle: 'default' });
    const tree = mount(<AppSearchBar onFilterPress={jest.fn()} />);
    expect(tree.root.findAllByType(TouchableOpacity)).toHaveLength(1);
  });
});

describe('AppSelect branches', () => {
  const OPTIONS: AppSelectOption<string>[] = [
    { label: 'Food', value: 'food', icon: <Bell testID="food-icon" /> },
    { label: 'Travel', value: 'travel' },
  ];
  let listeners: Record<string, (e?: unknown) => void>;
  beforeEach(() => {
    listeners = {};
    jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, fn: (e?: unknown) => void) => {
      listeners[event] = fn;
      return { remove: jest.fn() };
    }) as never);
    jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);
  });
  const open = (tree: TestRenderer.ReactTestRenderer) => act(() => { tree.root.findAllByType(TouchableOpacity)[0].props.onPress(); });
  const sheet = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => node.type === View && Array.isArray(node.props.style) && node.props.style.length === 4)[0];

  it('shows the left icon and the selected option icon on the trigger', () => {
    const tree = mount(<AppSelect options={OPTIONS} value="food" onSelect={jest.fn()} leftIcon={<Bell testID="left" />} />);
    expect(tree.root.findAllByProps({ testID: 'left' }).length).toBeGreaterThan(0);
    expect(tree.root.findAllByProps({ testID: 'food-icon' }).length).toBeGreaterThan(0);
  });

  it('uses Android keyboard events and guesses the keyboard height', () => {
    setOS('android');
    const tree = mount(<AppSelect options={OPTIONS} onSelect={jest.fn()} searchable />);
    expect(Object.keys(listeners)).toEqual(['keyboardDidShow', 'keyboardDidHide']);
    open(tree);
    expect(tree.root.findAllByType(BlurView)).toHaveLength(0);
    const bar = tree.root.findAll(node => node.props.debounceDelay === 100, { deep: false })[0];
    act(() => { bar.props.onFocus(); });
    expect(flat(sheet(tree).props.style).paddingBottom).toBe(380 + 28);
  });

  it('treats a show event without coordinates as closed', () => {
    const tree = mount(<AppSelect options={OPTIONS} onSelect={jest.fn()} searchable />);
    open(tree);
    const before = flat(sheet(tree).props.style);
    act(() => { listeners.keyboardWillShow({}); });
    expect(flat(sheet(tree).props.style)).toEqual(before);
    act(() => { listeners.keyboardWillShow({ endCoordinates: { height: 300 } }); });
    expect(flat(sheet(tree).props.style).paddingBottom).toBe(328);
  });

  it('draws the light sheet with option icons and a light selected row', () => {
    useAppStore.setState({ themeMode: 'light' });
    const tree = mount(<AppSelect options={OPTIONS} value="travel" onSelect={jest.fn()} searchable />);
    open(tree);
    expect(tree.root.findAllByType(BlurView).every(node => node.props.blurType === 'light')).toBe(true);
    const bar = tree.root.findAll(node => node.props.debounceDelay === 100, { deep: false })[0];
    expect(bar.props).toMatchObject({ backgroundColor: 'rgba(0, 0, 0, 0.055)', borderColor: 'rgba(0, 0, 0, 0.08)' });
    expect(tree.root.findAllByProps({ testID: 'food-icon' }).length).toBeGreaterThan(0);
  });

  it('falls back to md when the store has no size', () => {
    useAppStore.setState({ globalControlSize: undefined as never });
    const tree = mount(<AppSelect options={OPTIONS} onSelect={jest.fn()} />);
    expect(texts(tree)).toContain('Chọn một mục...');
  });
});

describe('AppText branches', () => {
  const style = (tree: TestRenderer.ReactTestRenderer) => flat(tree.root.findByType(Text).props.style);

  it('treats a missing font scale as standard', () => {
    useAppStore.setState({ fontScale: undefined as never });
    const tree = mount(<AppText color="#123">hi</AppText>);
    expect(style(tree)).toMatchObject({ color: '#123', lineHeight: Typography.body.lineHeight });
  });

  it('scales a custom line height', () => {
    useAppStore.setState({ fontScale: 'large' });
    const tree = mount(<AppText style={{ fontSize: 20, lineHeight: 30 }}>hi</AppText>);
    expect(style(tree)).toMatchObject({ fontSize: 23, lineHeight: 35 });
  });

  it('shrinks text for the small scale', () => {
    useAppStore.setState({ fontScale: 'small' });
    const tree = mount(<AppText variant="caption">hi</AppText>);
    expect(style(tree)).toMatchObject({ fontSize: Math.round(12 * 0.9), lineHeight: Math.round(16 * 0.9) });
  });

  it('derives a line height when the variant has none', () => {
    const typography = Typography as unknown as Record<string, unknown>;
    typography.plain = { fontSize: 10 };
    try {
      useAppStore.setState({ fontScale: 'standard' });
      const tree = mount(<AppText variant={'plain' as never}>hi</AppText>);
      expect(style(tree).lineHeight).toBe(Math.ceil(10 * 1.3));
    } finally {
      delete typography.plain;
    }
  });

  it('falls back to body metrics for an unknown variant', () => {
    useAppStore.setState({ fontScale: 'large' });
    const tree = mount(<AppText variant={'nope' as never}>hi</AppText>);
    expect(style(tree)).toMatchObject({ fontSize: Math.round(14 * 1.15), lineHeight: Math.round(20 * 1.15) });
  });

  it('applies the given style on the fast path', () => {
    useAppStore.setState({ fontScale: undefined as never });
    const tree = mount(<AppText style={{ letterSpacing: 2 }}>hi</AppText>);
    expect(style(tree).letterSpacing).toBe(2);
  });

  it('adds no line height when it works out to zero', () => {
    useAppStore.setState({ fontScale: 'standard' });
    const typography = Typography as unknown as Record<string, unknown>;
    typography.zero = { fontSize: 0 };
    try {
      const tree = mount(<AppText variant={'zero' as never}>hi</AppText>);
      const parts = tree.root.findByType(Text).props.style as unknown[];
      expect(parts[parts.length - 1]).toBeNull();
    } finally {
      delete typography.zero;
    }
  });

  it('defaults to 14px when neither style nor variant has a size', () => {
    const typography = Typography as unknown as Record<string, unknown>;
    typography.bare = {};
    try {
      useAppStore.setState({ fontScale: 'large' });
      const tree = mount(<AppText variant={'bare' as never}>hi</AppText>);
      expect(style(tree)).toMatchObject({ fontSize: Math.round(14 * 1.15), lineHeight: Math.ceil(16 * 1.3) });
    } finally {
      delete typography.bare;
    }
  });
});
