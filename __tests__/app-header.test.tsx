import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppHeader } from '@/components/common/AppHeader';
import { styles } from '@/components/common/AppHeader/styles';
import type { AppHeaderProps } from '@/components/common/AppHeader/types';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 44, bottom: 30, left: 0, right: 0 }),
}));

let view: TestRenderer.ReactTestRenderer;
const render = (props: Partial<AppHeaderProps> = {}) => {
  const all = { title: 'Inbox', ...props } as AppHeaderProps;
  act(() => {
    view = TestRenderer.create(<AppHeader {...all} />);
  });
  return { update: (next: Partial<AppHeaderProps>) => act(() => view.update(<AppHeader {...all} {...next} />)) };
};
beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', globalContrast: 'normal' } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  useAppStore.setState({ themeMode: 'dark', themeStyle: 'liquid', globalContrast: 'normal' } as never);
});

const t = (key: string) => i18n.t(key);
const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const listed = (node: TestRenderer.ReactTestInstance, piece: object) => ([] as unknown[]).concat(node.props.style).flat(5).includes(piece);
const buttons = () => view.root.findAllByType(TouchableOpacity);
const button = (label: string) => buttons().find(node => node.props.accessibilityLabel === label);
const labels = () => buttons().map(node => node.props.accessibilityLabel);
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const root = () => view.root.findAllByType(View)[0];
const press = (label: string) => act(() => button(label)!.props.onPress());
const searchBar = () => view.root.findAll(node => 'onDebounceChange' in node.props && 'autoFocus' in node.props, { deep: false })[0];
const sheet = () => view.root.findAll(node => 'actions' in node.props && 'visible' in node.props && node.props.onClose, { deep: false })[0];
const has = (piece: object) => view.root.findAllByType(View).some(node => listed(node, piece));
const icon = (onPress = jest.fn()) => ({ icon: <View />, onPress });

describe('AppHeader', () => {
  describe('title', () => {
    it('shows title and subtitle', () => {
      render({ subtitle: '3 new' });
      expect(texts()).toEqual(expect.arrayContaining(['Inbox', '3 new']));
    });

    it('centres the title over the full width, clear of the buttons', () => {
      render({ showBack: true, rightActions: [{ ...icon(), accessibilityLabel: 'Filter' }] });
      const center = view.root.findAll(node => node.type === View && listed(node, styles.centerAbsolute))[0];
      expect(center.props.pointerEvents).toBe('none');
      expect(flat(center.props.style)).toMatchObject({ paddingTop: 44, paddingLeft: 70, paddingRight: 48 });
    });

    it.each([
      [{ showBack: true, backTitle: 'Mail' }, 84],
      [{ showBack: true, backStyle: 'circle' as const }, 44],
      [{ leftAction: <View /> }, 44],
      [{ leftActions: [icon(), icon()] }, 84],
      [{}, 16],
    ])('leaves room on the left for %j', (props, left) => {
      render(props);
      const center = view.root.findAll(node => node.type === View && listed(node, styles.centerAbsolute))[0];
      expect(flat(center.props.style).paddingLeft).toBe(left);
    });

    it('leaves room for capsule actions on the right', () => {
      render({ actionStyle: 'capsule', rightActions: [icon(), icon()], showMore: true });
      const center = view.root.findAll(node => node.type === View && listed(node, styles.centerAbsolute))[0];
      expect(flat(center.props.style).paddingRight).toBe(3 * 32 + 20);
    });

    it('flows the title in line when aligned left', () => {
      render({ titleAlign: 'left' });
      expect(has(styles.centerFlex)).toBe(true);
      expect(has(styles.emptyLeading)).toBe(true);
    });

    it('lets the subtitle align on its own', () => {
      render({ subtitle: 'sub', titleAlign: 'left', subtitleAlign: 'right' });
      const sub = view.root.findAllByType(Text).find(node => node.props.children === 'sub')!;
      expect(listed(sub, styles.textRight)).toBe(true);
    });

    it('replaces the title with custom content', () => {
      render({ centerContent: <Text>Picker</Text> });
      expect(texts()).toContain('Picker');
      expect(texts()).not.toContain('Inbox');
    });
  });

  describe('back', () => {
    it('shows a text back button in the standard header', () => {
      const onBack = jest.fn();
      render({ showBack: true, onBack });
      expect(texts()).toContain(t('common.back'));
      press(t('common.back'));
      expect(onBack).toHaveBeenCalled();
      expect(haptics.light).toHaveBeenCalled();
    });

    it('uses a custom back title', () => {
      render({ showBack: true, backTitle: 'Mail' });
      expect(button('Mail')).toBeDefined();
    });

    it('works without a handler', () => {
      render({ showBack: true });
      expect(() => press(t('common.back'))).not.toThrow();
    });

    it('uses a round button in the frosted capsule header', () => {
      render({ showBack: true, variant: 'frosted-capsule' });
      expect(listed(button(t('common.back'))!, styles.backCircleBtn)).toBe(true);
      expect(texts()).not.toContain(t('common.back'));
    });

    it('takes a custom left element or actions', () => {
      render({ leftActions: [{ ...icon(), accessibilityLabel: 'Menu' }] });
      expect(button('Menu')).toBeDefined();
    });
  });

  describe('right side', () => {
    it('runs a right action with a haptic', () => {
      const onPress = jest.fn();
      render({ rightActions: [{ title: 'Edit', onPress }] });
      press('Edit');
      expect(onPress).toHaveBeenCalled();
      expect(haptics.light).toHaveBeenCalled();
      const label = view.root.findAllByType(Text).find(node => node.props.children === 'Edit')!;
      expect(flat(label.props.style).color).toBeDefined();
    });

    it('colors text actions with the tint', () => {
      render({ rightActions: [{ title: 'Done', onPress: jest.fn() }], tintColor: '#FF0066' });
      const label = view.root.findAllByType(Text).find(node => node.props.children === 'Done')!;
      expect(flat(label.props.style).color).toBe('#FF0066');
    });

    it('disables an action', () => {
      render({ rightActions: [{ ...icon(), accessibilityLabel: 'Share', disabled: true }] });
      expect(button('Share')!.props.disabled).toBe(true);
    });

    it('uses a round icon button outside the standard header', () => {
      render({ variant: 'frosted-capsule', actionStyle: 'individual', rightActions: [{ ...icon(), accessibilityLabel: 'Share' }] });
      expect(listed(button('Share')!, styles.actionCircleBtn)).toBe(true);
    });

    it('lets a custom right element win', () => {
      render({ rightAction: <Text>Custom right</Text>, rightActions: [{ ...icon(), accessibilityLabel: 'Hidden' }] });
      expect(texts()).toContain('Custom right');
      expect(button('Hidden')).toBeUndefined();
    });

    it('groups actions into a capsule with dividers', () => {
      const first = jest.fn();
      render({ actionStyle: 'capsule', rightActions: [{ ...icon(first), accessibilityLabel: 'A' }, { ...icon(), accessibilityLabel: 'B' }] });
      expect(has(styles.capsuleActionGroup)).toBe(true);
      expect(view.root.findAllByType(View).filter(node => listed(node, styles.capsuleActionDivider))).toHaveLength(1);
      press('A');
      expect(first).toHaveBeenCalled();
    });

    it('shows search, actions and more as separate buttons too', () => {
      render({ searchable: true, showMore: true, onMore: jest.fn(), rightActions: [{ ...icon(), accessibilityLabel: 'Mid' }] });
      expect(labels()).toEqual(['Tìm kiếm', 'Mid', t('common.moreOptions')]);
    });

    it('shows the search button on its own', () => {
      render({ searchable: true });
      expect(labels()).toEqual(['Tìm kiếm']);
    });

    it('puts search first and more last in the action list', () => {
      render({ searchable: true, showMore: true, onMore: jest.fn(), actionStyle: 'capsule', rightActions: [{ ...icon(), accessibilityLabel: 'Mid' }] });
      expect(labels()).toEqual(['Tìm kiếm', 'Mid', t('common.moreOptions')]);
    });
  });

  describe('more', () => {
    const moreActions = [{ id: 'a', label: 'Archive', onPress: jest.fn() }];

    it('calls onMore', () => {
      const onMore = jest.fn();
      render({ showMore: true, onMore });
      press(t('common.moreOptions'));
      expect(onMore).toHaveBeenCalled();
    });

    it('opens an action sheet titled after the header', () => {
      render({ showMore: true, moreActions, moreMessage: 'Pick one' });
      expect(sheet().props.visible).toBe(false);
      press(t('common.moreOptions'));
      expect(sheet().props).toMatchObject({ visible: true, title: 'Inbox', message: 'Pick one', actions: moreActions });
      act(() => sheet().props.onClose());
      expect(sheet().props.visible).toBe(false);
    });

    it('uses a separate sheet title', () => {
      render({ showMore: true, moreActions, moreTitle: 'Options' });
      expect(sheet().props.title).toBe('Options');
    });

    it('does nothing without a handler or actions', () => {
      render({ showMore: true });
      expect(() => press(t('common.moreOptions'))).not.toThrow();
      expect(sheet()).toBeUndefined();
    });

    it('uses a round more button outside the standard header', () => {
      render({ showMore: true, variant: 'frosted-capsule', actionStyle: 'individual' });
      expect(listed(button(t('common.moreOptions'))!, styles.actionCircleBtn)).toBe(true);
    });
  });

  describe('search', () => {
    it('opens and closes on its own', () => {
      const onSearchChange = jest.fn();
      const onSearchClear = jest.fn();
      render({ searchable: true, searchValue: 'abc', onSearchChange, onSearchClear });
      press('Tìm kiếm');
      expect(searchBar().props).toMatchObject({ value: 'abc', autoFocus: true, placeholder: 'Tìm kiếm...' });
      press(t('common.cancel'));
      expect(searchBar()).toBeUndefined();
      expect(onSearchChange).toHaveBeenCalledWith('');
      expect(onSearchClear).toHaveBeenCalled();
    });

    it('lets the parent control it', () => {
      const onSearchToggle = jest.fn();
      const { update } = render({ searchable: true, onSearchToggle });
      press('Tìm kiếm');
      expect(onSearchToggle).toHaveBeenCalledWith(true);
      expect(searchBar()).toBeUndefined();
      update({ isSearching: true });
      expect(searchBar()).toBeDefined();
      press('Đóng');
      expect(onSearchToggle).toHaveBeenLastCalledWith(false);
    });

    it('can hide the back and cancel buttons', () => {
      render({ searchable: true, isSearching: true, showSearchBackButton: false, showSearchCancel: false });
      expect(button('Đóng')).toBeUndefined();
      expect(button(t('common.cancel'))).toBeUndefined();
    });

    it('uses a custom cancel label', () => {
      render({ isSearching: true, searchCancelText: 'Done' });
      expect(texts()).toContain('Done');
    });

    it('passes search settings to the bar', () => {
      render({ isSearching: true, searchPlaceholder: 'Find mail', searchAutoFocus: false, searchVariant: 'outline', searchBorderRadius: 6, searchBg: '#111', searchBorderColor: '#222', searchBorderWidth: 2 });
      expect(searchBar().props).toMatchObject({ placeholder: 'Find mail', autoFocus: false, variant: 'outline', borderRadius: 6, backgroundColor: '#111', borderColor: '#222', borderWidth: 2 });
    });

    it.each([
      ['default', 'filled'],
      ['liquid', 'glass'],
    ])('matches the %s theme with a %s bar', (themeStyle, variant) => {
      useAppStore.setState({ themeStyle } as never);
      render({ isSearching: true });
      expect(searchBar().props.variant).toBe(variant);
    });

    it('renders a custom search component', () => {
      render({ isSearching: true, customSearchComponent: <Text>My search</Text> });
      expect(texts()).toContain('My search');
      expect(searchBar()).toBeUndefined();
    });

    it('gives a search render function its value and a close', () => {
      const onSearchChange = jest.fn();
      let api: any;
      render({
        isSearching: true,
        searchValue: 'q',
        onSearchChange,
        renderSearch: helpers => {
          api = helpers;
          return <Text>Rendered</Text>;
        },
      });
      expect(api.searchValue).toBe('q');
      act(() => api.onSearchChange('qq'));
      expect(onSearchChange).toHaveBeenCalledWith('qq');
      act(() => api.closeSearch());
      expect(onSearchChange).toHaveBeenLastCalledWith('');
    });

    it('turns the floating pill into a search pill', () => {
      render({ variant: 'floating-pill', isSearching: true });
      expect(has(styles.dynamicIslandPill)).toBe(true);
      expect(searchBar().props.style).toMatchObject({ height: 34 });
      expect(searchBar().props.borderWidth).toBe(1);
    });

    it('keeps the glass backdrop and plain icon color in the search pill', () => {
      render({ variant: 'floating-pill', isSearching: true });
      expect(view.root.findAll(node => node.props.rimRadius !== undefined, { deep: false }).length).toBeGreaterThan(0);
      const chevron = view.root.findAll(node => node.props.strokeWidth === 2.4 && node.props.size === 18, { deep: false })[0];
      expect(chevron.props.color).not.toBe('#007AFF');
    });

    it('gives one tap of feedback per close, plus one for leaving search', () => {
      render({ isSearching: true, onSearchToggle: jest.fn() });
      press(t('common.cancel'));
      expect(haptics.light).toHaveBeenCalledTimes(2);
    });

    it('can force the bar look in a floating pill', () => {
      render({ variant: 'floating-pill', isSearching: true, searchContainerMode: 'bar' });
      expect(has(styles.searchHeaderRow)).toBe(true);
    });

    it('can force the pill look in a standard header', () => {
      render({ isSearching: true, searchContainerMode: 'pill' });
      expect(has(styles.dynamicIslandPill)).toBe(true);
    });

    it('keeps the normal header when the expansion goes below', () => {
      render({ isSearching: true, expansionPosition: 'bottom' });
      expect(searchBar()).toBeUndefined();
      expect(texts()).toContain('Inbox');
    });
  });

  describe('suggestions', () => {
    const suggestions = [
      { id: '1', label: 'Groceries', sublabel: 'Expense', onPress: jest.fn() },
      { id: '2', label: 'Gym', onPress: jest.fn() },
    ];

    it('filters by the search text, matching sublabels too', () => {
      const { update } = render({ isSearching: true, suggestions, searchValue: 'expense' });
      expect(texts()).toContain('Groceries');
      expect(texts()).not.toContain('Gym');
      update({ searchValue: 'g' });
      expect(texts()).toEqual(expect.arrayContaining(['Groceries', 'Gym']));
    });

    it('runs a suggestion with a haptic', () => {
      render({ isSearching: true, suggestions });
      const row = buttons().find(node => node.findAllByType(Text).some(text => text.props.children === 'Gym'))!;
      act(() => row.props.onPress());
      expect(suggestions[1].onPress).toHaveBeenCalled();
    });

    it('drops the panel when nothing matches', () => {
      render({ isSearching: true, suggestions, searchValue: 'zzz' });
      expect(has(styles.suggestionsDropdown)).toBe(false);
    });

    it('sits below the header with a gap', () => {
      render({ isSearching: true, suggestions, expandedBottomOffset: 20 });
      const panel = view.root.findAllByType(View).find(node => listed(node, styles.suggestionsDropdown))!;
      expect(flat(panel.props.style).top).toBe(48 + 44 + 20);
    });

    it('accepts a suggestion function', () => {
      render({ isSearching: true, searchValue: 'x', searchSuggestions: value => <Text>{`for ${value}`}</Text> });
      expect(texts()).toContain('for x');
    });

    it('accepts suggestion content', () => {
      render({ isSearching: true, searchSuggestions: <Text>Recent</Text> });
      expect(texts()).toContain('Recent');
    });

    it('stays out of the way with an inner-only expansion', () => {
      render({ isSearching: true, suggestions, expansionPosition: 'inner' });
      expect(has(styles.suggestionsDropdown)).toBe(false);
    });
  });

  describe('expansion', () => {
    it('shows custom inner and bottom content when expanded', () => {
      render({ isExpanded: true, expandedInnerContent: <Text>Inner</Text>, expandedBottomContent: <Text>Below</Text> });
      expect(texts()).toEqual(expect.arrayContaining(['Inner', 'Below']));
    });

    it('also accepts the expanded prop', () => {
      render({ expanded: true, expandedInnerContent: <Text>Inner</Text> });
      expect(texts()).toContain('Inner');
    });

    it('gives render functions a close that reports to the parent', () => {
      const onExpandChange = jest.fn();
      let api: any;
      render({
        isExpanded: true,
        onExpandChange,
        renderExpandedInner: helpers => {
          api = helpers;
          return <Text>Inner</Text>;
        },
        renderExpandedBottom: () => <Text>Bottom</Text>,
      });
      expect(api.isExpanded).toBe(true);
      act(() => api.close());
      expect(onExpandChange).toHaveBeenCalledWith(false);
    });

    it('closes search together with the expansion', () => {
      const onSearchToggle = jest.fn();
      const onExpandChange = jest.fn();
      render({ isExpanded: true, isSearching: true, onSearchToggle, onExpandChange });
      press('Đóng');
      expect(onSearchToggle).toHaveBeenCalledWith(false);
      expect(onExpandChange).toHaveBeenCalledWith(false);
    });
  });

  describe('custom header', () => {
    it('replaces the header content', () => {
      render({ customHeader: <Text>Recording</Text> });
      expect(texts()).toContain('Recording');
      expect(texts()).not.toContain('Inbox');
    });

    it('can be switched off by the parent', () => {
      render({ customHeader: <Text>Recording</Text>, isCustomMode: false });
      expect(texts()).toContain('Inbox');
    });

    it('also listens to customMode', () => {
      render({ customHeader: <Text>Recording</Text>, customMode: false });
      expect(texts()).toContain('Inbox');
    });

    it('gives a render function a close', () => {
      const onCustomModeChange = jest.fn();
      let api: any;
      render({
        onCustomModeChange,
        renderCustomHeader: helpers => {
          api = helpers;
          return <Text>Custom</Text>;
        },
      });
      expect(api.insets.top).toBe(44);
      act(() => api.close());
      expect(onCustomModeChange).toHaveBeenCalledWith(false);
    });

    it('can replace only the inside of the floating pill', () => {
      render({ customHeader: <Text>Custom</Text>, variant: 'floating-pill', replacementScope: 'inner' });
      expect(has(styles.dynamicIslandPill)).toBe(true);
    });
  });

  describe('floating pill', () => {
    it('shows the title in the pill', () => {
      render({ variant: 'floating-pill', subtitle: 'sub' });
      expect(has(styles.dynamicIslandPill)).toBe(true);
      expect(texts()).toEqual(expect.arrayContaining(['Inbox', 'sub']));
    });

    it('has a round back button', () => {
      const onBack = jest.fn();
      render({ variant: 'floating-pill', showBack: true, onBack });
      press(t('common.back'));
      expect(onBack).toHaveBeenCalled();
      expect(listed(button(t('common.back'))!, styles.islandBackBtn)).toBe(true);
    });

    it('keeps a spacer when there is nothing on a side', () => {
      render({ variant: 'floating-pill' });
      expect(view.root.findAllByType(View).filter(node => listed(node, styles.islandSpacer))).toHaveLength(2);
    });

    it('shows one left action', () => {
      render({ variant: 'floating-pill', leftActions: [{ ...icon(), accessibilityLabel: 'Menu' }, { ...icon(), accessibilityLabel: 'Other' }] });
      expect(button('Menu')).toBeDefined();
      expect(button('Other')).toBeUndefined();
    });

    it('shows search, actions and more as separate buttons', () => {
      const onMore = jest.fn();
      render({ variant: 'floating-pill', searchable: true, showMore: true, onMore, rightActions: [{ ...icon(), accessibilityLabel: 'Mid' }] });
      expect(labels()).toEqual(['Tìm kiếm', 'Mid', t('common.moreOptions')]);
      press(t('common.moreOptions'));
      expect(onMore).toHaveBeenCalled();
    });

    it('joins several actions into a capsule', () => {
      const action = jest.fn();
      render({ variant: 'floating-pill', actionStyle: 'capsule', rightActions: [{ ...icon(action), accessibilityLabel: 'A' }, { ...icon(), accessibilityLabel: 'B' }] });
      expect(has(styles.islandCapsuleGroup)).toBe(true);
      press('A');
      expect(action).toHaveBeenCalled();
    });

    it('lets a custom right element win', () => {
      render({ variant: 'floating-pill', rightAction: <Text>R</Text> });
      expect(texts()).toContain('R');
    });

    it('opens the more sheet from the pill', () => {
      render({ variant: 'floating-pill', showMore: true, moreActions: [{ id: 'a', label: 'A', onPress: jest.fn() }] });
      press(t('common.moreOptions'));
      expect(sheet().props.visible).toBe(true);
    });

    it('shows custom center content', () => {
      render({ variant: 'floating-pill', centerContent: <Text>Center</Text> });
      expect(texts()).toContain('Center');
    });
  });

  describe('frame', () => {
    it('adds the top inset to the height', () => {
      render({ size: 'md' });
      expect(flat(root().props.style).paddingTop).toBe(44);
    });

    it('pads for the bottom inset when placed at the bottom', () => {
      render({ placement: 'bottom' });
      expect(flat(root().props.style).paddingBottom).toBe(30);
      expect(listed(root(), styles.borderTopLight)).toBe(true);
    });

    it('grows freely when there is bottom content', () => {
      render({ bottomContent: <Text>Tabs</Text> });
      expect(flat(root().props.style).minHeight).toBe(48 + 44);
      expect(texts()).toContain('Tabs');
    });

    it('draws a bottom border in the standard header', () => {
      render();
      expect(listed(root(), styles.borderBottomLight)).toBe(true);
    });

    it('uses a stronger border in high contrast', () => {
      render({ contrast: 'high' });
      expect(listed(root(), styles.borderBottomHighLight)).toBe(true);
    });

    it('drops border and background when transparent', () => {
      render({ transparent: true });
      expect(listed(root(), styles.borderBottomLight)).toBe(false);
      expect(has(styles.backgroundLayer)).toBe(false);
    });

    it('paints a custom background', () => {
      render({ backgroundColor: '#123456' });
      const layer = view.root.findAllByType(View).find(node => listed(node, styles.backgroundLayer))!;
      expect(flat(layer.props.style).backgroundColor).toBeDefined();
    });

    it('renders children below', () => {
      render({ children: <Text>Child</Text> });
      expect(texts()).toContain('Child');
    });
  });

  it('exposes its parts', () => {
    expect(AppHeader.ActionGroup).toBeDefined();
    expect(AppHeader.BackButton).toBeDefined();
    expect(AppHeader.Title).toBeDefined();
    expect(AppHeader.SearchRow).toBeDefined();
    expect(AppHeader.Dropdown).toBeDefined();
    expect(AppHeader.Container).toBeDefined();
  });
});
