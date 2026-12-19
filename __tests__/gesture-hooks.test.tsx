import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { PanResponder } from 'react-native';
import { haptics } from '@/utils/haptics';
import { useDoubleTap, useShakeDetection, useSwipeGesture, type SwipeCallbacks } from '@/hooks/useGestures';

const mounted: TestRenderer.ReactTestRenderer[] = [];
function renderHook<R>(hook: () => R) {
  const result: { current: R } = { current: undefined as unknown as R };
  const Probe = () => {
    result.current = hook();
    return null;
  };
  act(() => {
    mounted.push(TestRenderer.create(<Probe />));
  });
  return result;
}
afterEach(() => {
  act(() => mounted.splice(0).forEach(tree => tree.unmount()));
  jest.restoreAllMocks();
});
beforeEach(() => {
  ['light', 'success', 'heavy'].forEach(name => jest.spyOn(haptics, name as 'light').mockImplementation(() => undefined));
});

describe('useSwipeGesture', () => {
  type Config = Parameters<typeof PanResponder.create>[0];
  let config: Config;
  const setup = (callbacks: SwipeCallbacks) => {
    const handlers = { onSwipeLeft: jest.fn(), onSwipeRight: jest.fn(), onSwipeUp: jest.fn(), onSwipeDown: jest.fn(), ...callbacks };
    const create = PanResponder.create;
    jest.spyOn(PanResponder, 'create').mockImplementation(options => {
      config = options;
      return create(options);
    });
    const panHandlers = renderHook(() => useSwipeGesture(handlers));
    const release = (dx: number, dy: number) =>
      act(() => {
        config.onPanResponderRelease!({} as never, { dx, dy } as never);
      });
    return { handlers, release, panHandlers };
  };

  it('returns pan handlers to spread on a view', () => {
    const { panHandlers } = setup({});
    expect(typeof panHandlers.current.onResponderRelease).toBe('function');
  });

  it('claims the touch at the start', () => {
    setup({});
    expect(config.onStartShouldSetPanResponder!({} as never, {} as never)).toBe(true);
  });

  it.each([
    [0, 0, false],
    [10, 10, false],
    [11, 0, true],
    [0, -11, true],
  ])('takes over a move of (%d, %d): %s', (dx, dy, expected) => {
    setup({});
    expect(config.onMoveShouldSetPanResponder!({} as never, { dx, dy } as never)).toBe(expected);
  });

  it.each([
    [80, 10, 'onSwipeRight'],
    [-80, 10, 'onSwipeLeft'],
    [10, 80, 'onSwipeDown'],
    [10, -80, 'onSwipeUp'],
  ] as const)('a release at (%d, %d) calls %s with a haptic', (dx, dy, name) => {
    const { handlers, release } = setup({});
    release(dx, dy);
    expect(handlers[name]).toHaveBeenCalledTimes(1);
    expect(haptics.light).toHaveBeenCalledTimes(1);
    (['onSwipeLeft', 'onSwipeRight', 'onSwipeUp', 'onSwipeDown'] as const)
      .filter(other => other !== name)
      .forEach(other => expect(handlers[other]).not.toHaveBeenCalled());
  });

  it('uses the stronger axis for a diagonal swipe', () => {
    const { handlers, release } = setup({});
    release(60, 50);
    expect(handlers.onSwipeRight).toHaveBeenCalled();
    expect(handlers.onSwipeDown).not.toHaveBeenCalled();
  });

  it('ignores short swipes', () => {
    const { handlers, release } = setup({});
    release(40, 0);
    release(0, -40);
    Object.values(handlers).forEach(fn => expect(fn).not.toHaveBeenCalled());
    expect(haptics.light).not.toHaveBeenCalled();
  });

  it('honours a custom threshold', () => {
    const { handlers, release } = setup({ threshold: 100 });
    release(90, 0);
    expect(handlers.onSwipeRight).not.toHaveBeenCalled();
    release(101, 0);
    expect(handlers.onSwipeRight).toHaveBeenCalled();
  });

  it('skips the haptic when there is no handler for that direction', () => {
    const { release } = setup({ onSwipeLeft: undefined });
    release(-80, 0);
    expect(haptics.light).not.toHaveBeenCalled();
  });
});

describe('useDoubleTap', () => {
  const setup = (delay?: number) => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000);
    const onDoubleTap = jest.fn();
    const press = renderHook(() => useDoubleTap(onDoubleTap, delay));
    const tapAt = (time: number) => {
      now.mockReturnValue(time);
      press.current();
    };
    return { onDoubleTap, tapAt };
  };

  it('fires on a second tap inside 300 ms', () => {
    const { onDoubleTap, tapAt } = setup();
    tapAt(10_000);
    expect(onDoubleTap).not.toHaveBeenCalled();
    tapAt(10_299);
    expect(onDoubleTap).toHaveBeenCalledTimes(1);
    expect(haptics.success).toHaveBeenCalled();
  });

  it('does not fire when the taps are too far apart', () => {
    const { onDoubleTap, tapAt } = setup();
    tapAt(10_000);
    tapAt(10_300);
    expect(onDoubleTap).not.toHaveBeenCalled();
  });

  it('starts over after a double tap, so a third tap is single', () => {
    const { onDoubleTap, tapAt } = setup();
    tapAt(10_000);
    tapAt(10_100);
    tapAt(10_200);
    expect(onDoubleTap).toHaveBeenCalledTimes(1);
    tapAt(10_250);
    expect(onDoubleTap).toHaveBeenCalledTimes(2);
  });

  it('honours a custom delay', () => {
    const { onDoubleTap, tapAt } = setup(500);
    tapAt(10_000);
    tapAt(10_450);
    expect(onDoubleTap).toHaveBeenCalledTimes(1);
  });
});

describe('useShakeDetection', () => {
  const setup = (options?: Parameters<typeof useShakeDetection>[0]) => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(50_000);
    const result = renderHook(() => useShakeDetection(options));
    const shakeAt = (time: number) => {
      now.mockReturnValue(time);
      act(() => result.current.simulateShake());
    };
    return { result, shakeAt };
  };

  it('starts with no shakes', () => {
    const { result } = setup();
    expect(result.current.shakeCount).toBe(0);
    expect(result.current.lastShakeTime).toBeNull();
  });

  it('counts a shake with a heavy haptic and calls onShake', () => {
    const onShake = jest.fn();
    const { result, shakeAt } = setup({ onShake });
    shakeAt(50_000);
    expect(result.current.shakeCount).toBe(1);
    expect(result.current.lastShakeTime).toBe(50_000);
    expect(haptics.heavy).toHaveBeenCalledTimes(1);
    expect(onShake).toHaveBeenCalledTimes(1);
  });

  it('ignores shakes during the cooldown', () => {
    const { result, shakeAt } = setup();
    shakeAt(50_000);
    shakeAt(50_999);
    expect(result.current.shakeCount).toBe(1);
    shakeAt(51_000);
    expect(result.current.shakeCount).toBe(2);
  });

  it('honours a custom cooldown', () => {
    const { result, shakeAt } = setup({ timeout: 200 });
    shakeAt(50_000);
    shakeAt(50_250);
    expect(result.current.shakeCount).toBe(2);
  });

  it('resets the count', () => {
    const { result, shakeAt } = setup();
    shakeAt(50_000);
    act(() => result.current.resetShakeCount());
    expect(result.current.shakeCount).toBe(0);
    expect(result.current.lastShakeTime).toBeNull();
  });
});
