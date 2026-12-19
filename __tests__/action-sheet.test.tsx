import React from 'react';
import { Keyboard, Modal, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppActionSheet } from '@/components/common/AppActionSheet/AppActionSheet';
import type { AppActionSheetItem, AppActionSheetProps } from '@/components/common/AppActionSheet/types';

const mounted: TestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  useAppStore.setState({ reduceMotion: false });
  jest.useRealTimers();
  jest.restoreAllMocks();
});

let keyboard: { emit: (event: string, payload?: unknown) => void };
beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  const listeners = new Map<string, Array<(payload?: unknown) => void>>();
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, fn: (payload?: unknown) => void) => {
    listeners.set(event, [...(listeners.get(event) ?? []), fn]);
    return { remove: () => listeners.set(event, (listeners.get(event) ?? []).filter(item => item !== fn)) };
  }) as any);
  jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);
  keyboard = { emit: (event, payload) => (listeners.get(event) ?? []).forEach(fn => fn(payload)) };
});

const action = (id: string, overrides: Partial<AppActionSheetItem> = {}): AppActionSheetItem => ({
  id,
  label: id,
  onPress: jest.fn(),
  ...overrides,
});

const render = (props: Partial<AppActionSheetProps> = {}) => {
  const onClose = jest.fn();
  const all: AppActionSheetProps = {
    visible: true,
    onClose,
    actions: [action('Copy'), action('Share', { description: 'Send to a friend' }), action('Delete', { destructive: true })],
    ...props,
  };
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<AppActionSheet {...all} />);
  });
  mounted.push(tree);
  const rerender = (next: Partial<AppActionSheetProps>) =>
    act(() => tree.update(<AppActionSheet {...all} {...next} />));
  return { tree, onClose: all.onClose as jest.Mock, actions: all.actions, rerender };
};

const texts = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const button = (tree: TestRenderer.ReactTestRenderer, label: string) =>
  tree.root.findAll(
    node =>
      typeof node.props.onPress === 'function' &&
      node.findAllByType(Text).some(text => ([] as unknown[]).concat(text.props.children).join('') === label),
  )[0];
// AppSearchBar is memoized, so find the element the sheet renders by its props.
const searchBars = (tree: TestRenderer.ReactTestRenderer) =>
  tree.root.findAll(node => node.props.debounceDelay === 100 && typeof node.props.onClear === 'function', { deep: false });
const search = (tree: TestRenderer.ReactTestRenderer) => searchBars(tree)[0];

describe('AppActionSheet', () => {
  it('lists every action with its description', () => {
    const { tree } = render();
    expect(texts(tree)).toEqual(expect.arrayContaining(['Copy', 'Share', 'Send to a friend', 'Delete', 'Hủy bỏ']));
  });

  it('shows the title and message', () => {
    const { tree } = render({ title: 'Options', message: 'Pick one' });
    expect(texts(tree).slice(0, 2)).toEqual(['Options', 'Pick one']);
  });

  it('passes visibility to the modal', () => {
    const { tree, rerender } = render();
    expect(tree.root.findByType(Modal).props.visible).toBe(true);
    rerender({ visible: false });
    expect(tree.root.findByType(Modal).props.visible).toBe(false);
  });

  it('fades in by default', () => {
    const { tree } = render();
    expect(tree.root.findByType(Modal).props.animationType).toBe('fade');
  });

  it('does not animate with reduce motion on', () => {
    useAppStore.setState({ reduceMotion: true });
    const { tree } = render();
    expect(tree.root.findByType(Modal).props.animationType).toBe('none');
  });

  it('closes first, then runs the action', () => {
    const { tree, onClose, actions } = render();
    act(() => button(tree, 'Share').props.onPress());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(Keyboard.dismiss).toHaveBeenCalled();
    expect(haptics.light).toHaveBeenCalled();
    expect(actions[1].onPress).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(120));
    expect(actions[1].onPress).toHaveBeenCalledTimes(1);
  });

  it('marks disabled actions', () => {
    const { tree } = render({ actions: [action('Locked', { disabled: true })] });
    expect(button(tree, 'Locked').props.disabled).toBe(true);
  });

  it('cancels with the cancel button', () => {
    const { tree, onClose, actions } = render({ cancelLabel: 'Close' });
    act(() => button(tree, 'Close').props.onPress());
    expect(onClose).toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(500));
    actions.forEach(item => expect(item.onPress).not.toHaveBeenCalled());
  });

  it('cancels when tapping outside', () => {
    const { tree, onClose } = render();
    const backdrop = tree.root.findAll(node => node.props.accessibilityLabel === 'Đóng tùy chọn' && node.props.onPress)[0];
    act(() => backdrop.props.onPress());
    expect(onClose).toHaveBeenCalled();
  });

  it('cancels on the Android back button', () => {
    const { tree, onClose } = render();
    act(() => tree.root.findByType(Modal).props.onRequestClose());
    expect(onClose).toHaveBeenCalled();
  });

  it('can hide the cancel button', () => {
    const { tree } = render({ showCancel: false });
    expect(texts(tree)).not.toContain('Hủy bỏ');
  });

  it('has no search box unless searchable', () => {
    const { tree } = render();
    expect(searchBars(tree)).toHaveLength(0);
  });

  describe('search', () => {
    const vietnamese = [
      action('Sao chép', { description: 'Chép vào bộ nhớ tạm' }),
      action('Chia sẻ', { description: 'Gửi cho bạn bè' }),
      action('Xóa', { destructive: true }),
    ];

    it('filters by label without needing accents', () => {
      const { tree } = render({ searchable: true, actions: vietnamese });
      act(() => search(tree).props.onChangeText('chia se'));
      expect(texts(tree)).toContain('Chia sẻ');
      expect(texts(tree)).not.toContain('Sao chép');
    });

    it('matches descriptions too', () => {
      const { tree } = render({ searchable: true, actions: vietnamese });
      act(() => search(tree).props.onChangeText('ban be'));
      expect(texts(tree)).toContain('Chia sẻ');
      expect(texts(tree)).not.toContain('Xóa');
    });

    it('ignores case and surrounding spaces', () => {
      const { tree } = render({ searchable: true, actions: vietnamese });
      act(() => search(tree).props.onChangeText('  XÓA '));
      expect(texts(tree)).toContain('Xóa');
      expect(texts(tree)).not.toContain('Chia sẻ');
    });

    it('shows an empty state when nothing matches', () => {
      const { tree } = render({ searchable: true, actions: vietnamese });
      act(() => search(tree).props.onChangeText('zzz'));
      expect(texts(tree)).toContain('Không tìm thấy tùy chọn phù hợp');
    });

    it('shows everything again after clearing', () => {
      const { tree } = render({ searchable: true, actions: vietnamese });
      act(() => search(tree).props.onChangeText('xoa'));
      act(() => search(tree).props.onClear());
      expect(texts(tree)).toEqual(expect.arrayContaining(['Sao chép', 'Chia sẻ', 'Xóa']));
    });

    it('forgets the query when the sheet closes', () => {
      const { tree, rerender } = render({ searchable: true, actions: vietnamese });
      act(() => search(tree).props.onChangeText('xoa'));
      rerender({ visible: false });
      rerender({ visible: true });
      expect(search(tree).props.value).toBe('');
    });

    it('uses the given placeholder', () => {
      const { tree } = render({ searchable: true, searchPlaceholder: 'Find…' });
      expect(search(tree).props.placeholder).toBe('Find…');
    });
  });

  describe('keyboard', () => {
    const SHOW = 'keyboardWillShow';
    const HIDE = 'keyboardWillHide';
    const scroll = (tree: TestRenderer.ReactTestRenderer) =>
      tree.root.findAll(node => node.props.nestedScrollEnabled === true && Array.isArray(node.props.style))[0];
    const maxHeight = (tree: TestRenderer.ReactTestRenderer) => scroll(tree).props.style[1].maxHeight;

    it('hides cancel while the keyboard is open and brings it back after', () => {
      const { tree } = render({ searchable: true });
      act(() => keyboard.emit(SHOW, { endCoordinates: { height: 300 } }));
      expect(texts(tree)).not.toContain('Hủy bỏ');
      act(() => keyboard.emit(HIDE));
      expect(texts(tree)).toContain('Hủy bỏ');
    });

    it('shrinks the list while the keyboard is open', () => {
      const { tree } = render({ searchable: true });
      const before = maxHeight(tree);
      act(() => keyboard.emit(SHOW, { endCoordinates: { height: 300 } }));
      const during = maxHeight(tree);
      expect(during).toBeLessThanOrEqual(220);
      expect(during).toBeGreaterThanOrEqual(120);
      expect(during).toBeLessThan(before);
    });

    it('assumes a keyboard as soon as search gets focus', () => {
      const { tree } = render({ searchable: true });
      act(() => search(tree).props.onFocus());
      expect(texts(tree)).not.toContain('Hủy bỏ');
      act(() => search(tree).props.onBlur());
      expect(texts(tree)).toContain('Hủy bỏ');
    });

    it('keeps a fixed max height when one is given', () => {
      const { tree } = render({ searchable: true, maxHeight: 200 });
      act(() => keyboard.emit(SHOW, { endCoordinates: { height: 300 } }));
      expect(maxHeight(tree)).toBe(200);
    });

    it('stops listening on unmount', () => {
      const { tree } = render();
      act(() => tree.unmount());
      mounted.splice(mounted.indexOf(tree), 1);
      expect(() => keyboard.emit(SHOW, { endCoordinates: { height: 300 } })).not.toThrow();
    });
  });
});
