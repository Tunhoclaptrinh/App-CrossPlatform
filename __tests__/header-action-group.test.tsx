import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { haptics } from '@/utils/haptics';
import { styles } from '@/components/common/AppHeader/styles';
import { HeaderActionGroup, type HeaderActionGroupProps } from '@/components/common/AppHeader/components/HeaderActionGroup';
import type { AppHeaderAction } from '@/components/common/AppHeader/types';

let view: TestRenderer.ReactTestRenderer;
const render = (props: Partial<HeaderActionGroupProps>) => {
  act(() => {
    view = TestRenderer.create(<HeaderActionGroup actions={[]} {...props} />);
  });
};
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
});
beforeEach(() => {
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const buttons = () => view.root.findAllByType(TouchableOpacity);
const root = () => view.root.findAllByType(View)[0];
const hasStyle = (node: TestRenderer.ReactTestInstance, piece: object) => {
  const list = ([] as unknown[]).concat(node.props.style).flat(3);
  return list.includes(piece);
};
const action = (id: string, overrides: Partial<AppHeaderAction> = {}): AppHeaderAction => ({
  id,
  icon: <View testID={`icon-${id}`} />,
  onPress: jest.fn(),
  accessibilityLabel: `Label ${id}`,
  ...overrides,
});
const dividers = () =>
  view.root.findAllByType(View).filter(node =>
    hasStyle(node, styles.capsuleActionDivider) || hasStyle(node, styles.islandCapsuleDivider),
  );

describe('HeaderActionGroup', () => {
  describe('no actions', () => {
    it('renders nothing in a normal header', () => {
      render({});
      expect(view.toJSON()).toBeNull();
    });

    it('keeps a spacer in the floating pill so the title stays centred', () => {
      render({ variant: 'floating-pill' });
      expect(hasStyle(root(), styles.islandSpacer)).toBe(true);
    });
  });

  describe('pressing', () => {
    it.each([
      ['individual', 'standard'],
      ['capsule', 'standard'],
      ['individual', 'floating-pill'],
      ['capsule', 'floating-pill'],
    ] as const)('runs the action with a light haptic (%s, %s)', (style, variant) => {
      const actions = [action('a'), action('b')];
      render({ actions, style, variant });
      act(() => buttons()[1].props.onPress());
      expect(haptics.light).toHaveBeenCalledTimes(1);
      expect(actions[1].onPress).toHaveBeenCalled();
      expect(actions[0].onPress).not.toHaveBeenCalled();
    });

    it('disables an action', () => {
      render({ actions: [action('a', { disabled: true })] });
      expect(buttons()[0].props.disabled).toBe(true);
      expect(hasStyle(buttons()[0], styles.actionDisabled)).toBe(true);
    });
  });

  describe('labels', () => {
    it('uses the accessibility label', () => {
      render({ actions: [action('a')] });
      expect(buttons()[0].props.accessibilityLabel).toBe('Label a');
    });

    it('falls back to the title', () => {
      render({ actions: [action('a', { accessibilityLabel: undefined, title: 'Save' })] });
      expect(buttons()[0].props.accessibilityLabel).toBe('Save');
    });
  });

  describe('individual buttons', () => {
    it('shows a text action in the tint color', () => {
      render({ actions: [action('a', { icon: undefined, title: 'Done' })], tintColor: '#FF0055' });
      const label = view.root.findByType(Text);
      expect(label.props.children).toBe('Done');
      expect(flat(label.props.style).color).toBe('#FF0055');
    });

    it.each([
      [false, '#007AFF'],
      [true, '#38BDF8'],
    ])('uses the system blue when dark=%s', (isDark, color) => {
      render({ actions: [action('a', { title: 'Done' })], isDark });
      expect(flat(view.root.findByType(Text).props.style).color).toBe(color);
    });

    it('uses the plain icon button in a standard header', () => {
      render({ actions: [action('a')] });
      expect(hasStyle(buttons()[0], styles.standardMoreBtn)).toBe(true);
    });

    it('uses a round button with the given radius elsewhere', () => {
      render({ actions: [action('a')], variant: 'frosted-capsule', actionRadius: 12, isDark: true });
      expect(hasStyle(buttons()[0], styles.actionCircleBtn)).toBe(true);
      expect(hasStyle(buttons()[0], styles.actionCircleBtnDark)).toBe(true);
      expect(flat(buttons()[0].props.style).borderRadius).toBe(12);
    });

    it('uses the text button style for actions with a title', () => {
      render({ actions: [action('a', { title: 'Edit' })] });
      expect(hasStyle(buttons()[0], styles.actionTextBtn)).toBe(true);
    });
  });

  describe('capsule', () => {
    it('groups actions with dividers between them', () => {
      render({ actions: [action('a'), action('b'), action('c')], style: 'capsule' });
      expect(buttons()).toHaveLength(3);
      expect(dividers()).toHaveLength(2);
    });

    it('uses the capsule radius', () => {
      render({ actions: [action('a')], style: 'capsule', capsuleRadius: 8 });
      expect(flat(root().props.style).borderRadius).toBe(8);
    });

    it.each([
      ['standard', false, 'capsuleStandardLight'],
      ['standard', true, 'capsuleStandardDark'],
      ['frosted-capsule', false, 'capsuleActionGroupLight'],
      ['frosted-capsule', true, 'capsuleActionGroupDark'],
    ] as const)('picks the %s look (dark=%s)', (variant, isDark, key) => {
      render({ actions: [action('a')], style: 'capsule', variant, isDark });
      expect(hasStyle(root(), styles[key])).toBe(true);
    });

    it('applies extra styles to the group', () => {
      render({ actions: [action('a')], style: 'capsule', capsuleStyle: { marginTop: 3 }, containerStyle: { marginLeft: 4 } });
      expect(flat(root().props.style)).toMatchObject({ marginTop: 3, marginLeft: 4 });
    });
  });

  describe('floating pill', () => {
    it('joins several actions into one island capsule', () => {
      render({ actions: [action('a'), action('b')], style: 'capsule', variant: 'floating-pill' });
      expect(hasStyle(root(), styles.islandCapsuleGroup)).toBe(true);
      expect(dividers()).toHaveLength(1);
    });

    it('shows a single action as its own button even in capsule style', () => {
      render({ actions: [action('a')], style: 'capsule', variant: 'floating-pill' });
      expect(hasStyle(buttons()[0], styles.islandActionBtn)).toBe(true);
    });

    it.each([
      [false, 'rgba(0, 0, 0, 0.05)'],
      [true, 'rgba(255, 255, 255, 0.16)'],
    ])('tints separate island buttons (dark=%s)', (isDark, color) => {
      render({ actions: [action('a'), action('b')], variant: 'floating-pill', isDark });
      buttons().forEach(node => expect(flat(node.props.style).backgroundColor).toBe(color));
    });
  });
});
