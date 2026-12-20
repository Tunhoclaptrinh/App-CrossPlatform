import React from 'react';
import { Animated, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppCheckbox, AppOtpInput, AppRadio, AppRadioGroup, OfflineBanner, Skeleton, SkeletonCard } from '@/components/common';
import { CHECKBOX_SIZES } from '@/components/common/AppCheckbox/styles';
import { createOtpStyles } from '@/components/common/AppOtpInput/styles';
import { getSkeletonRadius } from '@/components/common/Skeleton/styles';
import { BorderRadius } from '@/constants/theme';
import { Colors } from '@/constants/colors';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 40, bottom: 30, left: 0, right: 0 }),
}));

let view: TestRenderer.ReactTestRenderer;
const mount = (element: React.ReactElement) => {
  act(() => {
    view = TestRenderer.create(element);
  });
};
beforeEach(() => {
  ['light', 'success'].forEach(name => jest.spyOn(haptics, name as 'light').mockImplementation(() => undefined));
  useAppStore.setState({ themeMode: 'light', globalContrast: 'normal', globalControlSize: 'md', reduceMotion: false } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  useAppStore.setState({ themeMode: 'dark', globalContrast: 'normal', globalControlSize: 'md', reduceMotion: false } as never);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));

describe('AppCheckbox', () => {
  const box = () => view.root.findAllByType(View).find(node => flat(node.props.style).borderWidth !== undefined)!;
  const press = () =>
    act(() => {
      view.root.findByType(TouchableOpacity).props.onPress();
    });

  it('toggles on and off', () => {
    const onChange = jest.fn();
    mount(<AppCheckbox checked={false} onChange={onChange} label="Remember me" />);
    press();
    expect(onChange).toHaveBeenCalledWith(true);
    act(() => {
      view.update(<AppCheckbox checked onChange={onChange} label="Remember me" />);
    });
    press();
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(texts()).toContain('Remember me');
  });

  it('fills with the primary color and shows a tick when checked', () => {
    mount(<AppCheckbox checked onChange={jest.fn()} />);
    expect(flat(box().props.style).backgroundColor).toBe(Colors.light.primary);
    expect(view.root.findAll(node => node.props.strokeWidth === 3, { deep: false }).length).toBeGreaterThan(0);
  });

  it('ignores taps when disabled', () => {
    const onChange = jest.fn();
    mount(<AppCheckbox checked={false} onChange={onChange} disabled />);
    press();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each(['sm', 'md', 'lg'] as const)('sizes the %s box', size => {
    mount(<AppCheckbox checked={false} onChange={jest.fn()} size={size} />);
    expect(flat(box().props.style)).toMatchObject({ width: CHECKBOX_SIZES[size].box, borderRadius: CHECKBOX_SIZES[size].radius });
  });

  it('follows the global size and a custom radius', () => {
    useAppStore.setState({ globalControlSize: 'lg' } as never);
    mount(<AppCheckbox checked={false} onChange={jest.fn()} borderRadius={2} />);
    expect(flat(box().props.style)).toMatchObject({ width: 26, borderRadius: 2 });
  });

  it('draws a thicker border in high contrast', () => {
    mount(<AppCheckbox checked={false} onChange={jest.fn()} contrast="high" />);
    expect(flat(box().props.style).borderWidth).toBe(2);
  });
});

describe('AppRadio', () => {
  const radio = () => view.root.findByType(TouchableOpacity);

  it('selects with a haptic', () => {
    const onSelect = jest.fn();
    mount(<AppRadio selected={false} onSelect={onSelect} label="Daily" sublabel="Every morning" />);
    expect(radio().props.accessibilityRole).toBe('radio');
    expect(radio().props.accessibilityLabel).toBe('Daily');
    expect(texts()).toEqual(expect.arrayContaining(['Daily', 'Every morning']));
    act(() => {
      radio().props.onPress();
    });
    expect(onSelect).toHaveBeenCalled();
    expect(haptics.light).toHaveBeenCalled();
  });

  it('ignores a tap when already selected or disabled', () => {
    const onSelect = jest.fn();
    mount(<AppRadio selected onSelect={onSelect} label="A" />);
    act(() => {
      radio().props.onPress();
    });
    act(() => view.unmount());
    mount(<AppRadio selected={false} disabled onSelect={onSelect} label="A" />);
    act(() => {
      radio().props.onPress();
    });
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('names a radio without a text label', () => {
    mount(<AppRadio selected={false} onSelect={jest.fn()} label={<Text>Custom</Text>} />);
    expect(radio().props.accessibilityLabel).toBe('Radio button');
    expect(texts()).toContain('Custom');
  });

  it('prefers an explicit accessibility label', () => {
    mount(<AppRadio selected={false} onSelect={jest.fn()} label="A" accessibilityLabel="Option A" />);
    expect(radio().props.accessibilityLabel).toBe('Option A');
  });

  it('draws the inner dot only when selected', () => {
    mount(<AppRadio selected={false} onSelect={jest.fn()} />);
    const count = () => view.root.findAllByType(View).length;
    const without = count();
    act(() => {
      view.update(<AppRadio selected onSelect={jest.fn()} />);
    });
    expect(count()).toBe(without + 1);
  });

  describe('group', () => {
    const options = [
      { label: 'Low', value: 1 },
      { label: 'High', value: 2 },
      { label: 'Max', value: 3, disabled: true },
    ];

    it('marks the current value and reports changes', () => {
      const onChange = jest.fn();
      mount(<AppRadioGroup options={options} value={1} onChange={onChange} />);
      const radios = view.root.findAllByType(TouchableOpacity);
      expect(radios.map(node => node.props.accessibilityState)).toEqual([
        { selected: true, disabled: false },
        { selected: false, disabled: false },
        { selected: false, disabled: true },
      ]);
      act(() => {
        radios[1].props.onPress();
      });
      expect(onChange).toHaveBeenCalledWith(2);
    });

    it('lays out in a row or a column with a gap', () => {
      mount(<AppRadioGroup options={options} value={1} onChange={jest.fn()} direction="horizontal" gap={4} />);
      const group = view.root.findAll(node => node.props.accessibilityRole === 'radiogroup')[0];
      expect(flat(group.props.style)).toMatchObject({ flexDirection: 'row', gap: 4 });
    });
  });
});

describe('AppOtpInput', () => {
  const input = () => view.root.findByType(TextInput);
  const boxes = () => view.root.findAllByType(View).filter(node => flat(node.props.style).borderWidth !== undefined);

  it('draws one box per digit', () => {
    mount(<AppOtpInput value="" onChange={jest.fn()} length={4} />);
    expect(boxes()).toHaveLength(4);
    expect(input().props.maxLength).toBe(4);
  });

  it('keeps only letters and digits, cut to length', () => {
    const onChange = jest.fn();
    mount(<AppOtpInput value="" onChange={onChange} length={4} />);
    act(() => {
      input().props.onChangeText('1-2 3a!9');
    });
    expect(onChange).toHaveBeenCalledWith('123a');
  });

  it('reports a complete code with a success haptic', () => {
    const onComplete = jest.fn();
    mount(<AppOtpInput value="" onChange={jest.fn()} onComplete={onComplete} length={4} />);
    act(() => {
      input().props.onChangeText('12');
    });
    expect(onComplete).not.toHaveBeenCalled();
    act(() => {
      input().props.onChangeText('1234');
    });
    expect(onComplete).toHaveBeenCalledWith('1234');
    expect(haptics.success).toHaveBeenCalled();
  });

  it('shows typed digits, or dots when secure', () => {
    mount(<AppOtpInput value="42" onChange={jest.fn()} />);
    expect(texts()).toEqual(['4', '2']);
    act(() => {
      view.update(<AppOtpInput value="42" onChange={jest.fn()} secureTextEntry />);
    });
    expect(texts()).toEqual([]);
  });

  it('focuses the hidden input when the boxes are tapped', () => {
    mount(<AppOtpInput value="" onChange={jest.fn()} />);
    const focus = jest.fn();
    (input().instance as { focus: () => void }).focus = focus;
    act(() => {
      view.root.findByType(TouchableWithoutFeedback).props.onPress();
    });
    expect(focus).toHaveBeenCalled();
  });

  it('cannot be edited or focused when disabled', () => {
    mount(<AppOtpInput value="" onChange={jest.fn()} disabled />);
    expect(input().props.editable).toBe(false);
    const focus = jest.fn();
    (input().instance as { focus: () => void }).focus = focus;
    act(() => {
      view.root.findByType(TouchableWithoutFeedback).props.onPress();
    });
    expect(focus).not.toHaveBeenCalled();
  });

  it('highlights the next box while focused', () => {
    mount(<AppOtpInput value="1" onChange={jest.fn()} length={3} borderRadius={5} />);
    const focusedStyle = createOtpStyles(Colors.light, false).boxFocused;
    const isFocused = () => view.root.findAllByType(View).some(node => flat(node.props.style).borderColor === flat(focusedStyle).borderColor && flat(node.props.style).borderRadius === 5);
    expect(isFocused()).toBe(false);
    act(() => {
      input().props.onFocus();
    });
    expect(isFocused()).toBe(true);
    act(() => {
      input().props.onBlur();
    });
    expect(isFocused()).toBe(false);
  });

  describe('styles', () => {
    it.each([
      ['standard', 'normal', 1],
      ['standard', 'high', 1.5],
      ['filled', 'normal', 0],
      ['filled', 'high', 1.5],
      ['glass', 'normal', 1],
    ] as const)('%s with %s contrast has a %d px border', (variant, contrast, width) => {
      expect(flat(createOtpStyles(Colors.light, false, 'md', variant, contrast).box).borderWidth).toBe(width);
    });

    it('turns the border red on error', () => {
      const normal = flat(createOtpStyles(Colors.light, false).box).borderColor;
      const error = flat(createOtpStyles(Colors.light, false, 'md', 'standard', 'normal', true).box).borderColor;
      expect(error).not.toBe(normal);
    });
  });
});

describe('Skeleton', () => {
  const block = () => view.root.findAllByType(Animated.View)[0];

  it.each([
    ['rectangular', undefined, BorderRadius.md],
    ['circular', undefined, BorderRadius.full],
    ['text', undefined, BorderRadius.sm],
    ['text', 3, 3],
  ] as const)('rounds a %s block (custom %p)', (variant, custom, radius) => {
    expect(getSkeletonRadius(variant, custom)).toBe(radius);
  });

  it('takes its size and pulses', () => {
    const loop = jest.spyOn(Animated, 'loop');
    mount(<Skeleton width={120} height={10} />);
    expect(flat(block().props.style)).toMatchObject({ width: 120, height: 10 });
    expect(loop).toHaveBeenCalled();
  });

  it('stops pulsing when unmounted', () => {
    const stop = jest.fn();
    jest.spyOn(Animated, 'loop').mockReturnValue({ start: jest.fn(), stop, reset: jest.fn() } as never);
    mount(<Skeleton />);
    act(() => view.unmount());
    expect(stop).toHaveBeenCalled();
    mount(<Skeleton />);
  });

  it('holds still when motion is reduced', () => {
    useAppStore.setState({ reduceMotion: true });
    const loop = jest.spyOn(Animated, 'loop');
    mount(<Skeleton />);
    expect(loop).not.toHaveBeenCalled();
    expect(flat(block().props.style).opacity.__getValue()).toBe(0.4);
  });

  it('is darker in high contrast', () => {
    useAppStore.setState({ reduceMotion: true });
    mount(<Skeleton contrast="high" />);
    expect(flat(block().props.style)).toMatchObject({ backgroundColor: 'rgba(0, 0, 0, 0.16)' });
    expect(flat(block().props.style).opacity.__getValue()).toBe(0.6);
  });

  it('builds a card placeholder from blocks', () => {
    mount(<SkeletonCard />);
    // Avatar, two title lines, an image block and two text lines.
    expect(view.root.findAll(node => 'variant' in node.props && 'height' in node.props, { deep: false })).toHaveLength(6);
  });
});

describe('OfflineBanner', () => {
  it('shows the default offline message', () => {
    mount(<OfflineBanner />);
    expect(texts().length).toBe(1);
    expect(view.root.findAllByType(TouchableOpacity)).toHaveLength(0);
  });

  it('shows a custom message', () => {
    mount(<OfflineBanner message="Saved on phone" />);
    expect(texts()).toContain('Saved on phone');
  });

  it('offers retry', () => {
    const onRetry = jest.fn();
    mount(<OfflineBanner onRetry={onRetry} />);
    expect(texts()).toHaveLength(2);
    act(() => {
      view.root.findByType(TouchableOpacity).props.onPress();
    });
    expect(onRetry).toHaveBeenCalled();
  });

  it('floats above the bottom inset', () => {
    mount(<OfflineBanner />);
    const outer = view.root.findAll(node => node.props.pointerEvents === 'box-none')[0];
    expect(flat(outer.props.style).bottom).toBe(42);
  });

  it('sits below the status bar when inline', () => {
    mount(<OfflineBanner placement="inline" />);
    const outer = view.root.findAll(node => node.props.pointerEvents === 'box-none')[0];
    expect(flat(outer.props.style).paddingTop).toBeGreaterThan(40);
  });

  it.each([
    ['sm', 8, 12],
    ['md', 10, 14],
    ['lg', 14, 18],
  ] as const)('pads a %s banner', (size, vertical, horizontal) => {
    mount(<OfflineBanner size={size} borderRadius={6} />);
    const banner = view.root.findAllByType(View).find(node => flat(node.props.style).paddingVertical === vertical)!;
    expect(flat(banner.props.style)).toMatchObject({ paddingHorizontal: horizontal, borderRadius: 6 });
  });

  it('uses a stronger border in high contrast', () => {
    mount(<OfflineBanner contrast="high" />);
    expect(view.root.findAllByType(View).some(node => flat(node.props.style).borderWidth === 1.5)).toBe(true);
  });
});
