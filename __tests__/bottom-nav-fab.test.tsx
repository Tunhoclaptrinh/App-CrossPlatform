import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { haptics } from '@/utils/haptics';
import { BottomNavCenterFabComponent as Fab } from '@/components/common/AppBottomNav/components/BottomNavCenterFab';
import type { BottomNavCenterFabProps } from '@/components/common/AppBottomNav/components/BottomNavCenterFab';

let view: TestRenderer.ReactTestRenderer;
const render = (props: Partial<BottomNavCenterFabProps>) => {
  act(() => {
    view = TestRenderer.create(<Fab primaryColor="#3366FF" {...props} />);
  });
};
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
});
beforeEach(() => {
  jest.spyOn(haptics, 'medium').mockImplementation(() => undefined);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const button = () => view.root.findAllByType(TouchableOpacity)[0];
const lift = () => {
  const wrapper = view.root.findAllByType(View).find(node => flat(node.props.style).transform);
  return flat(wrapper?.props.style).transform?.[0]?.translateY;
};
const Icon = (props: { color?: string; size?: number }) => <View testID="fab-icon" {...props} />;

describe('BottomNavCenterFab', () => {
  it('renders nothing without a fab', () => {
    render({});
    expect(view.toJSON()).toBeNull();
  });

  describe('config object', () => {
    it('draws a round primary button with a white icon', () => {
      render({ fab: { icon: <Icon />, onPress: jest.fn() } });
      expect(flat(button().props.style).backgroundColor).toBe('#3366FF');
      const icon = view.root.findAll(node => node.props.testID === 'fab-icon')[0];
      expect(icon.props).toMatchObject({ color: '#FFFFFF', size: 24 });
    });

    it('runs onPress with a medium haptic', () => {
      const onPress = jest.fn();
      render({ fab: { icon: <Icon />, onPress } });
      act(() => button().props.onPress());
      expect(haptics.medium).toHaveBeenCalled();
      expect(onPress).toHaveBeenCalled();
    });

    it('still gives feedback without an onPress', () => {
      render({ fab: { icon: <Icon /> } });
      expect(() => act(() => button().props.onPress())).not.toThrow();
      expect(haptics.medium).toHaveBeenCalled();
    });

    it('uses custom colors', () => {
      render({ fab: { icon: <Icon />, backgroundColor: '#111111', iconColor: '#FFCC00' } });
      expect(flat(button().props.style).backgroundColor).toBe('#111111');
      expect(view.root.findAll(node => node.props.testID === 'fab-icon')[0].props.color).toBe('#FFCC00');
    });

    it('shows a label and uses it for accessibility', () => {
      render({ fab: { icon: <Icon />, label: 'Capture' } });
      expect(view.root.findAllByType(Text).map(node => node.props.children)).toContain('Capture');
      expect(button().props.accessibilityLabel).toBe('Capture');
    });

    it('prefers an explicit accessibility label', () => {
      render({ fab: { icon: <Icon />, label: 'Capture', accessibilityLabel: 'New capture' } });
      expect(button().props.accessibilityLabel).toBe('New capture');
    });

    it('falls back to "Action" for accessibility', () => {
      render({ fab: { icon: <Icon /> } });
      expect(button().props.accessibilityLabel).toBe('Action');
    });

    it.each([
      ['circle', 56, 28],
      ['squircle', 56, 20],
    ] as const)('sizes a %s button', (shape, size, radius) => {
      render({ fab: { icon: <Icon />, size, shape } });
      expect(flat(button().props.style)).toMatchObject({ width: size, height: size, borderRadius: radius });
    });

    it('uses a smaller icon when embedded', () => {
      render({ fab: { icon: <Icon />, placement: 'embedded' } });
      expect(view.root.findAll(node => node.props.testID === 'fab-icon')[0].props.size).toBe(22);
    });

    it('still renders the button without an icon', () => {
      render({ fab: { icon: null as never, label: 'Add' } });
      expect(button()).toBeDefined();
    });
  });

  describe('lift', () => {
    it('rises 22 px above a bottom bar by default', () => {
      render({ fab: { icon: <Icon /> } });
      expect(flat(button().props.style).transform[0].translateY).toBe(-22);
    });

    it('drops below a top bar', () => {
      render({ fab: { icon: <Icon /> }, navPlacement: 'top' });
      expect(flat(button().props.style).transform[0].translateY).toBe(22);
    });

    it('stays in line when embedded', () => {
      render({ fab: { icon: <Icon /> }, placement: 'embedded' });
      expect(flat(button().props.style).transform[0].translateY).toBe(0);
    });

    it('lets the config set the offset', () => {
      render({ fab: { icon: <Icon />, liftOffset: 10 }, liftOffset: 30 });
      expect(flat(button().props.style).transform[0].translateY).toBe(-10);
    });

    it('uses the prop offset otherwise', () => {
      render({ fab: { icon: <Icon /> }, liftOffset: 30 });
      expect(flat(button().props.style).transform[0].translateY).toBe(-30);
    });
  });

  describe('custom content', () => {
    it('renders a plain element', () => {
      render({ fab: <Text>Custom</Text> });
      expect(view.root.findByType(Text).props.children).toBe('Custom');
      expect(lift()).toBe(-22);
    });

    it('passes helpers to a render function', () => {
      const fab = jest.fn(() => <Text>Fn</Text>);
      render({ fab, isDark: true, isFloating: true, navPlacement: 'top', liftOffset: 12 });
      expect(fab).toHaveBeenCalledWith({
        isDark: true,
        primaryColor: '#3366FF',
        isTop: true,
        isFloating: true,
        liftOffset: 12,
        placement: 'lifted',
      });
      expect(lift()).toBe(12);
    });

    it('prefers renderCenterFab over everything else', () => {
      const renderCenterFab = jest.fn(() => <Text>Render prop</Text>);
      render({ renderCenterFab, fab: { icon: <Icon /> } });
      expect(view.root.findByType(Text).props.children).toBe('Render prop');
      expect(view.root.findAllByType(TouchableOpacity)).toHaveLength(0);
    });

    it('renders a custom component from the config', () => {
      render({ fab: { customComponent: <Text>Inside</Text>, placement: 'embedded' } });
      expect(view.root.findByType(Text).props.children).toBe('Inside');
      expect(lift()).toBe(0);
    });

    it('calls a custom component function with helpers', () => {
      const customComponent = jest.fn(() => <Text>From fn</Text>);
      render({ fab: { customComponent } });
      expect(customComponent).toHaveBeenCalledWith(expect.objectContaining({ primaryColor: '#3366FF', placement: 'lifted' }));
    });
  });
});
