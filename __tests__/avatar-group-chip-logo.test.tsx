import i18n from '@/i18n';
import React from 'react';
import { Animated, PanResponder, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppAvatarGroup } from '@/components/common/AppAvatar';
import { AVATAR_SIZE_MAP } from '@/components/common/AppAvatar/styles';
import { AppChip } from '@/components/common/AppChip';
import { CHIP_FONT_SIZES, CHIP_HEIGHTS } from '@/components/common/AppChip/styles';
import { AppLogo } from '@/components/common/AppLogo';
import { styles as logoStyles } from '@/components/common/AppLogo/styles';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { GestureCard } from '@/components/common/GestureCard';
import { AccentPalettes, Colors } from '@/constants/colors';
import { AppConfig } from '@/constants/config';
import { readableAccentColor } from '@/utils/colorContrast';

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
beforeEach(() => {
  (['light', 'success'] as const).forEach(name => jest.spyOn(haptics, name).mockImplementation(() => undefined));
  useAppStore.setState({ themeMode: 'light', themeStyle: 'liquid', globalContrast: 'normal', globalShadow: 'none', reduceMotion: false, accentColor: 'blue' } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  useAppStore.setState({ themeMode: 'dark', themeStyle: 'liquid', globalContrast: 'normal', globalShadow: 'none', reduceMotion: false, accentColor: 'blue' } as never);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const listed = (node: Node, piece: object) => ([] as unknown[]).concat(node.props.style).flat(5).includes(piece);
const textOf = (node: Node) => ([] as unknown[]).concat(node.props.children).join('');
const texts = () => view.root.findAllByType(Text).map(textOf);
const textNode = (value: string) => view.root.findAllByType(Text).find(node => textOf(node) === value)!;
const lightTheme = { ...Colors.light, ...AccentPalettes.blue.light };

/* ------------------------------------------------------------------ */
describe('AppAvatarGroup', () => {
  const people = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `Person ${String.fromCharCode(65 + i)}` }));
  const avatars = () => view.root.findAll(node => node.props.contrast !== undefined && 'source' in node.props && 'name' in node.props, { deep: false });
  const layers = () => avatars().map(node => node.parent!);
  const more = () => view.root.findAllByType(TouchableOpacity).find(node => node.findAllByType(Text).some(t => textOf(t).startsWith('+')));

  it('shows every avatar and no overflow chip when under the max', () => {
    mount(<AppAvatarGroup items={people(3)} />);
    expect(avatars()).toHaveLength(3);
    expect(more()).toBeUndefined();
  });

  it('shows exactly max avatars without an overflow chip', () => {
    mount(<AppAvatarGroup items={people(4)} />);
    expect(avatars()).toHaveLength(4);
    expect(more()).toBeUndefined();
  });

  it('caps at four avatars by default and counts the rest', () => {
    mount(<AppAvatarGroup items={people(7)} />);
    expect(avatars()).toHaveLength(4);
    expect(texts()).toContain('+3');
  });

  it('respects a custom max', () => {
    mount(<AppAvatarGroup items={people(5)} max={2} />);
    expect(avatars().map(node => node.props.name)).toEqual(['Person A', 'Person B']);
    expect(texts()).toContain('+3');
  });

  it('renders nothing but the row for an empty list', () => {
    mount(<AppAvatarGroup items={[]} />);
    expect(avatars()).toHaveLength(0);
    expect(more()).toBeUndefined();
  });

  it('overlaps avatars with the default spacing and stacks earlier ones on top', () => {
    mount(<AppAvatarGroup items={people(3)} />);
    expect(layers().map(node => flat(node.props.style))).toEqual([
      { marginLeft: 0, zIndex: 3 },
      { marginLeft: -10, zIndex: 2 },
      { marginLeft: -10, zIndex: 1 },
    ]);
  });

  it('uses a custom spacing for avatars and the overflow chip', () => {
    mount(<AppAvatarGroup items={people(3)} max={2} spacing={4} />);
    expect(flat(layers()[1].props.style).marginLeft).toBe(4);
    expect(flat(more()!.props.style).marginLeft).toBe(4);
  });

  it('passes source, name, size and contrast to each avatar', () => {
    mount(<AppAvatarGroup items={[{ source: 'https://x/a.png', name: 'Ann' }]} size="lg" contrast="high" />);
    expect(avatars()[0].props).toMatchObject({ source: 'https://x/a.png', name: 'Ann', size: 'lg', contrast: 'high' });
  });

  it('inherits the global contrast', () => {
    useAppStore.setState({ globalContrast: 'subtle' } as never);
    mount(<AppAvatarGroup items={people(1)} />);
    expect(avatars()[0].props.contrast).toBe('subtle');
  });

  it.each([
    ['sm', AVATAR_SIZE_MAP.sm],
    ['xl', AVATAR_SIZE_MAP.xl],
    [30, 30],
  ] as const)('sizes the overflow chip for size %s', (size, px) => {
    mount(<AppAvatarGroup items={people(3)} max={1} size={size} />);
    expect(flat(more()!.props.style)).toMatchObject({ width: px, height: px, borderRadius: px / 2 });
    expect(flat(textNode('+2').props.style).fontSize).toBe(Math.max(10, Math.round(px * 0.32)));
  });

  it.each([
    ['light', '#E2E8F0', 1],
    ['dark', '#334155', 1],
  ] as const)('colours the overflow chip in %s mode', (themeMode, bg, border) => {
    useAppStore.setState({ themeMode } as never);
    mount(<AppAvatarGroup items={people(2)} max={1} />);
    expect(flat(more()!.props.style)).toMatchObject({ backgroundColor: bg, borderWidth: border });
  });

  it('thickens the overflow border in high contrast', () => {
    mount(<AppAvatarGroup items={people(2)} max={1} contrast="high" />);
    expect(flat(more()!.props.style)).toMatchObject({ borderWidth: 2, borderColor: 'rgba(0, 0, 0, 0.35)' });
  });

  it('disables the overflow chip without onMorePress', () => {
    mount(<AppAvatarGroup items={people(3)} max={1} />);
    const chip = more()!;
    expect(chip.props.disabled).toBe(true);
    expect(chip.props.activeOpacity).toBe(1);
    act(() => {
      chip.props.onPress();
    });
    expect(haptics.light).not.toHaveBeenCalled();
  });

  it('calls onMorePress with a haptic', () => {
    const onMorePress = jest.fn();
    mount(<AppAvatarGroup items={people(3)} max={1} onMorePress={onMorePress} />);
    const chip = more()!;
    expect(chip.props.disabled).toBe(false);
    expect(chip.props.activeOpacity).toBe(0.75);
    act(() => {
      chip.props.onPress();
    });
    expect(onMorePress).toHaveBeenCalledTimes(1);
    expect(haptics.light).toHaveBeenCalledTimes(1);
  });

  it('falls back to the index as key and merges a row style', () => {
    mount(<AppAvatarGroup items={[{ name: 'A' }, { name: 'B' }]} style={{ marginTop: 5 }} />);
    const row = view.root.findAllByType(View)[0];
    expect(flat(row.props.style)).toMatchObject({ flexDirection: 'row', marginTop: 5 });
    expect(avatars()).toHaveLength(2);
  });
});

/* ------------------------------------------------------------------ */
describe('AppChip', () => {
  const container = () => view.root.findAllByType(View).find(node => flat(node.props.style).gap === 6 && flat(node.props.style).height !== undefined)!;
  const label = (value = 'Tag') => flat(textNode(value).props.style);
  const removeBtn = () => view.root.findAll(node => typeof node.props.accessibilityLabel === 'string' && node.props.accessibilityLabel === i18n.t('common.removeItem', { label: node.props.accessibilityLabel.split(' ').slice(1).join(' ') }) && typeof node.props.onPress === 'function', { deep: false })[0];
  const mainBtn = () => view.root.findAll(node => node.props.accessibilityRole === 'button' && typeof node.props.onPressIn === 'function', { deep: false })[0];
  const xIcon = () => view.root.findAll(node => node.props.strokeWidth === 2.4, { deep: false })[0];

  it('renders a static chip without onPress', () => {
    mount(<AppChip label="Tag" />);
    expect(texts()).toEqual(['Tag']);
    expect(view.root.findAllByType(TouchableOpacity)).toHaveLength(0);
    expect(view.root.findAllByType(Animated.View)).toHaveLength(0);
  });

  it.each(['sm', 'md', 'lg'] as const)('sizes the %s chip', size => {
    mount(<AppChip label="Tag" size={size} />);
    const style = flat(container().props.style);
    expect(style).toMatchObject({ height: CHIP_HEIGHTS[size], borderRadius: CHIP_HEIGHTS[size] / 2, paddingHorizontal: size === 'sm' ? 10 : 14 });
    expect(label().fontSize).toBe(CHIP_FONT_SIZES[size]);
  });

  it.each([
    ['light', 'normal', '#EDF2F7', 'rgba(0, 0, 0, 0.14)', 1],
    ['light', 'high', '#E2E8F0', 'rgba(0, 0, 0, 0.30)', 1.5],
    ['dark', 'normal', '#1E2433', 'rgba(255, 255, 255, 0.18)', 1],
    ['dark', 'high', '#2A3447', 'rgba(255, 255, 255, 0.35)', 1.5],
  ] as const)('filled chip in %s/%s contrast', (themeMode, contrast, bg, border, width) => {
    useAppStore.setState({ themeMode } as never);
    mount(<AppChip label="Tag" contrast={contrast} />);
    expect(flat(container().props.style)).toMatchObject({ backgroundColor: bg, borderColor: border, borderWidth: width });
    expect(label().fontWeight).toBe('500');
  });

  it.each([
    ['light', 'normal', '#FFFFFF', 'rgba(0, 0, 0, 0.20)'],
    ['light', 'high', '#FFFFFF', 'rgba(0, 0, 0, 0.40)'],
    ['dark', 'normal', 'rgba(255, 255, 255, 0.04)', 'rgba(255, 255, 255, 0.25)'],
    ['dark', 'high', 'rgba(255, 255, 255, 0.04)', 'rgba(255, 255, 255, 0.50)'],
  ] as const)('outline chip in %s/%s contrast', (themeMode, contrast, bg, border) => {
    useAppStore.setState({ themeMode } as never);
    mount(<AppChip label="Tag" variant="outline" contrast={contrast} />);
    expect(flat(container().props.style)).toMatchObject({ backgroundColor: bg, borderColor: border });
  });

  it.each([
    ['light', 'rgba(255, 255, 255, 0.75)', 'rgba(255, 255, 255, 0.90)'],
    ['dark', 'rgba(30, 41, 59, 0.65)', 'rgba(255, 255, 255, 0.24)'],
  ] as const)('glass chip in %s mode', (themeMode, bg, border) => {
    useAppStore.setState({ themeMode } as never);
    mount(<AppChip label="Tag" variant="glass" />);
    expect(flat(container().props.style)).toMatchObject({ backgroundColor: bg, borderColor: border });
  });

  it('highlights a selected chip with the accent colour', () => {
    mount(<AppChip label="Tag" selected variant="outline" />);
    expect(flat(container().props.style)).toMatchObject({
      backgroundColor: `${lightTheme.primary}18`,
      borderColor: lightTheme.primary,
      borderWidth: 1.5,
    });
    expect(label()).toMatchObject({ fontWeight: '700', color: readableAccentColor(lightTheme as never) });
  });

  it('uses a stronger tint and border for a selected chip in dark high contrast', () => {
    useAppStore.setState({ themeMode: 'dark' } as never);
    mount(<AppChip label="Tag" selected contrast="high" />);
    const style = flat(container().props.style);
    expect(style.borderWidth).toBe(2);
    expect(style.backgroundColor.endsWith('25')).toBe(true);
  });

  it('follows the global contrast', () => {
    useAppStore.setState({ globalContrast: 'high' } as never);
    mount(<AppChip label="Tag" />);
    expect(flat(container().props.style).borderWidth).toBe(1.5);
  });

  it('applies a custom border radius, style and label style', () => {
    mount(<AppChip label="Tag" borderRadius={3} style={{ marginRight: 4 }} labelStyle={{ letterSpacing: 2 }} />);
    expect(flat(container().props.style)).toMatchObject({ borderRadius: 3, marginRight: 4 });
    expect(label().letterSpacing).toBe(2);
  });

  it('dims a disabled chip', () => {
    mount(<AppChip label="Tag" disabled />);
    expect(flat(container().props.style).opacity).toBe(0.45);
  });

  it('renders an icon before the label', () => {
    mount(<AppChip label="Tag" icon={<Text>ICON</Text>} />);
    expect(texts()).toEqual(['ICON', 'Tag']);
  });

  it.each([
    ['none', false, undefined],
    ['sm', false, 0.08],
    ['lg', true, 0.25],
  ] as const)('applies shadow %s (dark=%s)', (shadow, dark, opacity) => {
    useAppStore.setState({ themeMode: dark ? 'dark' : 'light' } as never);
    mount(<AppChip label="Tag" shadow={shadow} />);
    const style = flat(container().props.style);
    expect(style.shadowOpacity).toBe(opacity);
    if (opacity !== undefined) expect(style.elevation).toBe(2);
  });

  it('inherits the global shadow', () => {
    useAppStore.setState({ globalShadow: 'md' } as never);
    mount(<AppChip label="Tag" />);
    expect(flat(container().props.style).shadowRadius).toBe(4);
  });

  describe('pressable', () => {
    it('wraps in a button with accessibility state and fires onPress', () => {
      const onPress = jest.fn();
      mount(<AppChip label="Tag" selected onPress={onPress} />);
      const btn = mainBtn();
      expect(btn.props.accessibilityState).toEqual({ selected: true, disabled: false });
      expect(btn.props.accessibilityLabel).toBe('Tag');
      act(() => {
        btn.props.onPress();
      });
      expect(onPress).toHaveBeenCalledTimes(1);
      expect(haptics.light).toHaveBeenCalledTimes(1);
    });

    it('prefers an explicit accessibility label', () => {
      mount(<AppChip label="Tag" onPress={jest.fn()} accessibilityLabel="Filter by tag" />);
      expect(mainBtn().props.accessibilityLabel).toBe('Filter by tag');
    });

    it('ignores presses while disabled', () => {
      const onPress = jest.fn();
      mount(<AppChip label="Tag" disabled onPress={onPress} />);
      const btn = mainBtn();
      expect(btn.props.disabled).toBe(true);
      act(() => {
        btn.props.onPress();
      });
      expect(onPress).not.toHaveBeenCalled();
      expect(haptics.light).not.toHaveBeenCalled();
    });

    it('springs in and out', () => {
      const spy = jest.spyOn(Animated, 'spring');
      mount(<AppChip label="Tag" onPress={jest.fn()} />);
      act(() => {
        mainBtn().props.onPressIn();
      });
      act(() => {
        mainBtn().props.onPressOut();
      });
      expect(spy.mock.calls.map(call => (call[1] as { toValue: number }).toValue)).toEqual([0.96, 1]);
    });

    it('does not spring with reduce motion', () => {
      useAppStore.setState({ reduceMotion: true } as never);
      const spy = jest.spyOn(Animated, 'spring');
      mount(<AppChip label="Tag" onPress={jest.fn()} />);
      act(() => {
        mainBtn().props.onPressIn();
        mainBtn().props.onPressOut();
      });
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe('remove button', () => {
    it('is absent without onRemove', () => {
      mount(<AppChip label="Tag" />);
      expect(removeBtn()).toBeUndefined();
    });

    it('removes with a haptic', () => {
      const onRemove = jest.fn();
      mount(<AppChip label="Tag" onRemove={onRemove} />);
      const btn = removeBtn();
      expect(btn.props.accessibilityLabel).toBe(i18n.t('common.removeItem', { label: 'Tag' }));
      expect(btn.props.hitSlop).toEqual({ top: 8, bottom: 8, left: 8, right: 8 });
      act(() => {
        btn.props.onPress();
      });
      expect(onRemove).toHaveBeenCalledTimes(1);
      expect(haptics.light).toHaveBeenCalledTimes(1);
    });

    it('does nothing while disabled', () => {
      const onRemove = jest.fn();
      mount(<AppChip label="Tag" disabled onRemove={onRemove} />);
      act(() => {
        removeBtn().props.onPress();
      });
      expect(onRemove).not.toHaveBeenCalled();
    });

    it.each([
      ['sm', false, 12, 'textSecondary'],
      ['md', true, 14, 'primary'],
    ] as const)('sizes and colours the X for %s (selected=%s)', (size, selected, iconSize, colorKey) => {
      mount(<AppChip label="Tag" size={size} selected={selected} onRemove={jest.fn()} />);
      expect(xIcon().props.size).toBe(iconSize);
      expect(xIcon().props.color).toBe(lightTheme[colorKey]);
    });
  });
});

/* ------------------------------------------------------------------ */
describe('AppLogo', () => {
  const iconBox = () => view.root.findAllByType(View).find(node => listed(node, logoStyles.iconWrapper))!;
  const svgRoot = () => view.root.findAll(node => node.props.viewBox === '0 0 24 24', { deep: false })[0];
  const root = () => view.root.findAllByType(View)[0];

  it.each([
    ['sm', 32],
    ['md', 48],
    ['lg', 64],
    ['xl', 88],
    [100, 100],
    ['weird', 48],
  ] as const)('sizes the %s logo to %dpx', (size, px) => {
    mount(<AppLogo size={size as never} />);
    expect(flat(iconBox().props.style)).toMatchObject({ width: px, height: px, borderRadius: px * 0.28 });
    expect(svgRoot().props).toMatchObject({ width: px * 0.65, height: px * 0.65 });
  });

  it('tints the icon box with the light primary and the gradient with the accent', () => {
    mount(<AppLogo />);
    expect(flat(iconBox().props.style).backgroundColor).toBe(AccentPalettes.blue.light.primaryLight);
    const stops = view.root.findAll(node => node.props.stopColor !== undefined, { deep: false });
    expect(stops.map(s => s.props.stopColor)).toEqual([AccentPalettes.blue.light.primary, '#8B5CF6']);
  });

  it('follows the accent colour and dark mode', () => {
    useAppStore.setState({ accentColor: 'emerald', themeMode: 'dark' } as never);
    mount(<AppLogo />);
    const stops = view.root.findAll(node => node.props.stopColor !== undefined, { deep: false });
    expect(stops[0].props.stopColor).toBe(AccentPalettes.emerald.dark.primary);
    expect(flat(iconBox().props.style).backgroundColor).toBe(AccentPalettes.emerald.dark.primaryLight);
  });

  it('hides the brand text by default', () => {
    mount(<AppLogo />);
    expect(texts()).toEqual([]);
  });

  it('shows the app name and version', () => {
    mount(<AppLogo showText />);
    expect(texts()).toEqual([AppConfig.APP_DISPLAY_NAME, `v${AppConfig.VERSION}`]);
  });

  it.each([
    ['md', 'title'],
    ['lg', 'title'],
    ['sm', 'subtitle'],
    [40, 'subtitle'],
  ] as const)('uses the %s title variant %s', (size, variant) => {
    mount(<AppLogo showText size={size} />);
    const title = view.root.findAll(node => node.props.children === AppConfig.APP_DISPLAY_NAME && node.props.variant !== undefined, { deep: false })[0];
    expect(title.props.variant).toBe(variant);
  });

  it('lays out horizontally by default', () => {
    mount(<AppLogo showText />);
    expect(flat(root().props.style).flexDirection).toBe('row');
    expect(listed(root(), logoStyles.vertical)).toBe(false);
  });

  it('stacks vertically and centres the text', () => {
    mount(<AppLogo showText orientation="vertical" style={{ padding: 3 }} />);
    expect(flat(root().props.style)).toMatchObject({ flexDirection: 'column', padding: 3 });
    const textBox = view.root.findAllByType(View).find(node => listed(node, logoStyles.textContainer))!;
    expect(listed(textBox, logoStyles.verticalText)).toBe(true);
  });
});

/* ------------------------------------------------------------------ */
describe('ErrorBoundary', () => {
  const Boom = ({ fail }: { fail: boolean }) => {
    if (fail) throw new Error('kaboom');
    return <Text>Safe child</Text>;
  };
  const retry = () => view.root.findAll(node => node.props.title === i18n.t('common.retry') && typeof node.props.onPress === 'function', { deep: false })[0];

  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('renders children when nothing throws', () => {
    mount(<ErrorBoundary><Boom fail={false} /></ErrorBoundary>);
    expect(texts()).toEqual(['Safe child']);
  });

  it('shows the default fallback with the error message', () => {
    mount(<ErrorBoundary><Boom fail /></ErrorBoundary>);
    expect(texts()).toEqual(expect.arrayContaining([i18n.t('common.crashTitle'), 'kaboom']));
    expect(retry()).toBeDefined();
  });

  it('uses a generic message for an error without a message', () => {
    const Silent = () => {
      throw new Error('');
    };
    mount(<ErrorBoundary><Silent /></ErrorBoundary>);
    expect(texts()).toContain('Ứng dụng gặp sự cố không mong muốn trong quá trình kết xuất giao diện.');
  });

  it('renders a custom fallback instead', () => {
    mount(<ErrorBoundary fallback={<Text>Custom oops</Text>}><Boom fail /></ErrorBoundary>);
    expect(texts()).toEqual(['Custom oops']);
    expect(retry()).toBeUndefined();
  });

  it('reports the error and component stack to onError', () => {
    const onError = jest.fn();
    mount(<ErrorBoundary onError={onError}><Boom fail /></ErrorBoundary>);
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0][0].message).toBe('kaboom');
    expect(typeof onError.mock.calls[0][1].componentStack).toBe('string');
  });

  it('resets and re-renders children after the problem is fixed', () => {
    let fail = true;
    const Flaky = () => <Boom fail={fail} />;
    mount(<ErrorBoundary><Flaky /></ErrorBoundary>);
    expect(texts()).toContain('kaboom');
    fail = false;
    act(() => {
      retry().props.onPress();
    });
    expect(texts()).toEqual(['Safe child']);
  });

  it('falls back again if the child still throws after reset', () => {
    const onError = jest.fn();
    mount(<ErrorBoundary onError={onError}><Boom fail /></ErrorBoundary>);
    act(() => {
      retry().props.onPress();
    });
    expect(texts()).toContain('kaboom');
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['light', '#F1F5F9'],
    ['dark', '#0B0F19'],
  ] as const)('paints the fallback screen for %s mode', (themeMode, bg) => {
    useAppStore.setState({ themeMode } as never);
    mount(<ErrorBoundary><Boom fail /></ErrorBoundary>);
    expect(view.root.findAllByType(View).some(node => flat(node.props.style).backgroundColor === bg)).toBe(true);
    const title = flat(textNode(i18n.t('common.crashTitle')).props.style);
    expect(title.color).toBe(themeMode === 'light' ? Colors.light.text : Colors.dark.text);
  });
});

/* ------------------------------------------------------------------ */
describe('GestureCard', () => {
  type Config = Parameters<typeof PanResponder.create>[0];
  let configs: Config[];
  beforeEach(() => {
    configs = [];
    const create = PanResponder.create;
    jest.spyOn(PanResponder, 'create').mockImplementation(options => {
      configs.push(options);
      return create(options);
    });
  });
  const card = (props: Partial<React.ComponentProps<typeof GestureCard>> = {}) =>
    mount(<GestureCard title="Gestures" description="Try me" {...props} />);
  const pad = () => view.root.findByType(TouchableWithoutFeedback);
  const padView = () => pad().findAllByType(View)[0];
  const hints = () => ['swipeLeft', 'doubleTap', 'swipeRight'].map(key => i18n.t(`common.gestureCard.${key}`)).map(value => textNode(value).parent!.parent!);
  const appCard = () => view.root.findAll(node => node.props.size !== undefined && node.props.contrast !== undefined && node.props.style !== undefined && node.props.children !== undefined, { deep: false })[0];
  const release = (dx: number, dy = 0) =>
    act(() => {
      configs[0].onPanResponderRelease!({} as never, { dx, dy } as never);
    });

  it('renders title, description, subtitle and three hints', () => {
    card();
    expect(texts()).toEqual(expect.arrayContaining(['Gestures', 'Try me', i18n.t('common.gestureCard.subtitle'), i18n.t('common.gestureCard.swipeLeft'), i18n.t('common.gestureCard.doubleTap'), i18n.t('common.gestureCard.swipeRight')]));
  });

  it('passes size, contrast and radius to the card', () => {
    card({ size: 'lg', contrast: 'high', borderRadius: 7 });
    expect(appCard().props).toMatchObject({ size: 'lg', contrast: 'high', borderRadius: 7 });
  });

  it('defaults to a medium card with the global contrast', () => {
    useAppStore.setState({ globalContrast: 'subtle' } as never);
    card();
    expect(appCard().props).toMatchObject({ size: 'md', contrast: 'subtle' });
  });

  it.each([
    ['liquid', 'light', 'rgba(255, 255, 255, 0.65)', 'rgba(255, 255, 255, 0.8)'],
    ['liquid', 'dark', 'rgba(30, 41, 59, 0.55)', 'rgba(0, 0, 0, 0.3)'],
    ['default', 'light', '#F8FAFC', '#FFFFFF'],
    ['default', 'dark', '#1E293B', 'rgba(255, 255, 255, 0.08)'],
  ] as const)('paints the pad for %s / %s', (themeStyle, themeMode, padBg, hintBg) => {
    useAppStore.setState({ themeStyle, themeMode } as never);
    card();
    expect(flat(padView().props.style).backgroundColor).toBe(padBg);
    hints().forEach(hint => expect(flat(hint.props.style).backgroundColor).toBe(hintBg));
  });

  it('colours the description with the accent', () => {
    card();
    expect(flat(textNode('Try me').props.style).color).toBe(AccentPalettes.blue.light.primary);
  });

  it('spreads pan handlers onto the pad', () => {
    card();
    expect(typeof padView().props.onResponderRelease).toBe('function');
    expect(typeof padView().props.onStartShouldSetResponder).toBe('function');
  });

  it('calls onSwipeLeft and onSwipeRight from the pad', () => {
    const onSwipeLeft = jest.fn();
    const onSwipeRight = jest.fn();
    card({ onSwipeLeft, onSwipeRight });
    release(-80);
    release(80);
    expect(onSwipeLeft).toHaveBeenCalledTimes(1);
    expect(onSwipeRight).toHaveBeenCalledTimes(1);
  });

  it('ignores short swipes', () => {
    const onSwipeLeft = jest.fn();
    card({ onSwipeLeft });
    release(-20);
    expect(onSwipeLeft).not.toHaveBeenCalled();
  });

  describe('double tap', () => {
    let now = 1000;
    beforeEach(() => {
      now = 1000;
      jest.spyOn(Date, 'now').mockImplementation(() => now);
    });
    const tap = () =>
      act(() => {
        pad().props.onPress();
      });

    it('fires onDoubleTap for two quick taps', () => {
      const onDoubleTap = jest.fn();
      card({ onDoubleTap });
      tap();
      now += 100;
      tap();
      expect(onDoubleTap).toHaveBeenCalledTimes(1);
      expect(haptics.success).toHaveBeenCalledTimes(1);
    });

    it('does not fire for slow taps', () => {
      const onDoubleTap = jest.fn();
      card({ onDoubleTap });
      tap();
      now += 500;
      tap();
      expect(onDoubleTap).not.toHaveBeenCalled();
    });

    it('is safe without an onDoubleTap handler', () => {
      card();
      tap();
      now += 50;
      expect(() => tap()).not.toThrow();
      expect(haptics.success).toHaveBeenCalledTimes(1);
    });
  });
});

describe('translated common texts', () => {
  afterAll(async () => {
    await i18n.changeLanguage('vi');
  });

  it.each(['en', 'vi'])('has every shared label in %s', async language => {
    await i18n.changeLanguage(language);
    ['common.close', 'common.retry', 'common.crashTitle', 'common.crashMessage', 'common.gestureCard.subtitle', 'common.gestureCard.swipeLeft', 'common.gestureCard.doubleTap', 'common.gestureCard.swipeRight'].forEach(key => {
      expect(i18n.exists(key)).toBe(true);
      expect(i18n.t(key)).not.toBe(key);
    });
    expect(i18n.t('common.removeItem', { label: 'Tag' })).toContain('Tag');
  });

  it('writes the English labels in English', async () => {
    await i18n.changeLanguage('en');
    expect(i18n.t('common.gestureCard.doubleTap')).toBe('⚡ Double tap');
    expect(i18n.t('common.removeItem', { label: 'Tag' })).toBe('Remove Tag');
    expect(i18n.t('common.crashTitle')).toBe('Something went wrong');
  });
});
