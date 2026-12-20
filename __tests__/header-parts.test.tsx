import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { styles } from '@/components/common/AppHeader/styles';
import {
  HeaderBackButton,
  HeaderContainer,
  HeaderDropdownSuggestions,
  HeaderSearchRow,
  HeaderTitle,
} from '@/components/common/AppHeader/components';
import type { AppHeaderExpansionHelpers } from '@/components/common/AppHeader/types';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 44, bottom: 30, left: 0, right: 0 }),
}));

let view: TestRenderer.ReactTestRenderer;
const mount = (element: React.ReactElement) => {
  act(() => {
    view = TestRenderer.create(element);
  });
};
beforeEach(() => {
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  useAppStore.setState({ themeMode: 'light', globalContrast: 'normal' } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  useAppStore.setState({ themeMode: 'dark', globalContrast: 'normal' } as never);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const listed = (node: TestRenderer.ReactTestInstance, piece: object) => ([] as unknown[]).concat(node.props.style).flat(5).includes(piece);
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const buttons = () => view.root.findAllByType(TouchableOpacity);
const root = () => view.root.findAllByType(View)[0];
const icon = () => view.root.findAll(node => node.props.strokeWidth === 2.4, { deep: false })[0];

describe('HeaderBackButton', () => {
  it('runs onPress with a haptic', () => {
    const onPress = jest.fn();
    mount(<HeaderBackButton onPress={onPress} />);
    act(() => {
      buttons()[0].props.onPress();
    });
    expect(onPress).toHaveBeenCalled();
    expect(haptics.light).toHaveBeenCalled();
  });

  it('shows "Quay lại" in iOS blue in a standard header', () => {
    mount(<HeaderBackButton onPress={jest.fn()} />);
    expect(texts()).toEqual(['Quay lại']);
    expect(icon().props.color).toBe('#007AFF');
    expect(buttons()[0].props.hitSlop).toEqual({ top: 12, bottom: 12, left: 12, right: 12 });
  });

  it('uses a lighter blue in dark mode and a custom title', () => {
    mount(<HeaderBackButton onPress={jest.fn()} isDark title="Mail" />);
    expect(texts()).toEqual(['Mail']);
    expect(icon().props.color).toBe('#38BDF8');
    expect(buttons()[0].props.accessibilityLabel).toBe('Mail');
  });

  it('shows only the chevron in other headers without a title', () => {
    mount(<HeaderBackButton onPress={jest.fn()} variant="frosted-capsule" />);
    expect(texts()).toEqual([]);
  });

  it('draws a round button with its radius', () => {
    mount(<HeaderBackButton onPress={jest.fn()} backStyle="circle" radius={12} isDark />);
    expect(listed(buttons()[0], styles.backCircleBtnDark)).toBe(true);
    expect(flat(buttons()[0].props.style).borderRadius).toBe(12);
    expect(icon().props.color).toBe('#FFFFFF');
  });

  it('draws an island button in the floating pill', () => {
    mount(<HeaderBackButton onPress={jest.fn()} variant="floating-pill" tintColor="#FF0000" />);
    expect(listed(buttons()[0], styles.islandBackBtn)).toBe(true);
    expect(flat(buttons()[0].props.style).borderRadius).toBe(16);
    expect(icon().props.color).toBe('#FF0000');
  });

  it('takes a custom label and hit area', () => {
    const hitSlop = { top: 1, bottom: 2, left: 3, right: 4 };
    mount(<HeaderBackButton onPress={jest.fn()} accessibilityLabel="Go back" hitSlop={hitSlop} backStyle="circle" />);
    expect(buttons()[0].props).toMatchObject({ accessibilityLabel: 'Go back', hitSlop });
  });
});

describe('HeaderTitle', () => {
  it('shows title and subtitle', () => {
    mount(<HeaderTitle title="Inbox" subtitle="3 new" textColor="#111" subtitleColor="#999" />);
    expect(texts()).toEqual(['Inbox', '3 new']);
    const [title, subtitle] = view.root.findAllByType(Text);
    expect(flat(title.props.style).color).toBe('#111');
    expect(flat(subtitle.props.style).color).toBe('#999');
  });

  it('renders nothing for empty strings', () => {
    mount(<HeaderTitle />);
    expect(texts()).toEqual([]);
  });

  it('aligns subtitle with the title unless told otherwise', () => {
    mount(<HeaderTitle title="A" subtitle="B" titleAlign="left" />);
    const [, subtitle] = view.root.findAllByType(Text);
    expect(listed(subtitle, styles.textLeft)).toBe(true);
    act(() => {
      view.update(<HeaderTitle title="A" subtitle="B" titleAlign="left" subtitleAlign="right" />);
    });
    expect(listed(view.root.findAllByType(Text)[1], styles.textRight)).toBe(true);
  });

  it('shows custom content instead', () => {
    mount(<HeaderTitle title="Hidden" centerContent={<Text>Custom</Text>} pointerEvents="none" />);
    expect(texts()).toEqual(['Custom']);
    expect(root().props.pointerEvents).toBe('none');
  });
});

describe('HeaderContainer', () => {
  it('pads for the top inset with a fixed bar height', () => {
    mount(<HeaderContainer><Text>x</Text></HeaderContainer>);
    expect(flat(root().props.style)).toMatchObject({ paddingTop: 44 });
    expect(listed(root(), styles.borderBottomLight)).toBe(true);
    expect(view.root.findAllByType(View).some(node => listed(node, styles.backgroundLayer))).toBe(true);
  });

  it('grows with bottom content', () => {
    mount(<HeaderContainer hasBottomContent />);
    expect(flat(root().props.style).minHeight).toBe(48 + 44);
  });

  it('sits at the bottom with a top border', () => {
    mount(<HeaderContainer placement="bottom" />);
    expect(flat(root().props.style).paddingBottom).toBe(30);
    expect(listed(root(), styles.borderTopLight)).toBe(true);
  });

  it.each([
    ['top', 'borderBottomHighLight'],
    ['bottom', 'borderTopHighLight'],
  ] as const)('uses a strong border at the %s in high contrast', (placement, key) => {
    mount(<HeaderContainer placement={placement} contrast="high" />);
    expect(listed(root(), styles[key])).toBe(true);
  });

  it('uses dark borders in dark mode', () => {
    useAppStore.setState({ themeMode: 'dark' } as never);
    mount(<HeaderContainer />);
    expect(listed(root(), styles.borderBottomDark)).toBe(true);
  });

  it('floats without border or background when transparent', () => {
    mount(<HeaderContainer transparent />);
    expect(listed(root(), styles.floatingContainer)).toBe(true);
    expect(listed(root(), styles.borderBottomLight)).toBe(false);
    expect(view.root.findAllByType(View).some(node => listed(node, styles.backgroundLayer))).toBe(false);
  });

  it('has no background in the capsule header unless given one', () => {
    mount(<HeaderContainer variant="frosted-capsule" />);
    expect(view.root.findAllByType(View).some(node => listed(node, styles.backgroundLayer))).toBe(false);
    act(() => {
      view.update(<HeaderContainer variant="frosted-capsule" backgroundColor="#123456" borderBottom />);
    });
    expect(view.root.findAllByType(View).some(node => listed(node, styles.backgroundLayer))).toBe(true);
    expect(listed(root(), styles.borderBottomLight)).toBe(true);
  });
});

describe('HeaderDropdownSuggestions', () => {
  const helpers: AppHeaderExpansionHelpers = { close: jest.fn(), isExpanded: true, searchValue: '', onSearchChange: jest.fn() };
  const suggestions = [
    { id: '1', label: 'Groceries', sublabel: 'Expense', onPress: jest.fn(), icon: <View testID="icon" /> },
    { id: '2', label: 'Gym', onPress: jest.fn() },
  ];
  const show = (props: Partial<React.ComponentProps<typeof HeaderDropdownSuggestions>>) =>
    mount(<HeaderDropdownSuggestions visible top={100} expansionHelpers={helpers} {...props} />);

  it('renders nothing when hidden or empty', () => {
    show({ visible: false, suggestions });
    expect(view.toJSON()).toBeNull();
    act(() => view.unmount());
    show({ suggestions: [] });
    expect(view.toJSON()).toBeNull();
  });

  it('lists matching suggestions below the given offset', () => {
    show({ suggestions, searchValue: 'expense', textColor: '#111', subtextColor: '#999' });
    expect(texts()).toEqual(['Groceries', 'Expense']);
    expect(flat(root().props.style).top).toBe(100);
    expect(flat(view.root.findAllByType(Text)[0].props.style).color).toBe('#111');
  });

  it('runs a suggestion with a haptic', () => {
    show({ suggestions });
    act(() => {
      buttons()[1].props.onPress();
    });
    expect(suggestions[1].onPress).toHaveBeenCalled();
    expect(haptics.light).toHaveBeenCalled();
    expect(listed(buttons()[1], styles.suggestionBorderLight)).toBe(true);
  });

  it('uses dark styles', () => {
    show({ suggestions, isDark: true });
    expect(listed(root(), styles.suggestionsDropdownDark)).toBe(true);
    expect(listed(buttons()[1], styles.suggestionBorderDark)).toBe(true);
  });

  it('prefers a render function, then content, then a suggestion function', () => {
    show({ renderExpandedBottom: h => <Text>{h.isExpanded ? 'Rendered' : 'no'}</Text>, expandedBottomContent: <Text>Content</Text> });
    expect(texts()).toEqual(['Rendered']);
    act(() => view.unmount());
    show({ expandedBottomContent: <Text>Content</Text>, searchSuggestions: <Text>Later</Text> });
    expect(texts()).toEqual(['Content']);
    act(() => view.unmount());
    show({ searchSuggestions: query => <Text>{`for ${query}`}</Text>, searchValue: 'x' });
    expect(texts()).toEqual(['for x']);
    act(() => view.unmount());
    show({ searchSuggestions: <Text>Recent</Text> });
    expect(texts()).toEqual(['Recent']);
  });
});

describe('HeaderSearchRow', () => {
  const row = (props: Partial<React.ComponentProps<typeof HeaderSearchRow>> = {}) => {
    const onClose = jest.fn();
    mount(
      <HeaderSearchRow isPillMode={false} onClose={onClose} {...props}>
        <Text>Search field</Text>
      </HeaderSearchRow>,
    );
    return onClose;
  };

  it('closes from the back and cancel buttons', () => {
    const onClose = row();
    expect(buttons().map(node => node.props.accessibilityLabel)).toEqual(['Đóng', 'Hủy']);
    buttons().forEach(button =>
      act(() => {
        button.props.onPress();
      }),
    );
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(haptics.light).toHaveBeenCalledTimes(2);
    expect(texts()).toEqual(['Search field', 'Hủy']);
  });

  it('can hide both buttons', () => {
    row({ showBackButton: false, showCancelButton: false });
    expect(buttons()).toHaveLength(0);
  });

  it('uses a custom cancel label and tint', () => {
    row({ cancelText: 'Done', tintColor: '#FF0000' });
    const label = view.root.findAllByType(Text).find(node => node.props.children === 'Done')!;
    expect(flat(label.props.style).color).toBe('#FF0000');
  });

  it('uses round buttons in the capsule header', () => {
    row({ isCapsuleVariant: true, actionBtnRadius: 10 });
    expect(listed(buttons()[0], styles.actionCircleBtn)).toBe(true);
    expect(flat(buttons()[0].props.style).borderRadius).toBe(10);
    expect(listed(buttons()[1], styles.capsuleCancelBtn)).toBe(true);
  });

  it('becomes a pill with island buttons', () => {
    const onClose = row({ isPillMode: true, islandRadius: 30, islandBtnRadius: 12, isDark: true });
    expect(listed(root(), styles.dynamicIslandPill)).toBe(true);
    expect(listed(root(), styles.dynamicIslandPillDark)).toBe(true);
    expect(flat(root().props.style).borderRadius).toBe(30);
    expect(flat(buttons()[0].props.style)).toMatchObject({ borderRadius: 12, backgroundColor: 'rgba(255, 255, 255, 0.16)' });
    act(() => {
      buttons()[1].props.onPress();
    });
    expect(onClose).toHaveBeenCalled();
  });

  it('can hide the pill buttons', () => {
    row({ isPillMode: true, showBackButton: false, showCancelButton: false });
    expect(buttons()).toHaveLength(0);
  });
});
