import React from 'react';
import { ActivityIndicator, Animated, FlatList, PanResponder, RefreshControl, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { ChevronLeft } from 'lucide-react-native';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppHeader } from '@/components/common/AppHeader';
import { styles as headerStyles } from '@/components/common/AppHeader/styles';
import type { AppHeaderAction, AppHeaderExpansionHelpers, AppHeaderCustomHelpers, AppHeaderProps } from '@/components/common/AppHeader/types';
import { HeaderActionGroup } from '@/components/common/AppHeader/components/HeaderActionGroup';
import { AppBottomNav } from '@/components/common/AppBottomNav';
import { styles as navStyles } from '@/components/common/AppBottomNav/styles';
import type { AppBottomNavProps, BottomNavItem } from '@/components/common/AppBottomNav/types';
import { AppScrollView } from '@/components/common/AppScrollView';
import type { AppScrollViewProps } from '@/components/common/AppScrollView/types';
import { OptimizedList } from '@/components/common/OptimizedList/OptimizedList';
import { LiquidGlassBackdrop } from '@/components/common/LiquidGlassBackdrop/LiquidGlassBackdrop';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 44, bottom: 30, left: 0, right: 0 }),
}));

type Style = Record<string, unknown>;
const flat = (style: unknown): Style =>
  Array.isArray(style)
    ? style.reduce<Style>((acc, item) => ({ ...acc, ...flat(item) }), {})
    : style && typeof style === 'object' ? (style as Style) : {};
const listed = (node: TestRenderer.ReactTestInstance, piece: unknown) =>
  ([] as unknown[]).concat(node.props.style).flat(6).includes(piece);

const mounted: TestRenderer.ReactTestRenderer[] = [];
let tree: TestRenderer.ReactTestRenderer;
const mount = (element: React.ReactElement) => {
  act(() => {
    tree = TestRenderer.create(element);
  });
  mounted.push(tree);
  return tree;
};
const texts = () => tree.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const has = (piece: unknown) => tree.root.findAllByType(View).some(node => listed(node, piece));
const buttons = () => tree.root.findAllByType(TouchableOpacity);
const button = (label: string) => buttons().find(node => node.props.accessibilityLabel === label)!;

const STORE = {
  themeMode: 'light',
  themeStyle: 'default',
  globalContrast: 'normal',
  radiusPreset: 'smooth',
  reduceMotion: false,
} as const;

beforeAll(async () => {
  await i18n.changeLanguage('en');
});
afterAll(async () => {
  await i18n.changeLanguage('vi');
});
beforeEach(() => {
  useAppStore.setState(STORE);
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'medium').mockImplementation(() => undefined);
});
afterEach(() => {
  act(() => mounted.splice(0).forEach(item => item.unmount()));
  useAppStore.setState({ ...STORE, themeMode: 'dark', themeStyle: 'liquid' });
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const icon = (overrides: Partial<AppHeaderAction> = {}): AppHeaderAction => ({ icon: <View />, onPress: jest.fn(), ...overrides });

describe('AppHeader branches', () => {
  const header = (props: Partial<AppHeaderProps> = {}) => mount(<AppHeader title="Inbox" {...props} />);
  const root = () => tree.root.findAllByType(View)[0];
  const sheet = () => tree.root.findAll(node => 'actions' in node.props && 'visible' in node.props && node.props.onClose, { deep: false })[0];
  const searchBar = () => tree.root.findAll(node => 'onDebounceChange' in node.props && 'autoFocus' in node.props, { deep: false })[0];
  const searchRow = () => tree.root.findAll(node => 'isPillMode' in node.props && 'cancelText' in node.props, { deep: false })[0];
  const dropdown = () => tree.root.findAll(node => 'expansionHelpers' in node.props && 'top' in node.props, { deep: false })[0];

  describe('border', () => {
    it.each([
      ['bottom', 'high', 'dark', 'borderTopHighDark'],
      ['bottom', 'high', 'light', 'borderTopHighLight'],
      ['bottom', 'normal', 'dark', 'borderTopDark'],
      ['bottom', 'normal', 'light', 'borderTopLight'],
      ['top', 'high', 'dark', 'borderBottomHighDark'],
      ['top', 'high', 'light', 'borderBottomHighLight'],
      ['top', 'normal', 'dark', 'borderBottomDark'],
      ['top', 'normal', 'light', 'borderBottomLight'],
    ] as const)('placement %p, contrast %p, %p mode uses %p', (placement, contrast, themeMode, key) => {
      useAppStore.setState({ themeMode });
      header({ placement, contrast });
      expect(listed(root(), headerStyles[key])).toBe(true);
    });

    it('lets borderBottom override the variant default', () => {
      header({ borderBottom: false });
      expect(listed(root(), headerStyles.borderBottomLight)).toBe(false);
      act(() => tree.update(<AppHeader title="Inbox" variant="frosted-capsule" borderBottom />));
      expect(listed(root(), headerStyles.borderBottomLight)).toBe(true);
    });
  });

  describe('radius', () => {
    it('caps island buttons at 16 and keeps the pill radius', () => {
      header({ variant: 'floating-pill', borderRadius: 30, showBack: true });
      const pill = tree.root.findAll(node => node.type === View && listed(node, headerStyles.dynamicIslandPill))[0];
      expect(flat(pill.props.style).borderRadius).toBe(30);
      expect(flat(button('Back').props.style).borderRadius).toBe(16);
    });

    it('uses a custom radius for capsule actions and the circle back button', () => {
      header({ variant: 'frosted-capsule', borderRadius: 25, showBack: true, rightActions: [icon(), icon()] });
      const group = tree.root.findAll(node => node.type === View && listed(node, headerStyles.capsuleActionGroup))[0];
      expect(flat(group.props.style).borderRadius).toBe(25);
      expect(flat(button('Back').props.style).borderRadius).toBe(19);
    });

    it('follows the control radius when the preset is not a pill', () => {
      useAppStore.setState({ radiusPreset: 'standard' });
      header({ variant: 'frosted-capsule', showBack: true, rightActions: [icon(), icon()] });
      const group = tree.root.findAll(node => node.type === View && listed(node, headerStyles.capsuleActionGroup))[0];
      expect(flat(group.props.style).borderRadius).toBe(12);
      expect(flat(button('Back').props.style).borderRadius).toBe(12);
    });
  });

  describe('pill shadow', () => {
    it('lifts the pill with a liquid surface in the liquid style', () => {
      useAppStore.setState({ themeStyle: 'liquid' });
      header({ variant: 'floating-pill', shadowLevel: 'strong' });
      const pill = tree.root.findAll(node => node.type === View && listed(node, headerStyles.dynamicIslandPill))[0];
      expect(flat(pill.props.style).borderWidth).toBe(0);
    });

    it('flattens the pill outside the liquid style', () => {
      header({ variant: 'floating-pill', shadowLevel: 'flat' });
      expect(has(headerStyles.islandFlat)).toBe(true);
    });
  });

  describe('actions in the bar', () => {
    it('draws icon-only actions as dark circles on a non-standard bar', () => {
      useAppStore.setState({ themeMode: 'dark' });
      header({ variant: 'frosted-capsule', actionStyle: 'individual', rightActions: [icon({ accessibilityLabel: 'Filter' })], showMore: true });
      expect(listed(button('Filter'), headerStyles.actionCircleBtnDark)).toBe(true);
      expect(listed(button('More options'), headerStyles.actionCircleBtnDark)).toBe(true);
    });

    it('dims a disabled capsule action', () => {
      header({ actionStyle: 'capsule', rightActions: [icon({ accessibilityLabel: 'A', disabled: true }), icon({ accessibilityLabel: 'B' })] });
      expect(listed(button('A'), headerStyles.actionDisabled)).toBe(true);
      expect(listed(button('B'), headerStyles.actionDisabled)).toBe(false);
    });

    it('labels capsule actions by title when there is no label', () => {
      header({ actionStyle: 'capsule', rightActions: [icon({ title: 'Save' }), icon({ title: 'Edit' })] });
      expect(button('Save')).toBeDefined();
    });

    it.each([
      ['standard', 'dark', 'capsuleStandardDark', 'capsuleActionDividerDark'],
      ['frosted-capsule', 'dark', 'capsuleActionGroupDark', 'capsuleActionDividerDark'],
      ['frosted-capsule', 'light', 'capsuleActionGroupLight', 'capsuleActionDividerLight'],
    ] as const)('capsule on %p in %p mode uses %p', (variant, themeMode, group, divider) => {
      useAppStore.setState({ themeMode });
      header({ variant, actionStyle: 'capsule', rightActions: [icon(), icon()] });
      expect(has(headerStyles[group])).toBe(true);
      expect(has(headerStyles[divider])).toBe(true);
    });
  });

  describe('standard / capsule layout', () => {
    it('adds a frosted backdrop when glass is on', () => {
      const backdrops = () => tree.root.findAll(node => node.type === (LiquidGlassBackdrop as unknown as { type: unknown }).type);
      header({ glass: true });
      expect(backdrops()).toHaveLength(1);
      act(() => tree.update(<AppHeader title="Inbox" />));
      expect(backdrops()).toHaveLength(0);
    });

    it('colours the circle back button for dark mode and a tint', () => {
      useAppStore.setState({ themeMode: 'dark' });
      header({ showBack: true, backStyle: 'circle' });
      expect(listed(button('Back'), headerStyles.backCircleBtnDark)).toBe(true);
      expect(tree.root.findByType(ChevronLeft).props.color).toBe('#FFFFFF');
      act(() => tree.update(<AppHeader title="Inbox" showBack backStyle="circle" tintColor="#f0f" />));
      expect(tree.root.findByType(ChevronLeft).props.color).toBe('#f0f');
    });

    it('hides the back text on a non-standard bar without a back title', () => {
      header({ variant: 'frosted-capsule', showBack: true, backStyle: 'text' });
      expect(texts()).not.toContain('Back');
      act(() => tree.update(<AppHeader title="Inbox" variant="frosted-capsule" showBack backStyle="text" backTitle="Mail" />));
      expect(texts()).toContain('Mail');
    });

    it('aligns title right and subtitle left', () => {
      header({ titleAlign: 'right', subtitle: 'sub', subtitleAlign: 'left' });
      const title = tree.root.findAllByType(Text).find(node => node.props.children === 'Inbox')!;
      const sub = tree.root.findAllByType(Text).find(node => node.props.children === 'sub')!;
      expect(listed(title, headerStyles.textRight)).toBe(true);
      expect(listed(sub, headerStyles.textLeft)).toBe(true);
      expect(has(headerStyles.alignRight)).toBe(true);
    });

    it('renders without a title', () => {
      header({ title: undefined, subtitle: 'only' });
      expect(texts()).toEqual(['only']);
    });

    it('opens the action sheet from the more button and closes it', () => {
      header({ showMore: true, moreActions: [{ id: 'a', label: 'Archive', onPress: jest.fn() }] });
      act(() => { button('More options').props.onPress(); });
      expect(sheet().props.visible).toBe(true);
      act(() => { sheet().props.onClose(); });
      expect(sheet().props.visible).toBe(false);
    });
  });

  describe('dynamic island', () => {
    const island = (props: Partial<AppHeaderProps> = {}) => header({ variant: 'floating-pill', ...props });

    it('shows a left action and right-aligned title', () => {
      island({ leftAction: <Text>L</Text>, titleAlign: 'right', subtitle: 'sub' });
      expect(texts()).toEqual(expect.arrayContaining(['L', 'Inbox', 'sub']));
      const title = tree.root.findAllByType(Text).find(node => node.props.children === 'Inbox')!;
      const sub = tree.root.findAllByType(Text).find(node => node.props.children === 'sub')!;
      expect(listed(title, headerStyles.textRight)).toBe(true);
      expect(listed(sub, headerStyles.textRight)).toBe(true);
    });

    it('aligns the subtitle left on its own and copes with no title', () => {
      island({ title: undefined, subtitle: 'sub', subtitleAlign: 'left' });
      const sub = tree.root.findAllByType(Text).find(node => node.props.children === 'sub')!;
      expect(listed(sub, headerStyles.textLeft)).toBe(true);
      expect(texts()).toEqual(['sub']);
    });

    it('groups actions into a dark capsule with dividers', () => {
      useAppStore.setState({ themeMode: 'dark' });
      const onPress = jest.fn();
      island({ actionStyle: 'capsule', rightActions: [icon({ title: 'Share', onPress }), icon({ accessibilityLabel: 'Off', disabled: true })] });
      expect(has(headerStyles.islandCapsuleGroupDark)).toBe(true);
      expect(has(headerStyles.islandCapsuleDividerDark)).toBe(true);
      expect(listed(button('Off'), headerStyles.actionDisabled)).toBe(true);
      act(() => { button('Share').props.onPress(); });
      expect(onPress).toHaveBeenCalled();
    });

    it('labels individual island actions by title and dims disabled ones', () => {
      island({ rightActions: [icon({ title: 'Share' }), icon({ accessibilityLabel: 'Off', disabled: true })] });
      expect(button('Share')).toBeDefined();
      expect(listed(button('Off'), headerStyles.actionDisabled)).toBe(true);
    });

    it('docks bottom content and closes its action sheet', () => {
      island({ bottomContent: <Text>Chips</Text>, showMore: true, moreActions: [{ id: 'a', label: 'Archive', onPress: jest.fn() }] });
      expect(texts()).toContain('Chips');
      act(() => { button('More options').props.onPress(); });
      expect(sheet().props.visible).toBe(true);
      act(() => { sheet().props.onClose(); });
      expect(sheet().props.visible).toBe(false);
    });
  });

  describe('search', () => {
    it('uses the glass look in the dark glass theme', () => {
      useAppStore.setState({ themeMode: 'dark', themeStyle: 'liquid' });
      header({ searchable: true, isSearching: true });
      expect(searchBar().props).toMatchObject({
        variant: 'glass',
        backgroundColor: 'rgba(30, 41, 59, 0.75)',
        borderColor: 'rgba(255, 255, 255, 0.22)',
      });
    });

    it('uses the light glass look', () => {
      useAppStore.setState({ themeStyle: 'liquid' });
      header({ searchable: true, isSearching: true });
      expect(searchBar().props).toMatchObject({ backgroundColor: 'rgba(255, 255, 255, 0.78)', borderColor: 'rgba(255, 255, 255, 0.85)' });
    });

    it('gives renderSearch a change handler that is safe without onSearchChange', () => {
      let api: { onSearchChange: (text: string) => void } | undefined;
      header({
        isSearching: true,
        renderSearch: helpers => {
          api = helpers;
          return <Text>Mine</Text>;
        },
      });
      expect(() => act(() => { api!.onSearchChange('x'); })).not.toThrow();
      const onSearchChange = jest.fn();
      act(() => tree.update(
        <AppHeader title="Inbox" isSearching onSearchChange={onSearchChange} renderSearch={helpers => { api = helpers; return <Text>Mine</Text>; }} />,
      ));
      act(() => { api!.onSearchChange('y'); });
      expect(onSearchChange).toHaveBeenCalledWith('y');
    });

    it('passes custom pill search colours through', () => {
      header({ variant: 'floating-pill', isSearching: true, searchBg: '#111', searchBorderColor: '#222', searchBorderWidth: 2 });
      expect(searchBar().props).toMatchObject({ backgroundColor: '#111', borderColor: '#222', borderWidth: 2 });
    });

    it('uses dark defaults for the pill search and its icons', () => {
      useAppStore.setState({ themeMode: 'dark' });
      header({ variant: 'floating-pill', isSearching: true, bottomContent: <Text>Chips</Text> });
      expect(searchBar().props).toMatchObject({ backgroundColor: 'rgba(255, 255, 255, 0.08)', borderColor: 'rgba(255, 255, 255, 0.12)', borderWidth: 1 });
      expect(searchRow().props.iconColor).toBe('#FFFFFF');
      expect(texts()).toContain('Chips');
    });

    it('floats the search bar on a capsule header and keeps bottom content', () => {
      header({ variant: 'frosted-capsule', isSearching: true, bottomContent: <Text>Chips</Text> });
      expect(listed(root(), headerStyles.floatingContainer)).toBe(true);
      expect(texts()).toContain('Chips');
    });

    it('defaults the dropdown offset when given null', () => {
      header({ isSearching: true, expandedBottomOffset: null as never });
      expect(dropdown().props.top).toBe(48 + 44 + 14);
    });
  });

  describe('expansion helpers', () => {
    it('forwards search changes only when a handler exists', () => {
      let api: AppHeaderExpansionHelpers | undefined;
      const renderExpandedInner = (helpers: AppHeaderExpansionHelpers) => {
        api = helpers;
        return <Text>Inner</Text>;
      };
      header({ isExpanded: true, renderExpandedInner });
      expect(() => act(() => { api!.onSearchChange!('a'); })).not.toThrow();
      const onSearchChange = jest.fn();
      act(() => tree.update(<AppHeader title="Inbox" isExpanded renderExpandedInner={renderExpandedInner} onSearchChange={onSearchChange} />));
      act(() => { api!.onSearchChange!('b'); });
      expect(onSearchChange).toHaveBeenCalledWith('b');
    });
  });

  describe('custom header', () => {
    it('closes with a haptic even without a mode handler', () => {
      let api: AppHeaderCustomHelpers | undefined;
      header({ renderCustomHeader: helpers => { api = helpers; return <Text>Custom</Text>; } });
      act(() => { api!.close(); });
      expect(haptics.light).toHaveBeenCalled();
      expect(texts()).toContain('Custom');
    });

    it('draws a dark island around inner custom content with bottom content', () => {
      useAppStore.setState({ themeMode: 'dark' });
      header({ customHeader: <Text>Custom</Text>, variant: 'floating-pill', replacementScope: 'inner', bottomContent: <Text>Chips</Text> });
      expect(has(headerStyles.dynamicIslandPillDark)).toBe(true);
      expect(texts()).toEqual(expect.arrayContaining(['Custom', 'Chips']));
    });

    it('floats full custom content on a transparent header with bottom content', () => {
      header({ customHeader: <Text>Custom</Text>, transparent: true, bottomContent: <Text>Chips</Text> });
      expect(listed(root(), headerStyles.floatingContainer)).toBe(true);
      expect(texts()).toEqual(expect.arrayContaining(['Custom', 'Chips']));
    });
  });
});

describe('HeaderActionGroup branches', () => {
  const group = (props: Partial<React.ComponentProps<typeof HeaderActionGroup>>) => mount(<HeaderActionGroup actions={[]} {...props} />);
  const actions = () => [
    { icon: <View />, title: 'Share', onPress: jest.fn() },
    { icon: <View />, accessibilityLabel: 'Off', onPress: jest.fn(), disabled: true },
  ];

  it('builds a dark island capsule with keys by index', () => {
    group({ actions: actions(), variant: 'floating-pill', style: 'capsule', isDark: true });
    expect(has(headerStyles.islandCapsuleGroupDark)).toBe(true);
    expect(has(headerStyles.islandCapsuleDividerDark)).toBe(true);
    expect(button('Share')).toBeDefined();
    expect(listed(button('Off'), headerStyles.actionDisabled)).toBe(true);
  });

  it('builds individual island buttons', () => {
    group({ actions: actions(), variant: 'floating-pill' });
    expect(button('Share')).toBeDefined();
    expect(listed(button('Off'), headerStyles.actionDisabled)).toBe(true);
  });

  it('builds a dark capsule group with dividers', () => {
    group({ actions: actions(), style: 'capsule', variant: 'frosted-capsule', isDark: true });
    expect(has(headerStyles.capsuleActionDividerDark)).toBe(true);
    expect(button('Share')).toBeDefined();
    expect(listed(button('Off'), headerStyles.actionDisabled)).toBe(true);
  });

  it('draws light circles for icon-only actions off the standard bar', () => {
    group({ actions: [{ icon: <View />, accessibilityLabel: 'Go', onPress: jest.fn() }], variant: 'frosted-capsule' });
    expect(listed(button('Go'), headerStyles.actionCircleBtnLight)).toBe(true);
  });
});

describe('AppBottomNav branches', () => {
  const ITEMS: BottomNavItem[] = ['home', 'search', 'inbox'].map(key => ({ key, label: key, icon: <View /> }));
  const nav = (props: Partial<AppBottomNavProps> = {}) =>
    mount(<AppBottomNav items={ITEMS} activeKey="home" onChange={jest.fn()} {...props} />);
  const items = () => tree.root.findAll(node => node.props.item && node.props.onLayout && 'isActive' in node.props, { deep: false });
  const measure = (key: string, x: number, width: number) =>
    act(() => {
      items().find(node => node.props.item.key === key)!.props.onLayout({ nativeEvent: { layout: { x, y: 0, width, height: 50 } } });
    });
  const slider = () => tree.root.findAllByType(Animated.View).find(node => listed(node, navStyles.slidingIndicatorPill))!;
  const outer = () => tree.root.findAllByType(View)[0];

  it('keeps the layout state when an item reports the same size again', () => {
    nav({ indicatorStyle: 'pill' });
    measure('home', 0, 80);
    const before = slider().props.style;
    measure('home', 0, 80);
    expect(slider().props.style).toBe(before);
  });

  it('uses a custom indicator radius and inset', () => {
    nav({ indicatorStyle: 'pill', indicatorBorderRadius: 6, indicatorInset: 2 });
    measure('home', 0, 80);
    expect(flat(slider().props.style)).toMatchObject({ borderRadius: 6, top: 2, bottom: 32 });
  });

  it('clears the top inset for a top standard bar and skips it without safe area', () => {
    nav({ indicatorStyle: 'pill', placement: 'top' });
    measure('home', 0, 80);
    expect(flat(slider().props.style)).toMatchObject({ top: 44 + 3.5, bottom: 3.5 });
    act(() => tree.update(<AppBottomNav items={ITEMS} activeKey="home" onChange={jest.fn()} indicatorStyle="pill" placement="top" safeArea={false} />));
    expect(flat(slider().props.style).top).toBe(3.5);
  });

  it('tints the indicator lighter in light mode', () => {
    nav({ indicatorStyle: 'pill', activeColor: '#112233' });
    measure('home', 0, 80);
    expect(flat(slider().props.style).backgroundColor).toBe('#11223324');
  });

  it('treats a null maxItems like the default cap in menu mode', () => {
    nav({ mode: 'menu', maxItems: null as never });
    expect(items()).toHaveLength(3);
  });

  it('shows every tab for a null maxItems in tabs mode', () => {
    nav({ maxItems: null as never });
    expect(items()).toHaveLength(3);
  });

  it.each([
    ['floating-pill', 'floatingPillLight'],
    ['frosted-glass', 'frostedGlassLight'],
  ] as const)('%p uses %p in light mode', (variant, key) => {
    nav({ variant });
    expect(has(navStyles[key])).toBe(true);
  });

  it('uses the light high-contrast outline', () => {
    nav({ contrast: 'high' });
    expect(has(navStyles.contrastHighLight)).toBe(true);
  });

  it('pads a floating top bar from the top and puts top content under it', () => {
    nav({ variant: 'floating-pill', placement: 'top', topContent: <Text>Player</Text> });
    expect(listed(outer(), navStyles.floatingWrapperTop)).toBe(true);
    expect(flat(outer().props.style).paddingTop).toBe(44);
    expect(texts()[texts().length - 1]).toBe('Player');
    const wrapper = tree.root.findAll(node => node.type === View && listed(node, navStyles.topContentWrapperBelow));
    expect(wrapper).toHaveLength(1);
  });

  describe('custom replacement', () => {
    it('floats light custom content at the top with top content below', () => {
      nav({ variant: 'floating-pill', placement: 'top', customBottomNav: <Text>Custom</Text>, topContent: <Text>Player</Text> });
      expect(listed(outer(), navStyles.floatingWrapperTop)).toBe(true);
      expect(flat(outer().props.style).paddingTop).toBe(44);
      expect(has(navStyles.floatingPillLight)).toBe(true);
      expect(texts()).toEqual(['Custom', 'Player']);
    });

    it('puts a standard top custom bar under the inset with top content below', () => {
      nav({ placement: 'top', customBottomNav: <Text>Custom</Text>, topContent: <Text>Player</Text> });
      const bar = tree.root.findAll(node => node.type === View && listed(node, navStyles.container))[0];
      expect(flat(bar.props.style)).toMatchObject({ paddingTop: 44 });
      expect(listed(bar, navStyles.standardContainerTop)).toBe(true);
      expect(texts()).toEqual(['Custom', 'Player']);
    });
  });
});

describe('AppScrollView branches', () => {
  type PanConfig = Parameters<typeof PanResponder.create>[0];
  let pan: PanConfig | undefined;
  beforeEach(() => {
    jest.useFakeTimers();
    pan = undefined;
    const create = PanResponder.create;
    jest.spyOn(PanResponder, 'create').mockImplementation(config => {
      pan = config;
      return create(config);
    });
  });
  const scrollView = (props: Partial<AppScrollViewProps> = {}) =>
    mount(<AppScrollView {...props}><Text>Content</Text></AppScrollView>);
  const container = () => tree.root.findAll(node => node.type === View && node.props.onLayout)[0];
  const scroller = () => tree.root.findByType(ScrollView);
  const size = (viewport: number, content: number, horizontal = false) => {
    act(() => {
      container().props.onLayout({ nativeEvent: { layout: horizontal ? { x: 0, y: 0, width: viewport, height: 50 } : { x: 0, y: 0, width: 300, height: viewport } } });
    });
    act(() => {
      if (horizontal) scroller().props.onContentSizeChange(content, 50);
      else scroller().props.onContentSizeChange(300, content);
    });
  };
  const thumb = () => tree.root.findAll(node => node.type === Animated.View && Boolean(flat(node.props.style).transform))[0];

  it('ignores repeated identical layouts and content sizes but still reports them', () => {
    const onLayout = jest.fn();
    const onContentSizeChange = jest.fn();
    scrollView({ onLayout, onContentSizeChange });
    size(400, 1200);
    const before = thumb().props.style;
    size(400, 1200);
    expect(thumb().props.style).toBe(before);
    expect(onLayout).toHaveBeenCalledTimes(2);
    expect(onContentSizeChange).toHaveBeenCalledTimes(2);
  });

  it('checks the horizontal axis when capturing a move', () => {
    scrollView({ horizontal: true });
    size(300, 1200, true);
    expect(pan!.onMoveShouldSetPanResponderCapture!({} as never, { dx: 10, dy: 0 } as never)).toBe(true);
    expect(pan!.onMoveShouldSetPanResponderCapture!({} as never, { dx: 2, dy: 10 } as never)).toBe(false);
  });

  it('does nothing on move while there is nothing to scroll', () => {
    const scrollTo = jest.fn();
    scrollView();
    size(400, 300);
    act(() => { pan!.onPanResponderGrant!({} as never, {} as never); });
    act(() => { pan!.onPanResponderMove!({} as never, { dx: 0, dy: 50 } as never); });
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it.each(['onPanResponderRelease', 'onPanResponderTerminate'] as const)(
    '%p without grab feedback skips the shrink and restarts the fade timer',
    handler => {
      const onDragEnd = jest.fn();
      scrollView({ enableGrabFeedback: false, onDragEnd });
      size(400, 1200);
      const timing = jest.spyOn(Animated, 'timing');
      act(() => { pan!.onPanResponderGrant!({} as never, {} as never); });
      act(() => { pan![handler]!({} as never, {} as never); });
      // a second end while the fade timer is pending clears and re-arms it
      act(() => { pan![handler]!({} as never, {} as never); });
      expect(onDragEnd).toHaveBeenCalledTimes(2);
      expect(timing.mock.calls.filter(call => (call[1] as { duration: number }).duration === 160)).toHaveLength(0);
      act(() => { jest.runOnlyPendingTimers(); });
      expect(timing.mock.calls.filter(call => (call[1] as { toValue: number }).toValue === 0)).toHaveLength(1);
    },
  );

  it('keeps the horizontal thumb thinner when grab feedback is off', () => {
    scrollView({ horizontal: true, enableGrabFeedback: false });
    size(300, 1200, true);
    const transform = flat(thumb().props.style).transform as Array<Record<string, { __getValue: () => number; interpolate: unknown }>>;
    const scaleY = transform.find(part => 'scaleY' in part)!.scaleY as unknown as { _config: { outputRange: number[] } };
    const shiftY = transform.find(part => 'translateY' in part)!.translateY as unknown as { _config: { outputRange: number[] } };
    expect(scaleY._config.outputRange).toEqual([1, 1.28, 1.28]);
    expect(shiftY._config.outputRange).toEqual([0, 0.8, 0.8]);
  });
});

describe('OptimizedList', () => {
  const list = (props: Partial<React.ComponentProps<typeof OptimizedList<string>>> = {}) =>
    mount(<OptimizedList<string> data={[]} renderItem={({ item }) => <Text>{item}</Text>} {...props} />);
  const flatList = () => tree.root.findByType(FlatList);

  it('renders items without a refresh control', () => {
    list({ data: ['a', 'b'] });
    expect(texts()).toEqual(['a', 'b']);
    expect(flatList().props.refreshControl).toBeUndefined();
    expect(flatList().props.showsVerticalScrollIndicator).toBe(true);
  });

  it('treats missing data as empty and shows the empty state', () => {
    list({ data: undefined as never, emptyProps: { title: 'Nothing', description: 'Here' } });
    expect(flatList().props.data).toEqual([]);
    expect(texts()).toEqual(['Nothing', 'Here']);
  });

  it('shows a large spinner instead of the empty state while loading', () => {
    list({ loading: true });
    const spinners = tree.root.findAllByType(ActivityIndicator);
    expect(spinners.map(node => node.props.size)).toEqual(['large']);
  });

  it('shows a small footer spinner while loading more', () => {
    list({ data: ['a'], loadingMore: true });
    expect(tree.root.findAllByType(ActivityIndicator).map(node => node.props.size)).toEqual(['small']);
  });

  it('wires pull to refresh', () => {
    const onRefresh = jest.fn();
    list({ onRefresh, refreshing: true, showsVerticalScrollIndicator: false });
    const control = flatList().props.refreshControl as React.ReactElement<React.ComponentProps<typeof RefreshControl>>;
    expect(control.props).toMatchObject({ refreshing: true, onRefresh });
    expect(flatList().props.showsVerticalScrollIndicator).toBe(false);
  });
});
