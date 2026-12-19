import React from 'react';
import { Animated, Image, Text, TouchableOpacity, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { AppAccordion, AppAvatar, AppRating } from '@/components/common';
import {
  STATUS_COLORS,
  getAvatarColorByName,
  getAvatarFontSize,
  getAvatarPixelSize,
  getInitials,
} from '@/components/common/AppAvatar/styles';

let view: TestRenderer.ReactTestRenderer;
const mount = (element: React.ReactElement) => {
  act(() => {
    view = TestRenderer.create(element);
  });
};
beforeEach(() => {
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  useAppStore.setState({ reduceMotion: false, themeMode: 'light', globalContrast: 'normal' } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  useAppStore.setState({ reduceMotion: false, themeMode: 'dark', globalContrast: 'normal' } as never);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));

describe('AppAccordion', () => {
  const header = () => view.root.findByType(TouchableOpacity);
  const open = () => header().props.accessibilityState.expanded;

  it('starts closed and opens on tap with a haptic', () => {
    const onToggle = jest.fn();
    mount(<AppAccordion title="Details" onToggle={onToggle}><Text>Body</Text></AppAccordion>);
    expect(open()).toBe(false);
    expect(texts()).not.toContain('Body');
    act(() => {
      header().props.onPress();
    });
    expect(open()).toBe(true);
    expect(texts()).toContain('Body');
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(haptics.light).toHaveBeenCalled();
  });

  it('can start open and close again', () => {
    const onToggle = jest.fn();
    mount(<AppAccordion title="Details" defaultExpanded onToggle={onToggle}><Text>Body</Text></AppAccordion>);
    expect(texts()).toContain('Body');
    act(() => {
      header().props.onPress();
    });
    expect(texts()).not.toContain('Body');
    expect(onToggle).toHaveBeenCalledWith(false);
  });

  it('follows the parent when controlled', () => {
    const onToggle = jest.fn();
    mount(<AppAccordion title="Details" expanded={false} onToggle={onToggle}><Text>Body</Text></AppAccordion>);
    act(() => {
      header().props.onPress();
    });
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(texts()).not.toContain('Body');
    act(() => {
      view.update(<AppAccordion title="Details" expanded onToggle={onToggle}><Text>Body</Text></AppAccordion>);
    });
    expect(texts()).toContain('Body');
  });

  it('ignores taps when disabled', () => {
    const onToggle = jest.fn();
    mount(<AppAccordion title="Details" disabled onToggle={onToggle}><Text>Body</Text></AppAccordion>);
    act(() => {
      header().props.onPress();
    });
    expect(onToggle).not.toHaveBeenCalled();
    expect(haptics.light).not.toHaveBeenCalled();
  });

  it('shows a subtitle, an icon and a custom title', () => {
    mount(
      <AppAccordion title={<Text>Custom</Text>} subtitle="More info" icon={<View testID="icon" />}>
        <Text>Body</Text>
      </AppAccordion>,
    );
    expect(texts()).toEqual(expect.arrayContaining(['Custom', 'More info']));
    expect(view.root.findAll(node => node.props.testID === 'icon')).not.toHaveLength(0);
  });

  it('turns the chevron with an animation', () => {
    const timing = jest.spyOn(Animated, 'timing');
    mount(<AppAccordion title="Details"><Text>Body</Text></AppAccordion>);
    timing.mockClear();
    act(() => {
      header().props.onPress();
    });
    expect(timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 1, duration: 220 }));
  });

  it('turns the chevron instantly when motion is reduced', () => {
    useAppStore.setState({ reduceMotion: true });
    const timing = jest.spyOn(Animated, 'timing');
    mount(<AppAccordion title="Details"><Text>Body</Text></AppAccordion>);
    act(() => {
      header().props.onPress();
    });
    expect(timing).not.toHaveBeenCalled();
  });
});

describe('AppAvatar', () => {
  describe('helpers', () => {
    it.each([
      [undefined, '?'],
      ['   ', '?'],
      ['anh', 'AN'],
      ['Bùi Duy Tuấn Anh', 'BA'],
      ['  ada   lovelace ', 'AL'],
    ])('initials of %p are %s', (name, initials) => {
      expect(getInitials(name)).toBe(initials);
    });

    it('picks the same color for the same name', () => {
      expect(getAvatarColorByName('Linh')).toBe(getAvatarColorByName('Linh'));
      expect(getAvatarColorByName('')).toBe(getAvatarColorByName(undefined));
    });

    it.each([
      ['xs', 26],
      ['sm', 34],
      ['md', 42],
      ['lg', 52],
      ['xl', 68],
      [80, 80],
    ] as const)('size %p is %d px', (size, px) => {
      expect(getAvatarPixelSize(size)).toBe(px);
    });

    it('scales the font for a custom size, at least 10', () => {
      expect(getAvatarFontSize(100)).toBe(38);
      expect(getAvatarFontSize(12)).toBe(10);
    });
  });

  it('shows initials on a name color without an image', () => {
    mount(<AppAvatar name="Mai Lan" />);
    expect(texts()).toContain('ML');
    const inner = view.root.findAllByType(View).find(node => flat(node.props.style).backgroundColor === getAvatarColorByName('Mai Lan'));
    expect(inner).toBeDefined();
  });

  it('shows an image from a url', () => {
    mount(<AppAvatar name="Mai" source="https://example.com/a.png" />);
    expect(view.root.findByType(Image).props.source).toEqual({ uri: 'https://example.com/a.png' });
    expect(texts()).not.toContain('MA');
  });

  it('falls back to initials when the image fails', () => {
    mount(<AppAvatar name="Mai" source={{ uri: 'https://example.com/broken.png' }} />);
    act(() => {
      view.root.findByType(Image).props.onError();
    });
    expect(view.root.findAllByType(Image)).toHaveLength(0);
    expect(texts()).toContain('MA');
  });

  it('is round by default and a rounded square otherwise', () => {
    mount(<AppAvatar name="A" size="lg" />);
    const radius = () => view.root.findAllByType(View).map(node => flat(node.props.style).borderRadius).find(value => value !== undefined);
    expect(radius()).toBe(26);
    act(() => view.unmount());
    mount(<AppAvatar name="A" size="lg" rounded={false} />);
    expect(radius()).toBeLessThan(26);
  });

  it.each(['online', 'busy', 'away', 'offline'] as const)('shows a %s dot', status => {
    mount(<AppAvatar name="A" status={status} />);
    expect(view.root.findAllByType(View).some(node => flat(node.props.style).backgroundColor === STATUS_COLORS[status])).toBe(true);
  });

  it.each([
    [{ badgeCount: 5 }, '5'],
    [{ badgeCount: 120 }, '99+'],
    [{ badgeText: 'new' }, 'new'],
  ])('shows a badge for %j', (props, label) => {
    mount(<AppAvatar name="A" {...props} />);
    expect(texts()).toContain(label);
  });

  it('is a button only with onPress', () => {
    mount(<AppAvatar name="Mai Lan" />);
    expect(view.root.findAllByType(TouchableOpacity)).toHaveLength(0);
    act(() => view.unmount());
    const onPress = jest.fn();
    mount(<AppAvatar name="Mai Lan" onPress={onPress} />);
    const button = view.root.findByType(TouchableOpacity);
    expect(button.props.accessibilityLabel).toBe('Mai Lan');
    act(() => {
      button.props.onPress();
    });
    expect(onPress).toHaveBeenCalled();
    expect(haptics.light).toHaveBeenCalled();
  });

  it('labels an unnamed button', () => {
    mount(<AppAvatar onPress={jest.fn()} />);
    expect(view.root.findByType(TouchableOpacity).props.accessibilityLabel).toBe('Avatar');
  });
});

describe('AppRating', () => {
  const stars = () => view.root.findAllByType(TouchableOpacity);
  const filled = (color = '#F59E0B') =>
    view.root.findAll(node => node.props.fill === color && node.props.color === color && typeof node.type !== 'string', { deep: false }).length;

  it('draws one star per point', () => {
    mount(<AppRating value={3} max={7} />);
    const empty = view.root.findAll(node => node.props.size === 22 && node.props.fill !== undefined && node.props.fill !== '#F59E0B', { deep: false });
    expect(empty).toHaveLength(7);
  });

  it('fills whole and half stars', () => {
    mount(<AppRating value={3.5} />);
    expect(filled()).toBe(4);
  });

  it('can be tapped to rate', () => {
    const onChange = jest.fn();
    mount(<AppRating value={1} onChange={onChange} />);
    expect(stars()).toHaveLength(5);
    expect(stars()[3].props.accessibilityLabel).toBe('Đánh giá 4 sao');
    act(() => {
      stars()[3].props.onPress();
    });
    expect(onChange).toHaveBeenCalledWith(4);
    expect(haptics.light).toHaveBeenCalled();
  });

  it('is read-only without a handler or when asked', () => {
    mount(<AppRating value={2} />);
    expect(stars()).toHaveLength(0);
    act(() => view.unmount());
    mount(<AppRating value={2} onChange={jest.fn()} readOnly />);
    expect(stars()).toHaveLength(0);
  });

  it('shows the score', () => {
    mount(<AppRating value={4} max={5} showScore />);
    expect(texts()).toContain('4.0 / 5');
  });

  it.each([
    ['sm', 16],
    ['lg', 28],
    [40, 40],
  ] as const)('sizes %p stars at %d px', (size, px) => {
    mount(<AppRating value={1} size={size} />);
    expect(view.root.findAll(node => node.props.size === px && node.props.fill !== undefined, { deep: false }).length).toBeGreaterThan(0);
  });

  it('uses custom colors', () => {
    mount(<AppRating value={2} color="#FF0000" emptyColor="#CCCCCC" />);
    expect(filled('#FF0000')).toBe(2);
    expect(filled('#CCCCCC')).toBe(5);
  });

  it('draws bolder empty stars in high contrast', () => {
    mount(<AppRating value={0} contrast="high" />);
    expect(view.root.findAll(node => node.props.strokeWidth === 1.5, { deep: false })).toHaveLength(5);
  });
});
