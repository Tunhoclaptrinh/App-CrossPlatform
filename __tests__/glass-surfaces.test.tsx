import React from 'react';
import { Animated, Platform, Text, TouchableOpacity, View } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import TestRenderer, { act } from 'react-test-renderer';
import { Star } from 'lucide-react-native';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { GlassTile } from '@/components/common/GlassTile';
import { createGlassTileStyles, GLASS_TILE_SIZES } from '@/components/common/GlassTile/styles';
import { AppleGlassCard } from '@/components/common/AppleGlassCard';
import { createAppleGlassCardStyles } from '@/components/common/AppleGlassCard/styles';
import { GradientSurface } from '@/screens/EveSenseShared/GradientSurface';
import { RadiusPresets } from '@/constants/theme';
import { LIQUID_CARD_RADIUS } from '@/constants/liquid';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 44, bottom: 30, left: 0, right: 0 }),
}));

type Node = TestRenderer.ReactTestInstance;

let view: TestRenderer.ReactTestRenderer;
const mount = (element: React.ReactElement) => {
  act(() => {
    view = TestRenderer.create(element);
  });
};
const originalOS = Platform.OS;
const setOS = (os: typeof Platform.OS) => {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
};

beforeEach(() => {
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  useAppStore.setState({ themeMode: 'light', themeStyle: 'liquid', globalContrast: 'normal', reduceMotion: false, radiusPreset: 'smooth' } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  setOS(originalOS);
  useAppStore.setState({ themeMode: 'dark', themeStyle: 'liquid', globalContrast: 'normal', reduceMotion: false, radiusPreset: 'smooth' } as never);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const textOf = (node: Node) => ([] as unknown[]).concat(node.props.children).join('');
const texts = () => view.root.findAllByType(Text).map(textOf);
const textStyle = (value: string) => flat(view.root.findAllByType(Text).find(node => textOf(node) === value)!.props.style);
const views = () => view.root.findAllByType(View);
const withBg = (color: string) => views().filter(node => flat(node.props.style).backgroundColor === color);
const CARD = RadiusPresets.smooth.card;

/* ------------------------------------------------------------------ */
describe('GlassTile', () => {
  const tile = (props: Partial<React.ComponentProps<typeof GlassTile>> = {}) =>
    mount(<GlassTile icon={Star} iconColor="#FF0000" value="42" label="Steps" {...props} />);
  const tileView = () => views().find(node => flat(node.props.style).gap === 6 && flat(node.props.style).overflow === 'hidden')!;
  const glyph = () => view.root.findAll(node => node.props.strokeWidth === 2.2 && node.props.color === '#FF0000', { deep: false })[0];

  it('shows the value and the label', () => {
    tile();
    expect(texts()).toEqual(['42', 'Steps']);
  });

  it('is a plain view without onPress', () => {
    tile();
    expect(view.root.findAllByType(TouchableOpacity)).toHaveLength(0);
    expect(view.root.findAllByType(Animated.View)).toHaveLength(0);
  });

  it('tints the badge with a translucent icon colour by default', () => {
    tile();
    expect(withBg('#FF000018')).toHaveLength(1);
  });

  it('uses an explicit badge background', () => {
    tile({ badgeBgColor: '#00FF00' });
    expect(withBg('#00FF00')).toHaveLength(1);
    expect(withBg('#FF000018')).toHaveLength(0);
  });

  it.each(['sm', 'md', 'lg'] as const)('sizes the %s tile', size => {
    tile({ size });
    const cfg = GLASS_TILE_SIZES[size];
    expect(glyph().props.size).toBe(cfg.iconSize);
    expect(flat(tileView().props.style).padding).toBe(cfg.padding);
    expect(textStyle('42').fontSize).toBe(cfg.valueSize);
    expect(textStyle('Steps').fontSize).toBe(cfg.labelSize);
    expect(views().some(node => flat(node.props.style).width === cfg.badgeSize && flat(node.props.style).borderRadius === cfg.badgeSize / 2)).toBe(true);
  });

  it('falls back to medium sizing for an unknown size', () => {
    tile({ size: 'xl' as never });
    expect(glyph().props.size).toBe(GLASS_TILE_SIZES.md.iconSize);
    expect(flat(tileView().props.style).padding).toBe(GLASS_TILE_SIZES.md.padding);
  });

  it('uses the theme card radius by default and an override when given', () => {
    useAppStore.setState({ themeStyle: 'default' } as never);
    tile();
    expect(flat(tileView().props.style).borderRadius).toBe(CARD);
    act(() => view.unmount());
    tile({ borderRadius: 3 });
    expect(flat(tileView().props.style).borderRadius).toBe(3);
  });

  it('rounds further under the liquid theme and keeps tight presets', () => {
    tile();
    expect(flat(tileView().props.style).borderRadius).toBe(LIQUID_CARD_RADIUS);
    act(() => view.unmount());
    useAppStore.setState({ radiusPreset: 'sharp' } as never);
    tile();
    expect(flat(tileView().props.style).borderRadius).toBe(RadiusPresets.sharp.card);
  });

  it('applies a radius override to every backdrop layer', () => {
    const s = createGlassTileStyles(true, 20, 'md', 'normal', 5);
    expect([s.tile.borderRadius, s.blurBackdrop.borderRadius, s.androidBackdropDark.borderRadius, s.androidBackdropLight.borderRadius]).toEqual([5, 5, 5, 5]);
  });

  it('respects a zero radius override', () => {
    tile({ borderRadius: 0 });
    expect(flat(tileView().props.style).borderRadius).toBe(0);
  });

  it('draws a light glass in light mode with normal contrast', () => {
    tile();
    expect(flat(tileView().props.style)).toMatchObject({
      backgroundColor: 'rgba(255, 255, 255, 0.65)',
      borderColor: 'rgba(255, 255, 255, 0.85)',
      borderWidth: 1.2,
      shadowOpacity: 0.05,
    });
    expect(textStyle('42').color).toBe('#0F172A');
    expect(textStyle('Steps')).toMatchObject({ color: '#64748B', fontWeight: '500' });
    expect(view.root.findByType(BlurView).props).toMatchObject({ blurType: 'light', reducedTransparencyFallbackColor: 'rgba(255, 255, 255, 0.65)' });
  });

  it('draws a dark glass in dark mode', () => {
    useAppStore.setState({ themeMode: 'dark' } as never);
    tile();
    expect(flat(tileView().props.style)).toMatchObject({ backgroundColor: 'rgba(28, 31, 42, 0.70)', borderColor: 'rgba(255, 255, 255, 0.22)', shadowOpacity: 0.25 });
    expect(textStyle('42').color).toBe('#FFFFFF');
    expect(textStyle('Steps').color).toBe('#94A3B8');
    expect(view.root.findByType(BlurView).props).toMatchObject({ blurType: 'dark', reducedTransparencyFallbackColor: 'rgba(30, 41, 59, 0.55)' });
  });

  it.each([
    ['light', 'rgba(0, 0, 0, 0.25)', '#334155'],
    ['dark', 'rgba(255, 255, 255, 0.45)', '#CBD5E1'],
  ] as const)('strengthens border and label in high contrast (%s)', (themeMode, border, label) => {
    useAppStore.setState({ themeMode } as never);
    tile({ contrast: 'high' });
    expect(flat(tileView().props.style)).toMatchObject({ borderWidth: 1.5, borderColor: border });
    expect(textStyle('Steps')).toMatchObject({ color: label, fontWeight: '600' });
  });

  it('follows the global contrast when no prop is given', () => {
    useAppStore.setState({ globalContrast: 'high' } as never);
    tile();
    expect(flat(tileView().props.style).borderWidth).toBe(1.5);
  });

  it('lets the contrast prop override the global contrast', () => {
    useAppStore.setState({ globalContrast: 'high' } as never);
    tile({ contrast: 'normal' });
    expect(flat(tileView().props.style).borderWidth).toBe(1.2);
  });

  it.each([
    [false, 'rgba(255, 255, 255, 0.82)'],
    [true, 'rgba(30, 41, 59, 0.75)'],
  ])('uses a translucent view on Android instead of blur (dark=%s)', (dark, color) => {
    setOS('android');
    useAppStore.setState({ themeMode: dark ? 'dark' : 'light' } as never);
    tile();
    expect(view.root.findAllByType(BlurView)).toHaveLength(0);
    expect(withBg(color)).toHaveLength(1);
  });

  it('merges a custom style into the tile', () => {
    tile({ style: { marginTop: 7 } });
    expect(flat(tileView().props.style).marginTop).toBe(7);
  });

  describe('pressable', () => {
    const springs = () => jest.spyOn(Animated, 'spring');

    it('wraps in a touchable that fires onPress with a haptic', () => {
      const onPress = jest.fn();
      tile({ onPress, style: { margin: 2 } });
      const touch = view.root.findByType(TouchableOpacity);
      expect(touch.props.activeOpacity).toBe(0.8);
      expect(touch.props.style).toEqual({ margin: 2 });
      act(() => {
        touch.props.onPress();
      });
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(haptics.light).toHaveBeenCalledTimes(1);
    });

    it('springs down on press in and back on press out', () => {
      const spy = springs();
      tile({ onPress: jest.fn() });
      const touch = view.root.findByType(TouchableOpacity);
      act(() => {
        touch.props.onPressIn();
      });
      act(() => {
        touch.props.onPressOut();
      });
      expect(spy).toHaveBeenCalledTimes(2);
      expect(spy.mock.calls[0][1]).toMatchObject({ toValue: 0.96, useNativeDriver: true });
      expect(spy.mock.calls[1][1]).toMatchObject({ toValue: 1 });
    });

    it('skips the spring when reduce motion is on', () => {
      useAppStore.setState({ reduceMotion: true } as never);
      const spy = springs();
      tile({ onPress: jest.fn() });
      const touch = view.root.findByType(TouchableOpacity);
      act(() => {
        touch.props.onPressIn();
        touch.props.onPressOut();
      });
      expect(spy).not.toHaveBeenCalled();
    });
  });
});

/* ------------------------------------------------------------------ */
describe('AppleGlassCard', () => {
  const card = (props: Partial<React.ComponentProps<typeof AppleGlassCard>> = {}) => mount(<AppleGlassCard {...props} />);
  const container = () => views().find(node => flat(node.props.style).justifyContent === 'space-between' && flat(node.props.style).height !== undefined)!;

  it('renders the default demo content', () => {
    card();
    expect(texts()).toEqual(['Apple Card', 'Số dư khả dụng', '$14,850.25', '•••• •••• •••• 9248', 'UNIVERSAL DEVELOPER']);
  });

  it('renders custom content', () => {
    card({ balance: '$1', balanceLabel: 'Balance', cardNumber: '1234', cardHolder: 'JANE', brandName: 'Visa' });
    expect(texts()).toEqual(['Visa', 'Balance', '$1', '1234', 'JANE']);
  });

  it.each([
    ['sm', 144, 14, 18],
    ['md', 172, undefined, 22],
    ['lg', 200, 24, 26],
  ] as const)('sizes the %s card', (size, height, padding, balanceSize) => {
    card({ size });
    const style = flat(container().props.style);
    expect(style.height).toBe(height);
    if (padding !== undefined) expect(style.padding).toBe(padding);
    expect(textStyle('$14,850.25')).toMatchObject({ fontSize: balanceSize, lineHeight: balanceSize + 6 });
  });

  it('uses the medium padding from spacing tokens', () => {
    const md = createAppleGlassCardStyles(false, 10).container.padding;
    card();
    expect(flat(container().props.style).padding).toBe(md);
  });

  it('uses the card radius by default and the override when given', () => {
    useAppStore.setState({ themeStyle: 'default' } as never);
    card();
    expect(flat(container().props.style).borderRadius).toBe(CARD);
    act(() => view.unmount());
    card({ borderRadius: 0 });
    expect(flat(container().props.style).borderRadius).toBe(0);
  });

  it('uses the liquid card radius under the liquid theme', () => {
    card();
    expect(flat(container().props.style).borderRadius).toBe(LIQUID_CARD_RADIUS);
  });

  it('is light glass in light mode', () => {
    card();
    expect(flat(container().props.style)).toMatchObject({
      backgroundColor: 'rgba(255, 255, 255, 0.64)',
      borderColor: 'rgba(255, 255, 255, 0.88)',
      borderWidth: 1,
      shadowOpacity: 0.08,
    });
    expect(textStyle('Apple Card').color).toBe('#0F172A');
    expect(textStyle('•••• •••• •••• 9248').color).toBe('#334155');
    expect(view.root.findByType(BlurView).props.blurType).toBe('light');
  });

  it('is dark glass in dark mode', () => {
    useAppStore.setState({ themeMode: 'dark' } as never);
    card();
    expect(flat(container().props.style)).toMatchObject({
      backgroundColor: 'rgba(24, 27, 38, 0.68)',
      borderColor: 'rgba(255, 255, 255, 0.25)',
      shadowOpacity: 0.35,
    });
    expect(textStyle('$14,850.25').color).toBe('#FFFFFF');
    expect(textStyle('UNIVERSAL DEVELOPER').color).toBe('#94A3B8');
    expect(view.root.findByType(BlurView).props.blurType).toBe('dark');
  });

  it.each([
    ['light', 'rgba(0, 0, 0, 0.25)'],
    ['dark', 'rgba(255, 255, 255, 0.50)'],
  ] as const)('thickens the border in high contrast (%s)', (themeMode, border) => {
    useAppStore.setState({ themeMode } as never);
    card({ contrast: 'high' });
    expect(flat(container().props.style)).toMatchObject({ borderWidth: 1.5, borderColor: border });
  });

  it('follows the global contrast', () => {
    useAppStore.setState({ globalContrast: 'high' } as never);
    card();
    expect(flat(container().props.style).borderWidth).toBe(1.5);
  });

  it('defaults to normal contrast if the store has none', () => {
    useAppStore.setState({ globalContrast: undefined } as never);
    card();
    expect(flat(container().props.style).borderWidth).toBe(1);
  });

  it.each([
    [false, 'rgba(255, 255, 255, 0.82)'],
    [true, 'rgba(24, 27, 38, 0.88)'],
  ])('uses a solid backdrop on Android (dark=%s)', (dark, color) => {
    setOS('android');
    useAppStore.setState({ themeMode: dark ? 'dark' : 'light' } as never);
    card();
    expect(view.root.findAllByType(BlurView)).toHaveLength(0);
    expect(withBg(color)).toHaveLength(1);
  });

  it('draws the EMV chip and rotates the NFC glyph', () => {
    card();
    expect(withBg('#FDE68A')).toHaveLength(1);
    const nfc = view.root.findAll(node => node.props.size === 16 && node.props.style !== undefined, { deep: false })[0];
    expect(flat(nfc.props.style).transform).toEqual([{ rotate: '90deg' }]);
  });

  it('merges a custom style', () => {
    card({ style: { marginBottom: 9 } });
    expect(flat(container().props.style).marginBottom).toBe(9);
  });

  it('is not touchable without onPress', () => {
    card();
    expect(view.root.findAllByType(TouchableOpacity)).toHaveLength(0);
  });

  describe('pressable', () => {
    it('fires onPress with a haptic', () => {
      const onPress = jest.fn();
      card({ onPress });
      const touch = view.root.findByType(TouchableOpacity);
      expect(touch.props.activeOpacity).toBe(0.88);
      act(() => {
        touch.props.onPress();
      });
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(haptics.light).toHaveBeenCalledTimes(1);
    });

    it('springs to 0.985 and back', () => {
      const spy = jest.spyOn(Animated, 'spring');
      card({ onPress: jest.fn() });
      const touch = view.root.findByType(TouchableOpacity);
      act(() => {
        touch.props.onPressIn();
      });
      act(() => {
        touch.props.onPressOut();
      });
      expect(spy.mock.calls.map(call => (call[1] as { toValue: number }).toValue)).toEqual([0.985, 1]);
    });

    it('does not animate with reduce motion', () => {
      useAppStore.setState({ reduceMotion: true } as never);
      const spy = jest.spyOn(Animated, 'spring');
      card({ onPress: jest.fn() });
      const touch = view.root.findByType(TouchableOpacity);
      act(() => {
        touch.props.onPressIn();
        touch.props.onPressOut();
      });
      expect(spy).not.toHaveBeenCalled();
    });
  });
});

/* ------------------------------------------------------------------ */
describe('GradientSurface', () => {
  const host = () => views().find(node => node.props.pointerEvents === 'none')!;
  const layout = (width: number, height: number) =>
    act(() => {
      host().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });
    });
  const byProp = (predicate: (props: Record<string, any>) => boolean) => view.root.findAll(node => predicate(node.props), { deep: false });
  const svg = () => byProp(p => p.viewBox === '0 0 100 100');
  const stops = () => byProp(p => p.stopColor !== undefined && p.offset !== undefined);
  const linear = () => byProp(p => p.x1 === '0%' && p.y1 === '0%')[0];
  const circles = () => byProp(p => p.cx !== undefined && p.r !== undefined && typeof p.fill === 'string');

  it('renders no SVG until it has been measured', () => {
    mount(<GradientSurface colors={['#000000', '#FFFFFF']} />);
    expect(host().props.pointerEvents).toBe('none');
    expect(svg()).toHaveLength(0);
  });

  it('stays empty after a zero-width layout', () => {
    mount(<GradientSurface colors={['#000000', '#FFFFFF']} />);
    layout(0, 50);
    expect(svg()).toHaveLength(0);
  });

  it('draws an SVG sized to the layout', () => {
    mount(<GradientSurface colors={['#000000', '#FFFFFF']} />);
    layout(320, 180);
    expect(svg()[0].props).toMatchObject({ width: 320, height: 180, preserveAspectRatio: 'none' });
  });

  it('resizes when the layout changes and ignores identical layouts', () => {
    mount(<GradientSurface colors={['#000000', '#FFFFFF']} />);
    layout(100, 100);
    const first = svg()[0];
    layout(100, 100);
    expect(svg()[0]).toBe(first);
    layout(200, 120);
    expect(svg()[0].props).toMatchObject({ width: 200, height: 120 });
  });

  it('spreads two colours at 0% and 100% diagonally', () => {
    mount(<GradientSurface colors={['#111111', '#222222']} />);
    layout(10, 10);
    expect(stops().map(s => [s.props.offset, s.props.stopColor, s.props.stopOpacity])).toEqual([
      ['0%', '#111111', 1],
      ['100%', '#222222', 1],
    ]);
    expect(linear().props).toMatchObject({ x2: '100%', y2: '100%' });
  });

  it('spreads three colours at 0/50/100% and can run vertically', () => {
    mount(<GradientSurface colors={['#111111', '#222222', '#333333']} direction="vertical" />);
    layout(10, 10);
    expect(stops().map(s => s.props.offset)).toEqual(['0%', '50%', '100%']);
    expect(linear().props).toMatchObject({ x2: '0%', y2: '100%' });
  });

  it('splits rgba alpha into a stop opacity', () => {
    mount(<GradientSurface colors={['rgba(10, 20, 30, 0.4)', 'rgba(1,2,3,1)']} />);
    layout(10, 10);
    expect(stops().map(s => [s.props.stopColor, s.props.stopOpacity])).toEqual([
      ['rgb(10, 20, 30)', 0.4],
      ['rgb(1, 2, 3)', 1],
    ]);
  });

  it('leaves rgb and named colours as they are', () => {
    mount(<GradientSurface colors={['rgb(1, 2, 3)', 'red']} />);
    layout(10, 10);
    expect(stops().map(s => [s.props.stopColor, s.props.stopOpacity])).toEqual([
      ['rgb(1, 2, 3)', 1],
      ['red', 1],
    ]);
  });

  it('fills the background rect from the linear gradient id', () => {
    mount(<GradientSurface colors={['#000000', '#FFFFFF']} />);
    layout(10, 10);
    const id = linear().props.id as string;
    expect(id).toMatch(/^bg[a-zA-Z0-9]+$/);
    const rect = byProp(p => p.width === '100' && p.height === '100')[0];
    expect(rect.props.fill).toBe(`url(#${id})`);
  });

  it('draws a radial glow per entry with default and custom opacity', () => {
    mount(
      <GradientSurface
        colors={['#000000', '#FFFFFF']}
        glows={[
          { x: 20, y: 30, radius: 40, color: '#FF0000' },
          { x: 70, y: 80, radius: 25, color: '#00FF00', opacity: 0.2 },
        ]}
      />,
    );
    layout(10, 10);
    const drawn = circles();
    expect(drawn.map(c => [c.props.cx, c.props.cy, c.props.r])).toEqual([
      [20, 30, 40],
      [70, 80, 25],
    ]);
    const bgId = (linear().props.id as string).slice(2);
    expect(drawn.map(c => c.props.fill)).toEqual([`url(#glow${bgId}0)`, `url(#glow${bgId}1)`]);
    const glowStops = stops().filter(s => s.props.stopColor === '#FF0000' || s.props.stopColor === '#00FF00');
    expect(glowStops.map(s => [s.props.offset, s.props.stopOpacity])).toEqual([
      ['0%', 0.55],
      ['100%', 0],
      ['0%', 0.2],
      ['100%', 0],
    ]);
  });

  it('has no glows by default', () => {
    mount(<GradientSurface colors={['#000000', '#FFFFFF']} />);
    layout(10, 10);
    expect(circles()).toHaveLength(0);
  });

  it('gives each instance a unique gradient id', () => {
    mount(
      <View>
        <GradientSurface colors={['#000000', '#FFFFFF']} />
        <GradientSurface colors={['#000000', '#FFFFFF']} />
      </View>,
    );
    act(() => {
      views()
        .filter(node => node.props.pointerEvents === 'none')
        .forEach(node => node.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 5, height: 5 } } }));
    });
    const ids = byProp(p => p.x1 === '0%' && p.y1 === '0%').map(node => node.props.id);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
  });
});
