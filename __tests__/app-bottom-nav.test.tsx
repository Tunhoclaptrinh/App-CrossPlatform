import React from 'react';
import { Animated, LayoutAnimation, Text, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppBottomNav } from '@/components/common/AppBottomNav';
import { styles } from '@/components/common/AppBottomNav/styles';
import { BottomNavCenterFabComponent, BottomNavItemComponent } from '@/components/common/AppBottomNav/components';
import type { AppBottomNavProps, BottomNavItem } from '@/components/common/AppBottomNav/types';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 44, bottom: 30, left: 0, right: 0 }),
}));

const ITEMS: BottomNavItem[] = ['home', 'search', 'inbox', 'profile'].map(key => ({ key, label: key, icon: <View /> }));

let view: TestRenderer.ReactTestRenderer;
const render = (props: Partial<AppBottomNavProps> = {}) => {
  const all: AppBottomNavProps = { items: ITEMS, activeKey: 'home', onChange: jest.fn(), ...props };
  act(() => {
    view = TestRenderer.create(<AppBottomNav {...all} />);
  });
  return { ...all, onChange: all.onChange as jest.Mock, update: (next: Partial<AppBottomNavProps>) => act(() => view.update(<AppBottomNav {...all} {...next} />)) };
};
afterEach(() => {
  act(() => view?.unmount());
  useAppStore.setState({ reduceMotion: false, globalContrast: 'normal' });
  jest.restoreAllMocks();
});
beforeEach(() => {
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'medium').mockImplementation(() => undefined);
  useAppStore.setState({ reduceMotion: false, globalContrast: 'normal' });
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const listed = (node: TestRenderer.ReactTestInstance, piece: object) => ([] as unknown[]).concat(node.props.style).flat(4).includes(piece);
// Memoized children: match on props instead of type.
const items = () => view.root.findAll(node => node.props.item && node.props.onLayout && 'isActive' in node.props, { deep: false });
const itemKeys = () => items().map(node => node.props.item.key);
const fab = () => view.root.findAll(node => 'primaryColor' in node.props && 'navPlacement' in node.props, { deep: false })[0];
const order = () =>
  view.root
    .findAll(node => (node.props.item && node.props.onLayout && 'isActive' in node.props) || ('primaryColor' in node.props && 'navPlacement' in node.props), { deep: false })
    .map(node => (node.props.item ? node.props.item.key : 'fab'));
const bar = () => view.root.findAllByType(View).find(node => listed(node, styles.container))!;
const slider = () => view.root.findAllByType(Animated.View).find(node => listed(node, styles.slidingIndicatorPill));
const measure = (key: string, x: number, width: number) =>
  act(() => {
    items().find(node => node.props.item.key === key)!.props.onLayout({ nativeEvent: { layout: { x, y: 0, width, height: 50 } } });
  });

describe('AppBottomNav', () => {
  it('uses the memoized item and fab components', () => {
    expect(BottomNavItemComponent).toBeDefined();
    expect(BottomNavCenterFabComponent).toBeDefined();
  });

  describe('items', () => {
    it('renders each item and marks the active one', () => {
      render({ activeKey: 'inbox' });
      expect(itemKeys()).toEqual(['home', 'search', 'inbox', 'profile']);
      expect(items().map(node => node.props.isActive)).toEqual([false, false, true, false]);
    });

    it('reports a press with a layout animation', () => {
      const configure = jest.spyOn(LayoutAnimation, 'configureNext').mockImplementation(() => undefined);
      const { onChange } = render();
      act(() => items()[2].props.onPress());
      expect(onChange).toHaveBeenCalledWith('inbox');
      expect(configure).toHaveBeenCalled();
    });

    it('skips the layout animation when motion is reduced', () => {
      useAppStore.setState({ reduceMotion: true });
      const configure = jest.spyOn(LayoutAnimation, 'configureNext').mockImplementation(() => undefined);
      const { onChange } = render();
      act(() => items()[1].props.onPress());
      expect(onChange).toHaveBeenCalledWith('search');
      expect(configure).not.toHaveBeenCalled();
    });

    it('caps the number of items', () => {
      const many = Array.from({ length: 8 }, (_, i) => ({ key: `k${i}`, icon: <View /> }));
      render({ items: many });
      expect(items()).toHaveLength(6);
      act(() => view.unmount());
      render({ items: many, maxItems: 3, mode: 'menu' });
      expect(items()).toHaveLength(3);
    });

    it('tells each item how crowded the bar is', () => {
      render();
      items().forEach(node => expect(node.props.totalItems).toBe(4));
    });

    it('passes display options down', () => {
      render({ showLabels: false, itemLayout: 'horizontal', hapticFeedback: false, labelGap: 5 });
      expect(items()[0].props).toMatchObject({ showLabel: false, itemLayout: 'horizontal', hapticFeedback: false, labelGap: 5 });
    });

    it('uses custom active and inactive colors', () => {
      render({ activeColor: '#FF0000', inactiveColor: '#00FF00' });
      expect(items()[0].props).toMatchObject({ activeColor: '#FF0000', inactiveColor: '#00FF00' });
    });
  });

  describe('center button', () => {
    const centerFab = { icon: <View />, onPress: jest.fn() };

    it('splits the items around it', () => {
      render({ centerFab });
      expect(order()).toEqual(['home', 'search', 'fab', 'inbox', 'profile']);
    });

    it('puts the extra item on the left with an odd count', () => {
      render({ centerFab, items: ITEMS.slice(0, 3) });
      expect(order()).toEqual(['home', 'search', 'fab', 'inbox']);
    });

    it('passes its settings', () => {
      render({ centerFab, fabShape: 'squircle', fabPlacement: 'embedded', fabLiftOffset: 9, placement: 'top', activeColor: '#123456' });
      expect(fab().props).toMatchObject({ shape: 'squircle', placement: 'embedded', liftOffset: 9, navPlacement: 'top', primaryColor: '#123456', isFloating: false });
    });

    it('knows when the bar floats', () => {
      render({ centerFab, variant: 'floating-pill' });
      expect(fab().props.isFloating).toBe(true);
    });

    it('accepts a render function', () => {
      render({ renderCenterFab: () => <Text>Mic</Text> });
      expect(view.root.findAllByType(Text).map(node => node.props.children)).toContain('Mic');
    });

    it('is left out in menu mode', () => {
      render({ centerFab, mode: 'menu' });
      expect(fab()).toBeUndefined();
    });

    it('does not split a single item', () => {
      render({ centerFab, items: ITEMS.slice(0, 1) });
      expect(order()).toEqual(['home', 'fab']);
    });
  });

  describe('layout', () => {
    it('renders nothing when hidden', () => {
      render({ hidden: true });
      expect(view.toJSON()).toBeNull();
    });

    it.each([
      ['sm', 52],
      ['md', 60],
      ['lg', 68],
    ] as const)('adds the bottom inset to a %s standard bar', (size, height) => {
      render({ size });
      expect(flat(bar().props.style)).toMatchObject({ height: height + 30, paddingBottom: 30 });
    });

    it('uses the top inset when placed on top', () => {
      render({ placement: 'top' });
      expect(flat(bar().props.style)).toMatchObject({ height: 60 + 44, paddingTop: 44 });
    });

    it('ignores insets when safe area is off', () => {
      render({ safeArea: false });
      expect(flat(bar().props.style).height).toBe(60);
    });

    it('floats above the inset with at least 12 px', () => {
      render({ variant: 'floating-pill' });
      const wrapper = view.root.findAllByType(View).find(node => listed(node, styles.floatingWrapper))!;
      expect(flat(wrapper.props.style).paddingBottom).toBe(30);
      expect(flat(bar().props.style)).toMatchObject({ height: 62, borderRadius: 9999 });
      act(() => view.unmount());
      render({ variant: 'frosted-glass', safeArea: false });
      const bare = view.root.findAllByType(View).find(node => listed(node, styles.floatingWrapper))!;
      expect(flat(bare.props.style).paddingBottom).toBe(12);
    });

    it('lets a custom radius win', () => {
      render({ variant: 'floating-pill', borderRadius: 20 });
      expect(flat(bar().props.style).borderRadius).toBe(20);
    });

    it('applies a custom background', () => {
      render({ backgroundColor: '#101010', backgroundOpacity: 0.9 });
      expect(flat(bar().props.style)).toMatchObject({ backgroundColor: '#101010', opacity: 0.9 });
    });

    it.each([
      ['high', 'contrastHighLight'],
      ['subtle', 'contrastSubtle'],
    ] as const)('adds %s contrast', (contrast, key) => {
      render({ contrast });
      const dark = `${key.replace('Light', '')}Dark` as keyof typeof styles;
      expect(listed(bar(), styles[key]) || listed(bar(), styles[dark] as object)).toBe(true);
    });

    it('follows the global contrast', () => {
      useAppStore.setState({ globalContrast: 'high' });
      render();
      expect(listed(bar(), styles.contrastHighLight) || listed(bar(), styles.contrastHighDark)).toBe(true);
    });

    it('places extra content above a bottom bar and below a top bar', () => {
      const stack = (placement: 'top' | 'bottom') => {
        render({ placement, topContent: <Text>Now playing</Text> });
        const result = view.root
          .findAll(node => (node.type === View && listed(node, styles.container)) || (node.type === Text && node.props.children === 'Now playing'))
          .map(node => (node.type === Text ? 'content' : 'bar'));
        act(() => view.unmount());
        return result;
      };
      expect(stack('bottom')).toEqual(['content', 'bar']);
      expect(stack('top')).toEqual(['bar', 'content']);
      render();
    });
  });

  describe('sliding pill', () => {
    it('appears once the active item is measured', () => {
      render({ indicatorStyle: 'pill' });
      expect(slider()).toBeUndefined();
      measure('home', 0, 90);
      expect(slider()).toBeDefined();
      expect(items()[0].props.hasSlidingIndicator).toBe(true);
    });

    it('ignores zero-width layouts', () => {
      render({ indicatorStyle: 'pill' });
      measure('home', 0, 0);
      expect(slider()).toBeUndefined();
    });

    it('insets itself and clears the safe area', () => {
      render({ indicatorStyle: 'pill' });
      measure('home', 0, 90);
      expect(flat(slider()!.props.style)).toMatchObject({ top: 3.5, bottom: 30 + 3.5, borderRadius: 14, borderWidth: 1 });
    });

    it('is fully round on a floating bar', () => {
      render({ indicatorStyle: 'pill', variant: 'floating-pill' });
      measure('home', 0, 90);
      expect(flat(slider()!.props.style)).toMatchObject({ bottom: 3.5, borderRadius: 9999 });
    });

    it('slides to the next item', () => {
      const spring = jest.spyOn(Animated, 'spring');
      const { update } = render({ indicatorStyle: 'pill' });
      measure('home', 0, 90);
      measure('search', 90, 90);
      update({ activeKey: 'search' });
      expect(spring).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 90 }));
    });

    it('jumps when motion is reduced', () => {
      useAppStore.setState({ reduceMotion: true });
      const spring = jest.spyOn(Animated, 'spring');
      const { update } = render({ indicatorStyle: 'pill' });
      measure('home', 0, 90);
      measure('search', 90, 80);
      update({ activeKey: 'search' });
      expect(spring).not.toHaveBeenCalled();
    });

    describe('border color', () => {
      const border = (props: Partial<AppBottomNavProps>) => {
        render({ indicatorStyle: 'pill', activeColor: '#3366FF', ...props });
        measure('home', 0, 90);
        return flat(slider()!.props.style);
      };

      it('defaults to the active color at 40%', () => {
        expect(border({}).borderColor).toBe('#3366FF66');
      });

      it('takes a custom opacity', () => {
        expect(border({ indicatorBorderOpacity: 1 }).borderColor).toBe('#3366FFff');
      });

      it('applies opacity to a custom hex color', () => {
        expect(border({ indicatorBorderColor: '#000000', indicatorBorderOpacity: 0.5 }).borderColor).toBe('#00000080');
      });

      it('keeps a custom non-hex color as is', () => {
        expect(border({ indicatorBorderColor: 'red', indicatorBorderOpacity: 0.5 }).borderColor).toBe('red');
      });

      it('falls back to a fixed alpha for a non-hex active color', () => {
        expect(border({ activeColor: '#36F' }).borderColor).toBe('#36F28');
      });

      it('is hidden when turned off', () => {
        expect(border({ indicatorBorderEnabled: false })).toMatchObject({ borderColor: 'transparent', borderWidth: 0 });
      });

      it('is hidden with a zero width', () => {
        expect(border({ indicatorBorderWidth: 0 }).borderWidth).toBe(0);
      });
    });
  });

  describe('custom replacement', () => {
    it('shows the custom content instead of the items', () => {
      render({ customBottomNav: <Text>Recording…</Text> });
      expect(items()).toHaveLength(0);
      expect(view.root.findAllByType(Text).map(node => node.props.children)).toContain('Recording…');
    });

    it('can be switched off by the parent', () => {
      render({ customBottomNav: <Text>Recording…</Text>, isCustomMode: false });
      expect(items()).toHaveLength(4);
    });

    it('also listens to customMode', () => {
      render({ customBottomNav: <Text>Recording…</Text>, customMode: false });
      expect(items()).toHaveLength(4);
    });

    it('needs content to replace anything', () => {
      render({ isCustomMode: true });
      expect(items()).toHaveLength(4);
    });

    it('gives a render function a way to close itself', () => {
      const onCustomModeChange = jest.fn();
      let helpers: any;
      render({
        isCustomMode: true,
        onCustomModeChange,
        renderCustomBottomNav: h => {
          helpers = h;
          return <Text>Custom</Text>;
        },
      });
      expect(helpers.insets.bottom).toBe(30);
      expect(typeof helpers.isDark).toBe('boolean');
      act(() => helpers.close());
      expect(onCustomModeChange).toHaveBeenCalledWith(false);
    });

    it('closing without a handler does nothing', () => {
      let helpers: any;
      render({
        renderCustomBottomNav: h => {
          helpers = h;
          return <Text>Custom</Text>;
        },
      });
      expect(() => act(() => helpers.close())).not.toThrow();
    });

    it('keeps the inset padding on a standard bar', () => {
      render({ customBottomNav: <Text>Custom</Text> });
      expect(flat(bar().props.style)).toMatchObject({ minHeight: 90, paddingBottom: 30 });
    });

    it('replaces the whole pill on a floating bar', () => {
      render({ customBottomNav: <Text>Custom</Text>, variant: 'floating-pill' });
      const pill = view.root.findAllByType(View).find(node => listed(node, styles.customContainer));
      expect(pill).toBeDefined();
    });

    it('can replace only the inside of a floating bar', () => {
      render({ customBottomNav: <Text>Custom</Text>, variant: 'floating-pill', replacementScope: 'inner' });
      expect(view.root.findAllByType(View).find(node => listed(node, styles.customContainer))).toBeUndefined();
      expect(flat(bar().props.style).minHeight).toBe(62);
    });
  });
});
