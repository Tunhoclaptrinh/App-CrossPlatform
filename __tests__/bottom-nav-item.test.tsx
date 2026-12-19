import React from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { styles } from '@/components/common/AppBottomNav/styles';
import { BottomNavBadge } from '@/components/common/AppBottomNav/components/BottomNavBadge';
import { BottomNavItemComponent as Item, type BottomNavItemProps } from '@/components/common/AppBottomNav/components/BottomNavItem';

const ACTIVE = '#2255FF';
const INACTIVE = '#888888';
const Icon = (props: { color?: string; size?: number }) => <View testID="nav-icon" {...props} />;

let view: TestRenderer.ReactTestRenderer;
const base = (props: Partial<BottomNavItemProps>): BottomNavItemProps => ({
  item: { key: 'home', label: 'Home', icon: <Icon /> },
  isActive: false,
  onPress: jest.fn(),
  activeColor: ACTIVE,
  inactiveColor: INACTIVE,
  ...props,
});
const render = (props: Partial<BottomNavItemProps> = {}) => {
  const all = base(props);
  act(() => {
    view = TestRenderer.create(<Item {...all} />);
  });
  return { ...all, update: (next: Partial<BottomNavItemProps>) => act(() => view.update(<Item {...all} {...next} />)) };
};
afterEach(() => {
  act(() => view?.unmount());
  useAppStore.setState({ reduceMotion: false });
  jest.restoreAllMocks();
});
beforeEach(() => {
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  useAppStore.setState({ reduceMotion: false });
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const listed = (node: TestRenderer.ReactTestInstance, piece: object) => ([] as unknown[]).concat(node.props.style).flat(3).includes(piece);
const button = () => view.root.findByType(TouchableOpacity);
const icon = () => view.root.findAll(node => node.props.testID === 'nav-icon')[0];
const label = () => view.root.findAllByType(Text).find(node => node.props.children === 'Home');
const indicator = (piece: object) => view.root.findAllByType(Animated.View).find(node => listed(node, piece));

describe('BottomNavItem', () => {
  describe('pressing', () => {
    it('runs the item handler, then the nav handler, with a haptic', () => {
      const order: string[] = [];
      render({ item: { key: 'a', icon: <Icon />, onPress: () => order.push('item') }, onPress: () => order.push('nav') });
      act(() => button().props.onPress());
      expect(order).toEqual(['item', 'nav']);
      expect(haptics.light).toHaveBeenCalled();
    });

    it('can skip the haptic', () => {
      const { onPress } = render({ hapticFeedback: false });
      act(() => button().props.onPress());
      expect(onPress).toHaveBeenCalled();
      expect(haptics.light).not.toHaveBeenCalled();
    });

    it('ignores a disabled item', () => {
      const { onPress } = render({ item: { key: 'a', icon: <Icon />, disabled: true } });
      act(() => button().props.onPress());
      expect(onPress).not.toHaveBeenCalled();
      expect(button().props.accessibilityState).toEqual({ selected: false, disabled: true });
      expect(listed(button(), styles.itemDisabled)).toBe(true);
    });

    it('passes long press through', () => {
      const onLongPress = jest.fn();
      render({ item: { key: 'a', icon: <Icon />, onLongPress } });
      expect(button().props.onLongPress).toBe(onLongPress);
    });
  });

  describe('accessibility', () => {
    it('is a tab that reports selection', () => {
      render({ isActive: true });
      expect(button().props.accessibilityRole).toBe('tab');
      expect(button().props.accessibilityState.selected).toBe(true);
    });

    it('uses the label, or an explicit accessibility label', () => {
      render();
      expect(button().props.accessibilityLabel).toBe('Home');
      act(() => view.unmount());
      render({ item: { key: 'a', label: 'Home', icon: <Icon />, accessibilityLabel: 'Go home', testID: 'tab-home' } });
      expect(button().props.accessibilityLabel).toBe('Go home');
      expect(button().props.testID).toBe('tab-home');
    });
  });

  describe('icon', () => {
    it('takes the active or inactive color', () => {
      const { update } = render();
      expect(icon().props.color).toBe(INACTIVE);
      update({ isActive: true });
      expect(icon().props.color).toBe(ACTIVE);
    });

    it.each([
      ['vertical', 4, 22],
      ['vertical', 5, 20],
      ['vertical', 6, 19],
      ['horizontal', 4, 20],
      ['horizontal', 5, 18],
      ['horizontal', 6, 16],
    ] as const)('sizes for a %s layout with %d items', (itemLayout, totalItems, size) => {
      render({ itemLayout, totalItems });
      expect(icon().props.size).toBe(size);
    });

    it('swaps to the active icon', () => {
      render({ isActive: true, item: { key: 'a', icon: <Icon />, activeIcon: <View testID="active-icon" /> } });
      expect(icon()).toBeUndefined();
      expect(view.root.findAll(node => node.props.testID === 'active-icon')).not.toHaveLength(0);
    });

    it('keeps the normal icon when inactive even with an active icon', () => {
      render({ item: { key: 'a', icon: <Icon />, activeIcon: <View testID="active-icon" /> } });
      expect(icon()).toBeDefined();
    });

    it('calls an icon function with its state', () => {
      const fn = jest.fn(() => <View />);
      render({ isActive: true, item: { key: 'a', icon: fn } });
      expect(fn).toHaveBeenCalledWith({ focused: true, color: ACTIVE, size: 22 });
    });
  });

  describe('label', () => {
    it('shows in the state color, bold when active', () => {
      const { update } = render();
      expect(flat(label()!.props.style).color).toBe(INACTIVE);
      update({ isActive: true });
      expect(flat(label()!.props.style).color).toBe(ACTIVE);
      expect(listed(label()!, styles.labelActive)).toBe(true);
    });

    it.each([
      [{ showLabel: false }],
      [{ itemLayout: 'icon-only' as const }],
    ])('is hidden with %j', props => {
      render(props);
      expect(label()).toBeUndefined();
    });

    it('is hidden when the item has none', () => {
      render({ item: { key: 'a', icon: <Icon /> } });
      expect(view.root.findAllByType(Text)).toHaveLength(0);
    });

    it('uses the label gap only in a vertical layout', () => {
      const { update } = render({ labelGap: 6 });
      expect(flat(label()!.props.style).marginTop).toBe(6);
      update({ itemLayout: 'horizontal' });
      expect(flat(label()!.props.style).marginTop).not.toBe(6);
    });

    it('shrinks text when crowded', () => {
      render({ totalItems: 6 });
      expect(flat(label()!.props.style).fontSize).toBe(10);
    });

    it('applies the active label style only when active', () => {
      const { update } = render({ activeLabelStyle: { letterSpacing: 2 } });
      expect(flat(label()!.props.style).letterSpacing).not.toBe(2);
      update({ isActive: true });
      expect(flat(label()!.props.style).letterSpacing).toBe(2);
    });
  });

  describe('indicators', () => {
    it('draws a pill with a tinted background', () => {
      render({ indicatorStyle: 'pill', isActive: true });
      expect(flat(indicator(styles.indicatorPill)!.props.style)).toMatchObject({
        backgroundColor: `${ACTIVE}24`,
        borderColor: `${ACTIVE}28`,
        borderWidth: 1,
        borderRadius: 9999,
        top: 3.5,
      });
    });

    it('uses a stronger tint in dark mode', () => {
      render({ indicatorStyle: 'pill', isDark: true });
      expect(flat(indicator(styles.indicatorPill)!.props.style).backgroundColor).toBe(`${ACTIVE}2E`);
    });

    it('takes custom pill shape and border', () => {
      render({ indicatorStyle: 'pill', indicatorBorderRadius: 8, indicatorInset: 2, indicatorBorderWidth: 0, indicatorBorderColor: '#000' });
      expect(flat(indicator(styles.indicatorPill)!.props.style)).toMatchObject({ borderRadius: 8, top: 2, left: 2, borderWidth: 0, borderColor: '#000' });
    });

    it('leaves the pill to the dock when it slides one', () => {
      render({ indicatorStyle: 'pill', hasSlidingIndicator: true });
      expect(indicator(styles.indicatorPill)).toBeUndefined();
    });

    it.each([
      ['glow', 'indicatorGlow'],
      ['dot', 'indicatorDot'],
      ['line', 'indicatorLine'],
    ] as const)('draws a %s', (indicatorStyle, key) => {
      render({ indicatorStyle });
      expect(indicator(styles[key])).toBeDefined();
    });

    it('draws nothing by default', () => {
      render();
      ['indicatorPill', 'indicatorGlow', 'indicatorDot', 'indicatorLine'].forEach(key =>
        expect(indicator(styles[key as keyof typeof styles] as object)).toBeUndefined(),
      );
    });

    it('fades the pill in when the item becomes active', () => {
      const parallel = jest.spyOn(Animated, 'parallel');
      const { update } = render({ indicatorStyle: 'pill' });
      update({ isActive: true });
      expect(parallel).toHaveBeenCalled();
    });

    it('jumps straight to the end state when motion is reduced', () => {
      useAppStore.setState({ reduceMotion: true });
      const parallel = jest.spyOn(Animated, 'parallel');
      const { update } = render({ indicatorStyle: 'pill' });
      update({ isActive: true });
      expect(parallel).not.toHaveBeenCalled();
      expect(flat(indicator(styles.indicatorPill)!.props.style).opacity.__getValue()).toBe(1);
    });
  });
});

describe('BottomNavBadge', () => {
  let badge: TestRenderer.ReactTestRenderer;
  const show = (props: React.ComponentProps<typeof BottomNavBadge>) => {
    act(() => {
      badge = TestRenderer.create(<BottomNavBadge {...props} />);
    });
    return badge;
  };
  afterEach(() => act(() => badge?.unmount()));
  const text = () => badge.root.findAllByType(Text)[0]?.props.children;

  it.each([[undefined], [null], ['']])('renders nothing for %p', value => {
    expect(show({ badge: value as never }).toJSON()).toBeNull();
  });

  it('shows a count', () => {
    show({ badge: 7 });
    expect(text()).toBe('7');
  });

  it('caps big counts at 99+', () => {
    show({ badge: 150 });
    expect(text()).toBe('99+');
  });

  it('shows text as is', () => {
    show({ badge: 'new' });
    expect(text()).toBe('new');
  });

  it('shows zero', () => {
    show({ badge: 0 });
    expect(text()).toBe('0');
  });

  it('prefers a dot over a count', () => {
    show({ badge: 3, badgeDot: true });
    expect(badge.root.findAllByType(Text)).toHaveLength(0);
    const dot = badge.root.findByType(View);
    expect(listed(dot, styles.badgeDot)).toBe(true);
  });

  it('uses dark styles', () => {
    show({ badge: 3, isDark: true });
    expect(listed(badge.root.findByType(View), styles.badgeDark)).toBe(true);
  });

  it('shrinks when compact', () => {
    show({ badge: 3, isCompact: true });
    expect(flat(badge.root.findByType(View).props.style).minWidth).toBe(14);
  });
});
