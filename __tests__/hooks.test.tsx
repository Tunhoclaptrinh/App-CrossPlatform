import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { AppState, BackHandler, Keyboard } from 'react-native';
import { useDebounce } from '@/hooks/useDebounce';
import { useThrottle, useThrottleCallback } from '@/hooks/useThrottle';
import { useToggle } from '@/hooks/useToggle';
import { usePrevious } from '@/hooks/usePrevious';
import { useAsync } from '@/hooks/useAsync';
import { useAppState } from '@/hooks/useAppState';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useDoubleBackExit } from '@/hooks/useDoubleBackExit';
import { useKeyboard } from '@/hooks/useKeyboard';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

const mockToastShow = jest.fn();
jest.mock('@/components/common', () => ({
  useToast: () => ({ show: mockToastShow }),
}));

/** Minimal renderHook: re-render with new props, read the latest result, unmount. */
function renderHook<P, R>(hook: (props: P) => R, initialProps: P) {
  const result: { current: R } = { current: undefined as unknown as R };
  const Probe: React.FC<{ hookProps: P }> = ({ hookProps }) => {
    result.current = hook(hookProps);
    return null;
  };
  let tree!: TestRenderer.ReactTestRenderer;
  act(() => {
    tree = TestRenderer.create(<Probe hookProps={initialProps} />);
  });
  mounted.push(tree);
  return {
    result,
    rerender: (props: P) => act(() => tree.update(<Probe hookProps={props} />)),
    unmount: () => act(() => tree.unmount()),
  };
}

const mounted: TestRenderer.ReactTestRenderer[] = [];
afterEach(() => {
  act(() => {
    mounted.splice(0).forEach(tree => {
      try {
        tree.unmount();
      } catch {
        // already unmounted by the test
      }
    });
  });
  jest.useRealTimers();
  jest.restoreAllMocks();
  mockToastShow.mockReset();
});

/** Captures listeners added through `addEventListener`/`addListener` style APIs. */
function captureListeners() {
  const listeners = new Map<string, Array<(...args: any[]) => any>>();
  const removed: string[] = [];
  const add = (event: string, fn: (...args: any[]) => any) => {
    listeners.set(event, [...(listeners.get(event) ?? []), fn]);
    return {
      remove: () => {
        removed.push(event);
        listeners.set(event, (listeners.get(event) ?? []).filter(item => item !== fn));
      },
    };
  };
  const emit = (event: string, ...args: any[]) => (listeners.get(event) ?? []).map(fn => fn(...args));
  const count = (event: string) => (listeners.get(event) ?? []).length;
  return { add, emit, count, removed };
}

describe('useDebounce', () => {
  beforeEach(() => jest.useFakeTimers());

  it('returns the first value straight away', () => {
    const { result } = renderHook(({ value }) => useDebounce(value, 200), { value: 'a' });
    expect(result.current).toBe('a');
  });

  it('waits for the delay before taking a new value', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 200), { value: 'a' });
    rerender({ value: 'b' });
    expect(result.current).toBe('a');
    act(() => jest.advanceTimersByTime(199));
    expect(result.current).toBe('a');
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('b');
  });

  it('only keeps the last of several quick changes', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 300), { value: 1 });
    rerender({ value: 2 });
    act(() => jest.advanceTimersByTime(100));
    rerender({ value: 3 });
    act(() => jest.advanceTimersByTime(100));
    rerender({ value: 4 });
    act(() => jest.advanceTimersByTime(299));
    expect(result.current).toBe(1);
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe(4);
  });

  it('uses 300 ms when no delay is given', () => {
    const { result, rerender } = renderHook(({ value }) => useDebounce(value), { value: 'x' });
    rerender({ value: 'y' });
    act(() => jest.advanceTimersByTime(299));
    expect(result.current).toBe('x');
    act(() => jest.advanceTimersByTime(1));
    expect(result.current).toBe('y');
  });

  it('does not update after unmount', () => {
    const clear = jest.spyOn(globalThis, 'clearTimeout');
    const { rerender, unmount } = renderHook(({ value }) => useDebounce(value, 100), { value: 'a' });
    rerender({ value: 'b' });
    unmount();
    expect(clear).toHaveBeenCalled();
  });
});

describe('useThrottle', () => {
  beforeEach(() => jest.useFakeTimers());

  it('returns the first value straight away', () => {
    const { result } = renderHook(({ value }) => useThrottle(value, 200), { value: 0 });
    expect(result.current).toBe(0);
  });

  it('takes a new value once the limit has passed', () => {
    const { result, rerender } = renderHook(({ value }) => useThrottle(value, 200), { value: 0 });
    rerender({ value: 1 });
    act(() => jest.advanceTimersByTime(200));
    expect(result.current).toBe(1);
  });

  it('holds back values that arrive inside the limit', () => {
    const { result, rerender } = renderHook(({ value }) => useThrottle(value, 200), { value: 0 });
    rerender({ value: 1 });
    act(() => jest.advanceTimersByTime(50));
    expect(result.current).toBe(0);
  });
});

describe('useThrottleCallback', () => {
  it('runs the first call and drops calls inside the limit', () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(10_000);
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottleCallback(fn, 500), undefined);
    result.current('a');
    result.current('b');
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith('a');
    now.mockReturnValue(10_499);
    result.current('c');
    expect(fn).toHaveBeenCalledTimes(1);
    now.mockReturnValue(10_500);
    result.current('d');
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith('d');
  });

  it('passes every argument through', () => {
    jest.spyOn(Date, 'now').mockReturnValue(5_000);
    const fn = jest.fn();
    const { result } = renderHook(() => useThrottleCallback(fn), undefined);
    result.current(1, 'two', { three: 3 });
    expect(fn).toHaveBeenCalledWith(1, 'two', { three: 3 });
  });
});

describe('useToggle', () => {
  it('starts off by default', () => {
    const { result } = renderHook(() => useToggle(), undefined);
    expect(result.current[0]).toBe(false);
  });

  it('starts from the given value', () => {
    const { result } = renderHook(() => useToggle(true), undefined);
    expect(result.current[0]).toBe(true);
  });

  it('flips on each toggle', () => {
    const { result } = renderHook(() => useToggle(), undefined);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
  });

  it('sets an exact value', () => {
    const { result } = renderHook(() => useToggle(), undefined);
    act(() => result.current[2](true));
    expect(result.current[0]).toBe(true);
    act(() => result.current[2](true));
    expect(result.current[0]).toBe(true);
  });

  it('keeps the same toggle function between renders', () => {
    const { result, rerender } = renderHook(() => useToggle(), undefined);
    const first = result.current[1];
    rerender(undefined);
    expect(result.current[1]).toBe(first);
  });
});

describe('usePrevious', () => {
  it('is undefined on the first render', () => {
    const { result } = renderHook(({ value }) => usePrevious(value), { value: 1 });
    expect(result.current).toBeUndefined();
  });

  it('returns the value from the render before', () => {
    const { result, rerender } = renderHook(({ value }) => usePrevious(value), { value: 1 });
    rerender({ value: 2 });
    expect(result.current).toBe(1);
    rerender({ value: 5 });
    expect(result.current).toBe(2);
  });

  it('keeps the same value when it does not change', () => {
    const { result, rerender } = renderHook(({ value }) => usePrevious(value), { value: 'a' });
    rerender({ value: 'a' });
    expect(result.current).toBe('a');
  });
});

describe('useAsync', () => {
  const flush = () => act(async () => {
    await Promise.resolve();
  });

  it('does not run until asked by default', () => {
    const fn = jest.fn().mockResolvedValue(1);
    const { result } = renderHook(() => useAsync(fn), undefined);
    expect(fn).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ data: null, loading: false, error: null });
  });

  it('runs on mount when immediate', async () => {
    const fn = jest.fn().mockResolvedValue('ready');
    const { result } = renderHook(() => useAsync(fn, true), undefined);
    expect(result.current.loading).toBe(true);
    await flush();
    expect(fn).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ data: 'ready', loading: false, error: null });
  });

  it('stores data and returns it from execute', async () => {
    const fn = jest.fn(async (a: number, b: number) => a + b);
    const { result } = renderHook(() => useAsync(fn), undefined);
    let returned: number | null = null;
    await act(async () => {
      returned = await result.current.execute(2, 3);
    });
    expect(fn).toHaveBeenCalledWith(2, 3);
    expect(returned).toBe(5);
    expect(result.current.data).toBe(5);
    expect(result.current.loading).toBe(false);
  });

  it('keeps the error message and returns null on failure', async () => {
    const fn = jest.fn().mockRejectedValue(new Error('offline'));
    const { result } = renderHook(() => useAsync(fn), undefined);
    let returned: unknown = 'unset';
    await act(async () => {
      returned = await result.current.execute();
    });
    expect(returned).toBeNull();
    expect(result.current.error).toBe('offline');
    expect(result.current.loading).toBe(false);
  });

  it('falls back to a default message when the error has none', async () => {
    const fn = jest.fn().mockRejectedValue({});
    const { result } = renderHook(() => useAsync(fn), undefined);
    await act(async () => {
      await result.current.execute();
    });
    expect(result.current.error).toBe('Có lỗi xảy ra trong quá trình xử lý');
  });

  it('clears an old error on the next run', async () => {
    const fn = jest.fn().mockRejectedValueOnce(new Error('first')).mockResolvedValueOnce('ok');
    const { result } = renderHook(() => useAsync(fn), undefined);
    await act(async () => {
      await result.current.execute();
    });
    expect(result.current.error).toBe('first');
    await act(async () => {
      await result.current.execute();
    });
    expect(result.current.error).toBeNull();
    expect(result.current.data).toBe('ok');
  });

  it('shows loading while the call is in flight', async () => {
    let resolve!: (value: string) => void;
    const fn = jest.fn(() => new Promise<string>(r => (resolve = r)));
    const { result } = renderHook(() => useAsync(fn), undefined);
    let pending!: Promise<unknown>;
    act(() => {
      pending = result.current.execute();
    });
    expect(result.current.loading).toBe(true);
    await act(async () => {
      resolve('done');
      await pending;
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.data).toBe('done');
  });
});

describe('useAppState', () => {
  // The React Native Jest mock does not hold a real state string, so pin one per test.
  const original = Object.getOwnPropertyDescriptor(AppState, 'currentState');
  const setCurrentState = (state: string) =>
    Object.defineProperty(AppState, 'currentState', { value: state, configurable: true, writable: true });
  afterEach(() => {
    if (original) Object.defineProperty(AppState, 'currentState', original);
  });

  it('reports the current state and follows changes', () => {
    setCurrentState('active');
    const events = captureListeners();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(events.add as any);
    const { result } = renderHook(() => useAppState(), undefined);
    expect(result.current.isForeground).toBe(true);
    act(() => {
      events.emit('change', 'background');
    });
    expect(result.current).toEqual({ appState: 'background', isForeground: false, isBackground: true });
    act(() => {
      events.emit('change', 'inactive');
    });
    expect(result.current).toEqual({ appState: 'inactive', isForeground: false, isBackground: false });
  });

  it('starts from the state the app is in', () => {
    setCurrentState('background');
    jest.spyOn(AppState, 'addEventListener').mockImplementation(captureListeners().add as any);
    const { result } = renderHook(() => useAppState(), undefined);
    expect(result.current).toEqual({ appState: 'background', isForeground: false, isBackground: true });
  });

  it('calls onChange with each new state', () => {
    const events = captureListeners();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(events.add as any);
    const onChange = jest.fn();
    renderHook(() => useAppState(onChange), undefined);
    act(() => {
      events.emit('change', 'background');
      events.emit('change', 'active');
    });
    expect(onChange.mock.calls).toEqual([['background'], ['active']]);
  });

  it('stops listening on unmount', () => {
    const events = captureListeners();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(events.add as any);
    const { unmount } = renderHook(() => useAppState(), undefined);
    expect(events.count('change')).toBe(1);
    unmount();
    expect(events.count('change')).toBe(0);
  });
});

describe('useBackHandler', () => {
  it('registers the handler for the hardware back button', () => {
    const events = captureListeners();
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation(events.add as any);
    const handler = jest.fn(() => true);
    renderHook(() => useBackHandler(handler), undefined);
    expect(events.emit('hardwareBackPress')).toEqual([true]);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('swaps the handler when it changes', () => {
    const events = captureListeners();
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation(events.add as any);
    const first = jest.fn(() => false);
    const second = jest.fn(() => true);
    const { rerender } = renderHook(({ handler }) => useBackHandler(handler), { handler: first });
    rerender({ handler: second });
    expect(events.count('hardwareBackPress')).toBe(1);
    expect(events.emit('hardwareBackPress')).toEqual([true]);
    expect(first).not.toHaveBeenCalled();
  });

  it('removes the handler on unmount', () => {
    const events = captureListeners();
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation(events.add as any);
    const { unmount } = renderHook(() => useBackHandler(() => true), undefined);
    unmount();
    expect(events.count('hardwareBackPress')).toBe(0);
  });
});

describe('useDoubleBackExit', () => {
  const setup = (message?: string, delay?: number) => {
    const events = captureListeners();
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation(events.add as any);
    const exit = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => undefined);
    const now = jest.spyOn(Date, 'now').mockReturnValue(100_000);
    renderHook(() => useDoubleBackExit(message, delay), undefined);
    return { press: () => events.emit('hardwareBackPress')[0], exit, now };
  };

  it('shows a hint on the first press and keeps the app open', () => {
    const { press, exit } = setup();
    expect(press()).toBe(true);
    expect(exit).not.toHaveBeenCalled();
    expect(mockToastShow).toHaveBeenCalledWith({
      type: 'info',
      message: 'Nhấn lần nữa để thoát ứng dụng',
      duration: 2000,
    });
  });

  it('exits on a second press inside the delay', () => {
    const { press, exit, now } = setup();
    press();
    now.mockReturnValue(101_999);
    expect(press()).toBe(true);
    expect(exit).toHaveBeenCalledTimes(1);
  });

  it('starts over when the second press is too late', () => {
    const { press, exit, now } = setup();
    press();
    now.mockReturnValue(102_000);
    press();
    expect(exit).not.toHaveBeenCalled();
    expect(mockToastShow).toHaveBeenCalledTimes(2);
  });

  it('uses the given message and delay', () => {
    const { press, exit, now } = setup('Press again', 500);
    press();
    expect(mockToastShow).toHaveBeenCalledWith({ type: 'info', message: 'Press again', duration: 500 });
    now.mockReturnValue(100_600);
    press();
    expect(exit).not.toHaveBeenCalled();
  });
});

describe('useKeyboard', () => {
  const setup = () => {
    const events = captureListeners();
    jest.spyOn(Keyboard, 'addListener').mockImplementation(events.add as any);
    const hook = renderHook(() => useKeyboard(), undefined);
    return { events, ...hook };
  };
  // Jest runs the iOS preset, so the hook listens to the "will" events.
  const SHOW = 'keyboardWillShow';
  const HIDE = 'keyboardWillHide';

  it('starts hidden', () => {
    const { result } = setup();
    expect(result.current.isKeyboardVisible).toBe(false);
    expect(result.current.keyboardHeight).toBe(0);
  });

  it('tracks height while shown and resets when hidden', () => {
    const { result, events } = setup();
    act(() => {
      events.emit(SHOW, { endCoordinates: { height: 320 } });
    });
    expect(result.current.isKeyboardVisible).toBe(true);
    expect(result.current.keyboardHeight).toBe(320);
    act(() => {
      events.emit(HIDE);
    });
    expect(result.current.isKeyboardVisible).toBe(false);
    expect(result.current.keyboardHeight).toBe(0);
  });

  it('exposes Keyboard.dismiss', () => {
    const { result } = setup();
    expect(result.current.dismiss).toBe(Keyboard.dismiss);
  });

  it('removes both listeners on unmount', () => {
    const { events, unmount } = setup();
    expect(events.count(SHOW)).toBe(1);
    expect(events.count(HIDE)).toBe(1);
    unmount();
    expect(events.removed.sort()).toEqual([HIDE, SHOW].sort());
  });
});

describe('useNetworkStatus', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });
  const respond = (...statuses: Array<number | Error>) => {
    const fetchMock = jest.fn();
    statuses.forEach(status =>
      status instanceof Error ? fetchMock.mockRejectedValueOnce(status) : fetchMock.mockResolvedValueOnce({ status }),
    );
    globalThis.fetch = fetchMock as any;
    return fetchMock;
  };
  const setup = (url?: string) => {
    const events = captureListeners();
    jest.spyOn(AppState, 'addEventListener').mockImplementation(events.add as any);
    const hook = renderHook(() => useNetworkStatus(url), undefined);
    return { events, ...hook };
  };
  const settle = () => act(async () => {
    for (let i = 0; i < 5; i += 1) await Promise.resolve();
  });

  it('checks once on mount and stays online on 204', async () => {
    const fetchMock = respond(204);
    const { result } = setup('https://ping.test/204');
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toMatch(/^https:\/\/ping\.test\/204\?_t=\d+$/);
    expect(result.current.isConnected).toBe(true);
    expect(result.current.isChecking).toBe(false);
  });

  it('goes offline on a server error status', async () => {
    respond(503);
    const { result } = setup();
    await settle();
    expect(result.current.isConnected).toBe(false);
  });

  it('retries once when the first request throws', async () => {
    const fetchMock = respond(new Error('socket'), 204);
    const { result } = setup();
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[1][0]).toBe('https://www.google.com/generate_204');
    expect(result.current.isConnected).toBe(true);
  });

  it('goes offline when the retry also fails', async () => {
    respond(new Error('socket'), new Error('still down'));
    const { result } = setup();
    await settle();
    expect(result.current.isConnected).toBe(false);
    expect(result.current.isChecking).toBe(false);
  });

  it('checks again when the app comes back to the foreground', async () => {
    const fetchMock = respond(204, 204);
    const { events } = setup();
    await settle();
    act(() => {
      events.emit('change', 'background');
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    act(() => {
      events.emit('change', 'active');
    });
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('returns the result from checkConnection', async () => {
    respond(204, 500);
    const { result } = setup();
    await settle();
    let online: boolean | undefined;
    await act(async () => {
      online = await result.current.checkConnection();
    });
    expect(online).toBe(false);
    expect(result.current.isConnected).toBe(false);
  });
});
