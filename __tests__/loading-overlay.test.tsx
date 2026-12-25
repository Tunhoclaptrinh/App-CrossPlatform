import React from 'react';
import { Animated, Text, TouchableWithoutFeedback, View } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { LoadingOverlay } from '@/components/common/LoadingOverlay/LoadingOverlay';
import type { LoadingOverlayProps } from '@/components/common/LoadingOverlay/types';

const mounted: TestRenderer.ReactTestRenderer[] = [];
const render = (props: LoadingOverlayProps = {}) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<LoadingOverlay {...props} />);
  });
  mounted.push(tree);
  return tree;
};
afterEach(() => {
  act(() => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  useAppStore.setState({ reduceMotion: false, themeMode: 'dark' });
  jest.restoreAllMocks();
});

const texts = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const flat = (style: unknown): Record<string, unknown> =>
  Array.isArray(style) ? Object.assign({}, ...style.map(flat)) : ((style as Record<string, unknown>) ?? {});

describe('LoadingOverlay', () => {
  it('shows the default message', () => {
    expect(texts(render())).toEqual(['Đang tải dữ liệu...']);
  });

  it('renders nothing when hidden', () => {
    expect(render({ visible: false }).toJSON()).toBeNull();
  });

  it('shows a message and a sub message', () => {
    expect(texts(render({ message: 'Uploading', subMessage: '2 of 3 files' }))).toEqual(['Uploading', '2 of 3 files']);
  });

  it('can show no message at all', () => {
    expect(texts(render({ message: '' }))).toEqual([]);
  });

  describe('progress', () => {
    it('shows a label, percent and bar', () => {
      const tree = render({ message: 'Sync', progress: 42 });
      expect(texts(tree)).toEqual(['Sync', 'Tiến độ hoàn thành', '42%']);
      const bar = tree.root.findAllByType(View).find(node => flat(node.props.style).width === '42%');
      expect(bar).toBeDefined();
    });

    it.each([
      [-10, '0%'],
      [0, '0%'],
      [33.4, '33%'],
      [66.6, '67%'],
      [100, '100%'],
      [250, '100%'],
    ])('clamps and rounds %p to %s', (progress, label) => {
      expect(texts(render({ progress }))).toContain(label);
    });

    it('fits the percent next to the message in a pill', () => {
      const tree = render({ variant: 'pill', message: 'Saving', progress: 80 });
      expect(texts(tree)).toEqual(['Saving', '80%']);
    });

    it('leaves out the sub message in a pill', () => {
      expect(texts(render({ variant: 'pill', message: 'Saving', subMessage: 'hidden' }))).toEqual(['Saving']);
    });
  });

  describe('indicator', () => {
    it.each(['spinner', 'pulse', 'dots'] as const)('renders the %s indicator', animationType => {
      const tree = render({ animationType });
      expect(tree.toJSON()).not.toBeNull();
    });

    it('draws three dots for the dots style', () => {
      const tree = render({ animationType: 'dots', message: '' });
      const dots = tree.root.findAllByType(Animated.View).filter(node => {
        const style = flat(node.props.style);
        return style.width !== undefined && style.width === style.height && Number(style.width) <= 12;
      });
      expect(dots).toHaveLength(3);
    });

    it('starts a looping spin unless motion is reduced', () => {
      const loop = jest.spyOn(Animated, 'loop');
      render({ animationType: 'spinner' });
      expect(loop).toHaveBeenCalledTimes(1);
      loop.mockClear();
      act(() => {
        useAppStore.setState({ reduceMotion: true });
      });
      render({ animationType: 'spinner' });
      expect(loop).not.toHaveBeenCalled();
    });

    it('stops its loop when unmounted', () => {
      const stop = jest.fn();
      jest.spyOn(Animated, 'loop').mockReturnValue({ start: jest.fn(), stop, reset: jest.fn() } as any);
      const tree = render({ animationType: 'pulse' });
      act(() => {
        tree.unmount();
      });
      mounted.splice(mounted.indexOf(tree), 1);
      expect(stop).toHaveBeenCalled();
    });
  });

  describe('backdrop', () => {
    it('has no backdrop inline', () => {
      const tree = render();
      expect(tree.root.findAllByType(TouchableWithoutFeedback)).toHaveLength(0);
    });

    it.each([[{ fullscreen: true }], [{ position: 'fullscreen' as const }]])('covers the screen with %j', props => {
      const tree = render(props);
      expect(tree.root.findAllByType(TouchableWithoutFeedback)).toHaveLength(1);
    });

    it.each([
      ['light', 'rgba(0, 0, 0, 0.28)'],
      ['dark', 'rgba(0, 0, 0, 0.55)'],
    ] as const)('dims and blurs behind the overlay in %s mode', (themeMode, color) => {
      useAppStore.setState({ themeMode });
      const tree = render({ fullscreen: true });
      const backdrop = tree.root.findByType(TouchableWithoutFeedback).findByType(View);
      expect(flat(backdrop.props.style).backgroundColor).toBe(color);
      expect(tree.root.findAllByType(BlurView)).toHaveLength(1);
    });

    it('can keep the backdrop clear', () => {
      const tree = render({ fullscreen: true, transparentBackdrop: true });
      const backdrop = tree.root.findByType(TouchableWithoutFeedback).findByType(View);
      expect(flat(backdrop.props.style).backgroundColor).toBe('transparent');
      expect(tree.root.findAllByType(BlurView)).toHaveLength(0);
    });

    it('calls onDismiss when the backdrop is tapped', () => {
      const onDismiss = jest.fn();
      const tree = render({ fullscreen: true, onDismiss });
      act(() => {
        tree.root.findByType(TouchableWithoutFeedback).props.onPress();
      });
      expect(onDismiss).toHaveBeenCalled();
    });
  });

  it('applies a custom style to the box', () => {
    const tree = render({ style: { marginTop: 99 } });
    const box = tree.root.findAllByType(Animated.View).find(node => flat(node.props.style).marginTop === 99);
    expect(box).toBeDefined();
  });

  it.each(['card', 'glass', 'pill', 'minimal'] as const)('renders the %s variant', variant => {
    expect(render({ variant }).toJSON()).not.toBeNull();
  });

  it.each(['center', 'top', 'bottom'] as const)('renders at the %s position', position => {
    expect(render({ position }).toJSON()).not.toBeNull();
  });
});
