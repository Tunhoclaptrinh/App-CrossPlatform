import React from 'react';
import { Keyboard, Modal, Platform, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppSelect } from '@/components/common/AppSelect';
import type { AppSelectOption, AppSelectProps } from '@/components/common/AppSelect/types';
import { styles } from '@/components/common/AppSelect/styles';

const OPTIONS: AppSelectOption<string>[] = [
  { label: 'Ăn uống', value: 'food', sublabel: 'Cà phê, nhà hàng' },
  { label: 'Đi lại', value: 'travel' },
  { label: 'Hoá đơn', value: 'bills', disabled: true },
];
const many = (count: number): AppSelectOption<string>[] => Array.from({ length: count }, (_, i) => ({ label: `Item ${i}`, value: `v${i}` }));

type KeyboardListener = (event: { endCoordinates?: { height: number } }) => void;
let keyboard: Record<string, KeyboardListener>;
let view: TestRenderer.ReactTestRenderer;
const render = (props: Partial<AppSelectProps<string>> = {}) => {
  const onSelect = jest.fn();
  act(() => {
    view = TestRenderer.create(<AppSelect<string> options={OPTIONS} onSelect={onSelect} {...props} />);
  });
  return { onSelect: (props.onSelect as jest.Mock) ?? onSelect };
};
beforeEach(() => {
  keyboard = {};
  jest.spyOn(Keyboard, 'addListener').mockImplementation(((event: string, listener: KeyboardListener) => {
    keyboard[event] = listener;
    return { remove: jest.fn() };
  }) as never);
  jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  useAppStore.setState({ reduceMotion: false });
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const trigger = () => view.root.findAllByType(TouchableOpacity)[0];
const modal = () => view.root.findByType(Modal);
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const open = () => act(() => trigger().props.onPress());
const option = (label: string) =>
  view.root.findAllByType(TouchableOpacity).find(node => node.findAllByType(Text).some(text => text.props.children === label))!;
const search = () => view.root.findAll(node => node.props.debounceDelay === 100 && 'onFocus' in node.props, { deep: false })[0];
const sheet = () => view.root.findAllByType(View).find(node => ([] as unknown[]).concat(node.props.style).flat(3).includes(styles.sheetContainer))!;
/** Extra bottom padding the sheet adds for the keyboard, or undefined when there is none. */
const sheetPadding = () => {
  const padding = flat(sheet().props.style).paddingBottom;
  return padding === flat(styles.sheetContainer).paddingBottom ? undefined : padding;
};
const backdrop = () => view.root.findAll(node => node.props.accessibilityLabel === 'Đóng' && node.props.onPress)[0];

describe('AppSelect', () => {
  describe('trigger', () => {
    it('shows the placeholder until something is chosen', () => {
      render({ placeholder: 'Pick a category' });
      expect(texts()).toContain('Pick a category');
    });

    it('shows the chosen label', () => {
      render({ value: 'travel' });
      expect(texts()).toContain('Đi lại');
    });

    it('shows a label and an error', () => {
      render({ label: 'Category', error: 'Required' });
      expect(texts()).toEqual(expect.arrayContaining(['Category', 'Required']));
    });

    it('opens with a light haptic', () => {
      render();
      expect(modal().props.visible).toBe(false);
      open();
      expect(modal().props.visible).toBe(true);
      expect(haptics.light).toHaveBeenCalled();
    });

    it('stays shut when disabled', () => {
      render({ disabled: true });
      expect(trigger().props.disabled).toBe(true);
      open();
      expect(modal().props.visible).toBe(false);
    });
  });

  describe('sheet', () => {
    it('is titled after the sheet title, then the label, then the placeholder', () => {
      render({ sheetTitle: 'Choose', label: 'Category' });
      open();
      expect(texts()).toContain('Choose');
    });

    it('lists every option with its sublabel', () => {
      render();
      open();
      expect(texts()).toEqual(expect.arrayContaining(['Ăn uống', 'Cà phê, nhà hàng', 'Đi lại', 'Hoá đơn']));
    });

    it('picks an option and closes', () => {
      const { onSelect } = render();
      open();
      act(() => option('Đi lại').props.onPress());
      expect(onSelect).toHaveBeenCalledWith('travel');
      expect(Keyboard.dismiss).toHaveBeenCalled();
      expect(modal().props.visible).toBe(false);
    });

    it('ignores a disabled option', () => {
      const { onSelect } = render();
      open();
      expect(option('Hoá đơn').props.disabled).toBe(true);
      act(() => option('Hoá đơn').props.onPress());
      expect(onSelect).not.toHaveBeenCalled();
      expect(modal().props.visible).toBe(true);
    });

    it('closes from the backdrop, the X and the back button', () => {
      render();
      open();
      act(() => backdrop().props.onPress());
      expect(modal().props.visible).toBe(false);
      open();
      const close = view.root.findAllByType(TouchableOpacity).find(node => !node.findAllByType(Text).length && node !== trigger())!;
      act(() => close.props.onPress());
      expect(modal().props.visible).toBe(false);
      open();
      act(() => modal().props.onRequestClose());
      expect(modal().props.visible).toBe(false);
    });

    it('skips the fade when motion is reduced', () => {
      useAppStore.setState({ reduceMotion: true });
      render();
      expect(modal().props.animationType).toBe('none');
    });
  });

  describe('search', () => {
    it('appears on its own for long lists', () => {
      render({ options: many(8) });
      open();
      expect(search()).toBeDefined();
    });

    it('stays off for short lists unless asked', () => {
      render();
      open();
      expect(search()).toBeUndefined();
      act(() => view.unmount());
      render({ searchable: true, searchPlaceholder: 'Find' });
      open();
      expect(search().props.placeholder).toBe('Find');
    });

    it('can be turned off for long lists', () => {
      render({ options: many(10), searchable: false });
      open();
      expect(search()).toBeUndefined();
    });

    it('matches labels and sublabels without accents', () => {
      render({ searchable: true });
      open();
      act(() => search().props.onChangeText('ca phe'));
      expect(texts()).toContain('Ăn uống');
      expect(texts()).not.toContain('Đi lại');
      act(() => search().props.onChangeText('di lai'));
      expect(texts()).toContain('Đi lại');
    });

    it('says when nothing matches', () => {
      render({ searchable: true });
      open();
      act(() => search().props.onChangeText('zzz'));
      expect(texts()).toContain('Không tìm thấy mục phù hợp');
    });

    it('clears the query from the search bar and when reopened', () => {
      render({ searchable: true });
      open();
      act(() => search().props.onChangeText('zzz'));
      act(() => search().props.onClear());
      expect(texts()).toContain('Đi lại');
      act(() => search().props.onChangeText('zzz'));
      act(() => modal().props.onRequestClose());
      open();
      expect(search().props.value).toBe('');
    });
  });

  describe('keyboard', () => {
    const show = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hide = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    it('lifts the sheet above the keyboard', () => {
      render({ searchable: true });
      open();
      act(() => keyboard[show]({ endCoordinates: { height: 300 } }));
      expect(sheetPadding()).toBe(328);
      act(() => keyboard[hide]({}));
      expect(sheetPadding()).toBeUndefined();
    });

    it('guesses the keyboard height as soon as search is focused', () => {
      render({ searchable: true });
      open();
      act(() => search().props.onFocus());
      expect(sheetPadding()).toBeGreaterThan(28);
      act(() => search().props.onBlur());
      expect(sheetPadding()).toBeUndefined();
    });

    it('treats a missing height as closed', () => {
      render({ searchable: true });
      open();
      act(() => keyboard[show]({}));
      expect(sheetPadding()).toBeUndefined();
    });

    it('stops listening when unmounted', () => {
      render();
      const subscriptions = (Keyboard.addListener as jest.Mock).mock.results.map(result => result.value);
      act(() => view.unmount());
      subscriptions.forEach(sub => expect(sub.remove).toHaveBeenCalled());
    });
  });
});
