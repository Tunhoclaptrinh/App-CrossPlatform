import React from 'react';
import { Animated, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppSegmentedControl } from '@/components/common/AppSegmentedControl/AppSegmentedControl';
import type { AppSegmentedControlProps } from '@/components/common/AppSegmentedControl/types';

type Props = AppSegmentedControlProps<string>;
const OPTIONS: Props['options'] = [
  { label: 'Day', value: 'day' },
  { label: 'Week', value: 'week', badge: 3 },
  { label: 'Month', value: 'month' },
];

let view: TestRenderer.ReactTestRenderer;
const render = (props: Partial<Props> = {}) => {
  const onChange = jest.fn();
  const all: Props = { options: OPTIONS, value: 'day', onChange, ...props };
  act(() => {
    view = TestRenderer.create(<AppSegmentedControl {...all} />);
  });
  return { onChange: all.onChange as jest.Mock, update: (next: Partial<Props>) => act(() => view.update(<AppSegmentedControl {...all} {...next} />)) };
};
afterEach(() => {
  act(() => view?.unmount());
  useAppStore.setState({ hapticsEnabled: true, reduceMotion: false, globalShadow: 'none', globalContrast: 'normal', themeStyle: 'default' } as never);
  jest.restoreAllMocks();
});
beforeEach(() => {
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  useAppStore.setState({ hapticsEnabled: true, reduceMotion: false, globalShadow: 'none', globalContrast: 'normal', themeStyle: 'default' } as never);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const tabs = () => view.root.findAllByType(TouchableOpacity);
const tab = (label: string) => tabs().find(node => node.props.accessibilityLabel === label)!;
const track = () => view.root.findAll(node => node.props.accessibilityRole === 'tablist' && node.props.onLayout)[0];
const layout = (width: number) =>
  act(() => {
    track().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height: 36 } } });
  });
const thumb = () => view.root.findAll(node => node.type === Animated.View && node.props.pointerEvents === 'none')[0];

describe('AppSegmentedControl', () => {
  it('renders one tab per option with its label', () => {
    render();
    expect(tabs().map(node => node.props.accessibilityLabel)).toEqual(['Day', 'Week', 'Month']);
  });

  it('marks only the current value as selected', () => {
    render({ value: 'week' });
    expect(tabs().map(node => node.props.accessibilityState.selected)).toEqual([false, true, false]);
  });

  it('shows a badge when given', () => {
    render();
    const texts = view.root.findAllByType(Text).map(node => String(node.props.children));
    expect(texts).toContain('3');
  });

  describe('choosing', () => {
    it('reports the new value with a light haptic', () => {
      const { onChange } = render();
      act(() => tab('Month').props.onPress());
      expect(onChange).toHaveBeenCalledWith('month');
      expect(haptics.light).toHaveBeenCalledTimes(1);
    });

    it('ignores the tab that is already selected', () => {
      const { onChange } = render();
      act(() => tab('Day').props.onPress());
      expect(onChange).not.toHaveBeenCalled();
      expect(haptics.light).not.toHaveBeenCalled();
    });

    it('skips the haptic when turned off here', () => {
      render({ haptic: false });
      act(() => tab('Week').props.onPress());
      expect(haptics.light).not.toHaveBeenCalled();
    });

    it('skips the haptic when turned off in settings', () => {
      useAppStore.setState({ hapticsEnabled: false });
      render();
      act(() => tab('Week').props.onPress());
      expect(haptics.light).not.toHaveBeenCalled();
    });

    it('ignores a disabled option', () => {
      const { onChange } = render({ options: [OPTIONS[0], { ...OPTIONS[1], disabled: true }] });
      expect(tab('Week').props.disabled).toBe(true);
      act(() => tab('Week').props.onPress());
      expect(onChange).not.toHaveBeenCalled();
    });

    it('ignores every tab when the control is disabled', () => {
      const { onChange } = render({ disabled: true });
      tabs().forEach(node => expect(node.props.accessibilityState.disabled).toBe(true));
      act(() => tab('Week').props.onPress());
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('thumb', () => {
    it('waits for a width before drawing', () => {
      render();
      expect(thumb()).toBeUndefined();
    });

    it('takes an equal share of the track', () => {
      render();
      layout(306);
      expect(flat(thumb().props.style).width).toBe(100);
    });

    it('jumps straight to the first position', () => {
      render({ value: 'month' });
      layout(306);
      expect(flat(thumb().props.style).transform[0].translateX.__getValue()).toBe(203);
    });

    it('slides to a new value', () => {
      const spring = jest.spyOn(Animated, 'spring');
      const { update } = render();
      layout(306);
      update({ value: 'week' });
      expect(spring).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 103, useNativeDriver: true }));
    });

    it('moves without animation when motion is reduced', () => {
      useAppStore.setState({ reduceMotion: true });
      const spring = jest.spyOn(Animated, 'spring');
      const { update } = render();
      layout(306);
      update({ value: 'week' });
      expect(spring).not.toHaveBeenCalled();
      expect(flat(thumb().props.style).transform[0].translateX.__getValue()).toBe(103);
    });

    it('falls back to the first option for an unknown value', () => {
      render({ value: 'year' });
      layout(306);
      expect(flat(thumb().props.style).transform[0].translateX.__getValue()).toBe(3);
    });

    it('ignores a zero-width layout', () => {
      render();
      layout(0);
      expect(thumb()).toBeUndefined();
    });

    it('follows measured items when not full width', () => {
      const spring = jest.spyOn(Animated, 'spring');
      render({ fullWidth: false, value: 'week' });
      act(() => {
        tab('Week').props.onLayout({ nativeEvent: { layout: { x: 70, y: 0, width: 80, height: 30 } } });
      });
      layout(250);
      expect(flat(thumb().props.style).width).toBe(80);
      expect(spring).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ toValue: 70 }));
    });

    it('ignores item layouts in full width mode', () => {
      render();
      act(() => {
        tab('Week').props.onLayout({ nativeEvent: { layout: { x: 70, y: 0, width: 80, height: 30 } } });
      });
      layout(306);
      expect(flat(thumb().props.style).width).toBe(100);
    });

    it('uses custom thumb and border colors', () => {
      render({ activeThumbColor: '#123456', activeBorderColor: '#654321' });
      layout(306);
      expect(flat(thumb().props.style)).toMatchObject({ backgroundColor: '#123456', borderColor: '#654321' });
    });
  });

  describe('look', () => {
    it('applies a custom track color and border', () => {
      render({ trackColor: '#eeeeee', borderColor: '#cccccc' });
      expect(flat(track().props.style)).toMatchObject({ backgroundColor: '#eeeeee', borderColor: '#cccccc' });
    });

    it('draws a stronger border in high contrast', () => {
      render({ contrast: 'high' });
      expect(flat(track().props.style).borderWidth).toBe(1.5);
    });

    it('follows the global contrast', () => {
      useAppStore.setState({ globalContrast: 'subtle' });
      render();
      expect(flat(track().props.style).borderWidth).toBe(0.8);
    });

    it.each([
      ['sm', 1],
      ['md', 2],
      ['lg', 4],
    ] as const)('adds a %s shadow', (shadow, elevation) => {
      render({ shadow });
      expect(flat(track().props.style).elevation).toBe(elevation);
    });

    it('follows the global shadow', () => {
      useAppStore.setState({ globalShadow: 'lg' });
      render();
      expect(flat(track().props.style).elevation).toBe(4);
    });

    it('uses the standard look for glass outside the glass theme', () => {
      render({ variant: 'glass' });
      const glass = flat(track().props.style);
      act(() => view.unmount());
      render({ variant: 'standard' });
      expect(flat(track().props.style)).toEqual(glass);
    });

    it('sets a fixed item height', () => {
      render({ itemHeight: 50 });
      tabs().forEach(node => expect(flat(node.props.style).height).toBe(50));
    });

    it('colors an icon to match its state', () => {
      render({
        value: 'a',
        options: [
          { label: 'A', value: 'a', icon: <View testID="icon-a" /> },
          { label: 'B', value: 'b', icon: <View testID="icon-b" /> },
        ],
        activeColor: '#ff0000',
        inactiveColor: '#00ff00',
      });
      const icon = (id: string) => view.root.findAll(node => node.props.testID === id)[0];
      expect(icon('icon-a').props.color).toBeDefined();
      expect(icon('icon-a').props.color).not.toBe(icon('icon-b').props.color);
    });

    it('keeps an icon color that was set on purpose', () => {
      render({ options: [{ label: 'A', value: 'day', icon: <View testID="icon" {...({ color: '#abcdef', size: 30 } as object)} /> }] });
      const icon = view.root.findAll(node => node.props.testID === 'icon')[0];
      expect(icon.props).toMatchObject({ color: '#abcdef', size: 30 });
    });

    it('sizes icons by control size', () => {
      const icon = (size: 'sm' | 'md' | 'lg') => {
        render({ size, options: [{ label: 'A', value: 'day', icon: <View testID="icon" /> }] });
        const value = view.root.findAll(node => node.props.testID === 'icon')[0].props.size;
        act(() => view.unmount());
        return value;
      };
      expect([icon('sm'), icon('md'), icon('lg')]).toEqual([13, 15, 17]);
      render();
    });
  });

  it('works with number values', () => {
    const onChange = jest.fn();
    act(() => {
      view = TestRenderer.create(
        <AppSegmentedControl<number> options={[{ label: '1', value: 1 }, { label: '2', value: 2 }]} value={1} onChange={onChange} />,
      );
    });
    act(() => view.root.findAll(node => node.props.accessibilityLabel === '2' && node.props.onPress)[0].props.onPress());
    expect(onChange).toHaveBeenCalledWith(2);
    expect(view.root.findAllByType(TouchableOpacity)).toHaveLength(2);
  });
});
