import React from 'react';
import { Animated, PanResponder, ScrollView, Text, View } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import { AppScrollView } from '@/components/common/AppScrollView';
import type { AppScrollViewProps } from '@/components/common/AppScrollView/types';

type PanConfig = Parameters<typeof PanResponder.create>[0];
let pan: PanConfig | undefined;
let view: TestRenderer.ReactTestRenderer;

const render = (props: Partial<AppScrollViewProps> = {}) => {
  const all = { ...props } as AppScrollViewProps;
  act(() => {
    view = TestRenderer.create(
      <AppScrollView {...all}>
        <Text>Content</Text>
      </AppScrollView>,
    );
  });
  return { update: (next: Partial<AppScrollViewProps>) => act(() => view.update(<AppScrollView {...all} {...next}><Text>Content</Text></AppScrollView>)) };
};
beforeEach(() => {
  jest.useFakeTimers();
  pan = undefined;
  const create = PanResponder.create;
  jest.spyOn(PanResponder, 'create').mockImplementation(config => {
    pan = config;
    return create(config);
  });
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default' } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  jest.useRealTimers();
  jest.restoreAllMocks();
  useAppStore.setState({ themeMode: 'dark', themeStyle: 'default' } as never);
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const container = () => view.root.findAll(node => node.type === View && node.props.onLayout)[0];
const scroller = () => view.root.findByType(ScrollView);
const thumb = () => view.root.findAll(node => node.type === Animated.View && node.props.pointerEvents !== undefined && flat(node.props.style).transform)[0];
const track = () => view.root.findAll(node => node.type === View && node.props.pointerEvents === 'none')[0];
const value = (animated: any) => animated.__getValue();
/** Viewport 400, content 1200 by default: the track is 388 long, the thumb 52 + 30 * 1/3 = 62. */
const size = (viewport = 400, content = 1200, horizontal = false) => {
  act(() => {
    container().props.onLayout({ nativeEvent: { layout: horizontal ? { x: 0, y: 0, width: viewport, height: 50 } : { x: 0, y: 0, width: 300, height: viewport } } });
  });
  act(() => {
    horizontal ? scroller().props.onContentSizeChange(content, 50) : scroller().props.onContentSizeChange(300, content);
  });
};
const scrollTo = (offset: number, horizontal = false) =>
  act(() => {
    scroller().props.onScroll({ nativeEvent: { contentOffset: horizontal ? { x: offset, y: 0 } : { x: 0, y: offset } } });
  });
const thumbPos = () => value(flat(thumb().props.style).transform[0].translateY ?? flat(thumb().props.style).transform[0].translateX);
const opacity = () => value(flat(thumb().props.style).opacity);

describe('AppScrollView', () => {
  it('renders its children in a scroll view without the native bars', () => {
    render();
    expect(view.root.findByType(Text).props.children).toBe('Content');
    expect(scroller().props).toMatchObject({ showsVerticalScrollIndicator: false, showsHorizontalScrollIndicator: false, scrollEventThrottle: 16 });
  });

  it('passes other props to the scroll view', () => {
    render({ keyboardShouldPersistTaps: 'handled', testID: 'list' } as never);
    expect(scroller().props).toMatchObject({ keyboardShouldPersistTaps: 'handled', testID: 'list' });
  });

  it('exposes the scroll view through its ref', () => {
    const ref = React.createRef<any>();
    act(() => {
      view = TestRenderer.create(<AppScrollView ref={ref}><Text>x</Text></AppScrollView>);
    });
    expect(ref.current).toBeDefined();
  });

  it('forwards layout, size and scroll events', () => {
    const onLayout = jest.fn();
    const onContentSizeChange = jest.fn();
    const onScroll = jest.fn();
    render({ onLayout, onContentSizeChange, onScroll });
    size();
    scrollTo(10);
    expect(onLayout).toHaveBeenCalled();
    expect(onContentSizeChange).toHaveBeenCalledWith(300, 1200);
    expect(onScroll).toHaveBeenCalled();
  });

  describe('when the indicator shows', () => {
    it('waits for both sizes', () => {
      render();
      expect(thumb()).toBeUndefined();
    });

    it('stays hidden when the content fits', () => {
      render();
      size(400, 401);
      expect(thumb()).toBeUndefined();
    });

    it('shows when the content is taller', () => {
      render();
      size();
      expect(thumb()).toBeDefined();
    });

    it.each([
      [{ indicatorVisible: false }],
      [{ indicatorMode: 'hidden' as const }],
    ])('can be turned off with %j', props => {
      render(props);
      size();
      expect(thumb()).toBeUndefined();
    });

    it('draws a track only when asked', () => {
      render();
      size();
      expect(track()).toBeUndefined();
      act(() => view.unmount());
      render({ showTrack: true, trackColor: '#eeeeee' });
      size();
      expect(flat(track().props.style)).toMatchObject({ top: 6, right: 1.5, height: 388, width: 4.5, backgroundColor: '#eeeeee' });
    });
  });

  describe('thumb size', () => {
    it('grows with the visible share of the content', () => {
      render();
      size(400, 1200);
      expect(flat(thumb().props.style).height).toBeCloseTo(62);
      expect(flat(thumb().props.style).width).toBe(4.5);
    });

    it('honours a fixed length, but at least 14', () => {
      render({ indicatorLength: 5 });
      size();
      expect(flat(thumb().props.style).height).toBe(14);
    });

    it('never exceeds the track', () => {
      render({ indicatorLength: 999 });
      size();
      expect(flat(thumb().props.style).height).toBe(388);
    });

    it('uses custom bounds and thickness', () => {
      render({ minIndicatorLength: 100, maxIndicatorLength: 100, indicatorThickness: 8 });
      size();
      expect(flat(thumb().props.style)).toMatchObject({ height: 100, width: 8 });
    });

    it('respects custom insets', () => {
      render({ indicatorInsets: { top: 20, bottom: 20, right: 4 } });
      size();
      expect(flat(thumb().props.style)).toMatchObject({ top: 20, right: 4 });
    });
  });

  describe('following the scroll', () => {
    it('moves the thumb in proportion', () => {
      render();
      size();
      scrollTo(400);
      // 400 of 800 scrollable -> half of (388 - 62) travel.
      expect(thumbPos()).toBeCloseTo(163);
    });

    it('clamps overscroll', () => {
      render();
      size();
      scrollTo(-50);
      expect(thumbPos()).toBe(0);
      scrollTo(5000);
      expect(thumbPos()).toBeCloseTo(326);
    });

    it('keeps the position when the content grows', () => {
      render();
      size();
      scrollTo(800);
      act(() => {
        scroller().props.onContentSizeChange(300, 2000);
      });
      // 800 of 1600 now.
      const travel = 388 - flat(thumb().props.style).height;
      expect(thumbPos()).toBeCloseTo(travel / 2);
    });

    it('works sideways', () => {
      render({ horizontal: true });
      size(300, 900, true);
      scrollTo(300, true);
      const style = flat(thumb().props.style);
      expect(style).toMatchObject({ left: 6, bottom: 1.5, height: 3.5 });
      expect(value(style.transform[0].translateX)).toBeCloseTo((288 - style.width) / 2);
    });
  });

  describe('opacity', () => {
    it('rests faint and brightens while scrolling', () => {
      const timing = jest.spyOn(Animated, 'timing');
      render();
      size();
      expect(opacity()).toBe(0.25);
      scrollTo(100);
      expect(timing).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 1 }));
      act(() => {
        jest.advanceTimersByTime(800);
      });
      expect(timing).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ toValue: 0 }));
    });

    it('restarts the fade timer on every scroll', () => {
      const timing = jest.spyOn(Animated, 'timing');
      render({ idleTimeoutMs: 500 });
      size();
      scrollTo(100);
      act(() => {
        jest.advanceTimersByTime(400);
      });
      scrollTo(120);
      act(() => {
        jest.advanceTimersByTime(400);
      });
      expect(timing.mock.calls.filter(call => (call[1] as { toValue: number }).toValue === 0)).toHaveLength(0);
      act(() => {
        jest.advanceTimersByTime(100);
      });
      expect(timing.mock.calls.filter(call => (call[1] as { toValue: number }).toValue === 0)).toHaveLength(1);
    });

    it('is invisible at rest in auto-fade mode', () => {
      render({ indicatorMode: 'auto-fade' });
      size();
      expect(opacity()).toBe(0);
    });

    it('stays bright and never fades in always-visible mode', () => {
      const timing = jest.spyOn(Animated, 'timing');
      render({ indicatorMode: 'always-visible', activeOpacity: 0.9 });
      size();
      expect(opacity()).toBe(0.9);
      scrollTo(100);
      expect(timing).not.toHaveBeenCalled();
    });

    it('uses custom idle opacity', () => {
      render({ idleOpacity: 0.5 });
      size();
      expect(opacity()).toBe(0.5);
    });

    it('cancels the fade on unmount', () => {
      const clear = jest.spyOn(globalThis, 'clearTimeout');
      render();
      size();
      scrollTo(100);
      act(() => view.unmount());
      expect(clear).toHaveBeenCalled();
    });
  });

  describe('colors', () => {
    it.each([
      ['light', 'default', 'rgba(15, 23, 42, 0.80)'],
      ['light', 'liquid', 'rgba(0, 122, 255, 0.85)'],
      ['dark', 'default', 'rgba(255, 255, 255, 0.85)'],
      ['dark', 'liquid', 'rgba(255, 255, 255, 0.90)'],
    ])('picks the thumb color for %s %s', (themeMode, themeStyle, color) => {
      useAppStore.setState({ themeMode, themeStyle } as never);
      render();
      size();
      expect(flat(thumb().props.style).backgroundColor).toBe(color);
    });

    it('uses a custom color', () => {
      render({ indicatorColor: '#ff00ff' });
      size();
      expect(flat(thumb().props.style).backgroundColor).toBe('#ff00ff');
    });
  });

  describe('dragging the thumb', () => {
    const setup = (props: Partial<AppScrollViewProps> = {}) => {
      const onDragStart = jest.fn();
      const onDragEnd = jest.fn();
      render({ onDragStart, onDragEnd, ...props });
      size();
      const scrollToSpy = jest.fn();
      (scroller().instance as { scrollTo: unknown }).scrollTo = scrollToSpy;
      return { onDragStart, onDragEnd, scrollToSpy };
    };

    it('is grabbable with a wide hit area', () => {
      setup();
      expect(thumb().props.pointerEvents).toBe('box-only');
      expect(thumb().props.hitSlop).toEqual({ top: 10, bottom: 10, left: 24, right: 10 });
    });

    it.each([
      [12, { top: 12, bottom: 12, left: 12, right: 12 }],
      [{ top: 1, bottom: 2, left: 3, right: 4 }, { top: 1, bottom: 2, left: 3, right: 4 }],
    ])('takes a custom hit area %j', (dragHitSlop, expected) => {
      setup({ dragHitSlop });
      expect(thumb().props.hitSlop).toEqual(expected);
    });

    it('can be made passive', () => {
      setup({ draggableIndicator: false });
      expect(thumb().props.pointerEvents).toBe('none');
      expect(thumb().props.hitSlop).toBeUndefined();
      expect(pan).toBeUndefined();
    });

    it('only claims mostly vertical moves', () => {
      setup();
      expect(pan!.onStartShouldSetPanResponder!({} as never, {} as never)).toBe(false);
      expect(pan!.onStartShouldSetPanResponderCapture!({} as never, {} as never)).toBe(false);
      expect(pan!.onMoveShouldSetPanResponder!({} as never, { dx: 0, dy: 10 } as never)).toBe(true);
      expect(pan!.onMoveShouldSetPanResponder!({} as never, { dx: 0, dy: 2 } as never)).toBe(false);
      expect(pan!.onMoveShouldSetPanResponderCapture!({} as never, { dx: 20, dy: 10 } as never)).toBe(false);
      expect(pan!.onMoveShouldSetPanResponderCapture!({} as never, { dx: 1, dy: 10 } as never)).toBe(true);
    });

    it('ignores moves when the thumb is hidden', () => {
      render();
      expect(pan!.onMoveShouldSetPanResponder!({} as never, { dx: 0, dy: 50 } as never)).toBe(false);
      expect(pan!.onMoveShouldSetPanResponderCapture!({} as never, { dx: 0, dy: 50 } as never)).toBe(false);
    });

    it('scrolls the content as the thumb moves', () => {
      const { onDragStart, onDragEnd, scrollToSpy } = setup();
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      expect(onDragStart).toHaveBeenCalled();
      act(() => {
        pan!.onPanResponderMove!({} as never, { dx: 0, dy: 163 } as never);
      });
      expect(scrollToSpy).toHaveBeenLastCalledWith({ y: expect.closeTo(400, 0), animated: false });
      expect(thumbPos()).toBeCloseTo(163);
      act(() => {
        pan!.onPanResponderRelease!({} as never, {} as never);
      });
      expect(onDragEnd).toHaveBeenCalled();
    });

    it('clamps the drag to the track', () => {
      const { scrollToSpy } = setup();
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      act(() => {
        pan!.onPanResponderMove!({} as never, { dx: 0, dy: -100 } as never);
      });
      expect(scrollToSpy).toHaveBeenLastCalledWith({ y: 0, animated: false });
      act(() => {
        pan!.onPanResponderMove!({} as never, { dx: 0, dy: 9999 } as never);
      });
      expect(scrollToSpy).toHaveBeenLastCalledWith({ y: 800, animated: false });
    });

    it('starts from the current scroll position', () => {
      const { scrollToSpy } = setup();
      scrollTo(400);
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      act(() => {
        pan!.onPanResponderMove!({} as never, { dx: 0, dy: 0 } as never);
      });
      expect(scrollToSpy.mock.calls[0][0].y).toBeCloseTo(400);
    });

    it('ignores scroll events while dragging', () => {
      setup();
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      act(() => {
        pan!.onPanResponderMove!({} as never, { dx: 0, dy: 100 } as never);
      });
      scrollTo(0);
      expect(thumbPos()).toBeCloseTo(100);
    });

    it('ignores moves without a grant', () => {
      const { scrollToSpy } = setup();
      act(() => {
        pan!.onPanResponderMove!({} as never, { dx: 0, dy: 100 } as never);
      });
      expect(scrollToSpy).not.toHaveBeenCalled();
    });

    it('grows the thumb on grab and fades after release', () => {
      const spring = jest.spyOn(Animated, 'spring');
      const timing = jest.spyOn(Animated, 'timing');
      setup();
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      expect(spring).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ toValue: 1 }));
      act(() => {
        pan!.onPanResponderRelease!({} as never, {} as never);
      });
      expect(timing).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ toValue: 0, duration: 160 }));
      act(() => {
        jest.advanceTimersByTime(800);
      });
      expect(timing).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ toValue: 0, duration: 320 }));
    });

    it('can skip the grab feedback', () => {
      const spring = jest.spyOn(Animated, 'spring');
      setup({ enableGrabFeedback: false });
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      expect(spring).not.toHaveBeenCalled();
    });

    it('treats an interrupted drag like a release', () => {
      const { onDragEnd } = setup();
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      act(() => {
        pan!.onPanResponderTerminate!({} as never, {} as never);
      });
      expect(onDragEnd).toHaveBeenCalled();
      scrollTo(0);
      expect(thumbPos()).toBe(0);
    });

    it('drags sideways in a horizontal list', () => {
      render({ horizontal: true });
      size(300, 900, true);
      const scrollToSpy = jest.fn();
      (scroller().instance as { scrollTo: unknown }).scrollTo = scrollToSpy;
      expect(thumb().props.hitSlop).toEqual({ top: 20, bottom: 10, left: 10, right: 10 });
      expect(pan!.onMoveShouldSetPanResponder!({} as never, { dx: 10, dy: 0 } as never)).toBe(true);
      act(() => {
        pan!.onPanResponderGrant!({} as never, {} as never);
      });
      act(() => {
        pan!.onPanResponderMove!({} as never, { dx: 9999, dy: 0 } as never);
      });
      expect(scrollToSpy).toHaveBeenLastCalledWith({ x: 600, animated: false });
    });
  });
});
