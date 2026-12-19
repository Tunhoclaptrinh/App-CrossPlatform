import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react-native';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppToast } from '@/components/common/AppToast/AppToast';
import { ToastProvider, useToast } from '@/components/common/AppToast/ToastContext';
import type { ToastContextType } from '@/components/common/AppToast/types';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 47, left: 0, right: 0, bottom: 34 } };

const mounted: TestRenderer.ReactTestRenderer[] = [];
const mount = (element: React.ReactElement) => {
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>);
  });
  mounted.push(tree);
  return tree;
};

const texts = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));

beforeEach(() => {
  jest.useFakeTimers();
  // Skip animations so dismiss callbacks run straight away.
  useAppStore.setState({ reduceMotion: true });
  jest.spyOn(haptics, 'success').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'error').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'warning').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
});
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  useAppStore.setState({ reduceMotion: false });
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('AppToast', () => {
  const render = (props: Partial<React.ComponentProps<typeof AppToast>> = {}) => {
    const onDismiss = jest.fn();
    const tree = mount(<AppToast visible message="Saved" onDismiss={onDismiss} {...props} />);
    return { tree, onDismiss };
  };

  it('shows the title and message', () => {
    const { tree } = render({ title: 'Done' });
    expect(texts(tree)).toEqual(['Done', 'Saved']);
  });

  it('renders nothing while hidden', () => {
    const { tree, onDismiss } = render({ visible: false });
    expect(tree.root.findAllByType(Text)).toHaveLength(0);
    expect(onDismiss).toHaveBeenCalled();
  });

  it.each([
    ['success', CheckCircle2, 'success'],
    ['error', AlertCircle, 'error'],
    ['warning', AlertTriangle, 'warning'],
    ['info', Info, 'light'],
  ] as const)('uses the %s icon and haptic', (type, Icon, haptic) => {
    const { tree } = render({ type });
    expect(tree.root.findAllByType(Icon as any)).toHaveLength(1);
    expect(haptics[haptic]).toHaveBeenCalledTimes(1);
  });

  it('uses a custom icon when given', () => {
    const { tree } = render({ icon: <Text>★</Text> });
    expect(texts(tree)).toContain('★');
    expect(tree.root.findAllByType(Info)).toHaveLength(0);
  });

  it('dismisses itself after the duration', () => {
    const { onDismiss } = render({ duration: 1000 });
    act(() => jest.advanceTimersByTime(999));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('defaults to 2.8 seconds', () => {
    const { onDismiss } = render();
    act(() => jest.advanceTimersByTime(2799));
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalled();
  });

  it('dismisses on tap', () => {
    const { tree, onDismiss } = render();
    const pill = tree.root.findAll(node => typeof node.props.onPress === 'function')[0];
    act(() => pill.props.onPress());
    expect(onDismiss).toHaveBeenCalled();
  });

  it('runs onPress instead of dismissing when given', () => {
    const onPress = jest.fn();
    const { tree, onDismiss } = render({ onPress });
    const pill = tree.root.findAll(node => typeof node.props.onPress === 'function')[0];
    act(() => pill.props.onPress());
    expect(onPress).toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('waits for the exit animation when motion is on', () => {
    useAppStore.setState({ reduceMotion: false });
    const { tree, onDismiss } = render();
    const pill = tree.root.findAll(node => typeof node.props.onPress === 'function')[0];
    act(() => pill.props.onPress());
    act(() => jest.advanceTimersByTime(500));
    expect(onDismiss).toHaveBeenCalled();
  });
});

describe('ToastProvider', () => {
  let api: ToastContextType;
  const Grab = () => {
    api = useToast();
    return null;
  };
  const renderProvider = () => mount(<ToastProvider><Grab /></ToastProvider>);
  // AppToast is wrapped in React.memo, so find it by its props.
  const toasts = (tree: TestRenderer.ReactTestRenderer) =>
    tree.root.findAll(node => typeof node.props.onDismiss === 'function' && 'visible' in node.props, { deep: false });
  const toast = (tree: TestRenderer.ReactTestRenderer) => toasts(tree)[0];

  it('shows nothing until asked', () => {
    const tree = renderProvider();
    expect(toasts(tree)).toHaveLength(0);
  });

  it.each(['success', 'error', 'warning', 'info'] as const)('show(%s, message, title) sets that type', type => {
    const tree = renderProvider();
    act(() => api.show(type, 'Body', 'Head'));
    expect(toast(tree).props).toMatchObject({ type, message: 'Body', title: 'Head', visible: true });
  });

  it('treats a plain string as an info message', () => {
    const tree = renderProvider();
    act(() => api.show('Copied'));
    expect(toast(tree).props).toMatchObject({ type: 'info', message: 'Copied' });
  });

  it('takes a full options object', () => {
    const tree = renderProvider();
    act(() => api.show({ message: 'Custom', type: 'warning', duration: 900, position: 'bottom' }));
    expect(toast(tree).props).toMatchObject({ message: 'Custom', type: 'warning', duration: 900, position: 'bottom' });
  });

  it.each(['success', 'error', 'warning', 'info'] as const)('%s() is a shortcut for that type', type => {
    const tree = renderProvider();
    act(() => api[type]('Hi', 'Title'));
    expect(toast(tree).props).toMatchObject({ type, message: 'Hi', title: 'Title' });
  });

  it('places top toasts below the status bar', () => {
    const tree = renderProvider();
    act(() => api.info('Top'));
    expect(toast(tree).props.style).toEqual({ top: 56 });
  });

  it('places bottom toasts above the home indicator', () => {
    const tree = renderProvider();
    act(() => api.show({ message: 'Bottom', position: 'bottom' }));
    expect(toast(tree).props.style).toEqual({ bottom: 46 });
  });

  it('replaces the current toast with a new one', () => {
    const tree = renderProvider();
    act(() => api.info('First'));
    act(() => api.error('Second'));
    expect(toasts(tree)).toHaveLength(1);
    expect(toast(tree).props).toMatchObject({ message: 'Second', type: 'error' });
  });

  it('hides on request', () => {
    const tree = renderProvider();
    act(() => api.info('Bye'));
    act(() => api.hide());
    expect(toast(tree).props.visible).toBe(false);
  });

  it('calls onClose when the toast goes away', () => {
    const onClose = jest.fn();
    const tree = renderProvider();
    act(() => api.show({ message: 'Timed', duration: 500, onClose }));
    act(() => jest.advanceTimersByTime(500));
    expect(onClose).toHaveBeenCalled();
    expect(toast(tree).props.visible).toBe(false);
  });
});

describe('useToast outside a provider', () => {
  it('returns safe no-op functions', () => {
    let api!: ToastContextType;
    const Grab = () => {
      api = useToast();
      return null;
    };
    mount(<Grab />);
    expect(() => {
      api.show('x');
      api.success('x');
      api.error('x');
      api.warning('x');
      api.info('x');
      api.hide();
    }).not.toThrow();
  });
});
