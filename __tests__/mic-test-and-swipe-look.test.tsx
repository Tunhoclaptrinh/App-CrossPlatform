import React from 'react';
import { AccessibilityInfo, AppState, type AppStateStatus } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { Colors, RadiusPresets } from '@/constants';
import { useAppStore } from '@/hooks/useAppStore';
import { useMicTest } from '@/screens/GestureVoiceSettings/useMicTest';
import { useSwipeableAppearance } from '@/components/common/AppSwipeableRow/useSwipeableAppearance';

const mockPermission = jest.fn();
const mockCreate = jest.fn();
jest.mock('@/services/evesense/nativeMedia', () => ({
  requestCapturePermission: (kind: string) => mockPermission(kind),
  createNativeDictation: (options: unknown) => mockCreate(options),
}));
const mockStopSpeaking = jest.fn();
jest.mock('@/services/device', () => ({
  stopSpeaking: () => mockStopSpeaking(),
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
  view = tree;
  return {
    result,
    rerender: (props: P) => act(() => {
      tree.update(<Probe hookProps={props} />);
    }),
  };
}

let view: TestRenderer.ReactTestRenderer | undefined;
const flush = () => act(async () => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
});

afterEach(() => {
  act(() => view?.unmount());
  view = undefined;
  jest.clearAllMocks();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('useMicTest', () => {
  type Options = {
    locale: string;
    offline: boolean;
    isCurrent: () => boolean;
    onReady: () => void;
    onText: (text: string) => void;
    onStop: () => void;
    onError: (error: Error) => void;
  };
  let listeners: ((state: AppStateStatus) => void)[];
  let removed: number;
  let session: { start: jest.Mock; stop: jest.Mock; dispose: jest.Mock };
  const options = (call = 0): Options => mockCreate.mock.calls[call][0];
  const emit = (state: AppStateStatus) => act(() => {
    [...listeners].forEach(listener => listener(state));
  });
  const makeSession = () => ({ start: jest.fn(async () => undefined), stop: jest.fn(), dispose: jest.fn() });

  beforeEach(() => {
    listeners = [];
    removed = 0;
    (AppState as { currentState: string }).currentState = 'active';
    jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
      const typed = listener as (state: AppStateStatus) => void;
      listeners.push(typed);
      return {
        remove: () => {
          removed += 1;
          listeners = listeners.filter(entry => entry !== typed);
        },
      } as never;
    });
    session = makeSession();
    mockPermission.mockResolvedValue(undefined);
    mockCreate.mockImplementation(async () => session);
  });

  const mount = (locale = 'vi-VN', offline = false) => renderHook(({ l, o }) => useMicTest(l, o), { l: locale, o: offline });
  const toggle = async (hook: ReturnType<typeof mount>) => {
    await act(async () => {
      hook.result.current.toggle();
    });
    await flush();
  };

  it('starts idle with nothing heard and no error', () => {
    const hook = mount();
    expect(hook.result.current).toMatchObject({ phase: 'idle', heard: '', error: '' });
  });

  it('asks for the microphone, silences voice previews and opens dictation', async () => {
    const hook = mount('en-US', true);
    await toggle(hook);
    expect(mockStopSpeaking).toHaveBeenCalledTimes(1);
    expect(mockPermission).toHaveBeenCalledWith('microphone');
    expect(options()).toMatchObject({ locale: 'en-US', offline: true });
    expect(session.start).toHaveBeenCalledTimes(1);
    expect(hook.result.current.phase).toBe('preparing');
  });

  it('shows "preparing" while the permission dialog is open', async () => {
    mockPermission.mockReturnValue(new Promise(() => undefined));
    const hook = mount();
    await toggle(hook);
    expect(hook.result.current.phase).toBe('preparing');
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('moves to listening when the recognizer is ready', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onReady();
    });
    expect(hook.result.current.phase).toBe('listening');
  });

  it('shows the words heard and ignores empty results', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onText('xin chào');
    });
    act(() => {
      options().onText('');
    });
    expect(hook.result.current.heard).toBe('xin chào');
  });

  it('goes idle when the recognizer stops but keeps the session for late words', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onReady();
    });
    act(() => {
      options().onStop();
    });
    expect(hook.result.current.phase).toBe('idle');
    expect(session.dispose).not.toHaveBeenCalled();
    act(() => {
      options().onText('late words');
    });
    expect(hook.result.current.heard).toBe('late words');
  });

  it('stops listening on a second tap while listening', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onReady();
    });
    await toggle(hook);
    expect(session.stop).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it('cancels on a second tap while still preparing', async () => {
    let grant: () => void = () => undefined;
    mockPermission.mockReturnValue(new Promise<void>(resolve => {
      grant = resolve;
    }));
    const hook = mount();
    await toggle(hook);
    await toggle(hook);
    expect(hook.result.current.phase).toBe('idle');
    await act(async () => {
      grant();
    });
    await flush();
    expect(mockCreate).not.toHaveBeenCalled();
    expect(hook.result.current.phase).toBe('idle');
  });

  it('starts a fresh round after the last one stopped, disposing the old session', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onText('first');
    });
    act(() => {
      options().onStop();
    });
    const first = session;
    session = makeSession();
    await toggle(hook);
    expect(first.dispose).toHaveBeenCalledTimes(1);
    expect(mockCreate).toHaveBeenCalledTimes(2);
    expect(hook.result.current.heard).toBe('');
    expect(options(0).isCurrent()).toBe(false);
    expect(options(1).isCurrent()).toBe(true);
  });

  it('shows the permission error key when the microphone is refused', async () => {
    mockPermission.mockRejectedValue(new Error('microphoneDenied'));
    const hook = mount();
    await toggle(hook);
    expect(hook.result.current).toMatchObject({ phase: 'idle', error: 'microphoneDenied' });
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('falls back to "captureFailed" for a non-Error failure', async () => {
    mockPermission.mockRejectedValue('nope');
    const hook = mount();
    await toggle(hook);
    expect(hook.result.current.error).toBe('captureFailed');
  });

  it('reports a recognizer that fails to start', async () => {
    session.start.mockRejectedValue(new Error('recognizerBusy'));
    const hook = mount();
    await toggle(hook);
    expect(hook.result.current).toMatchObject({ phase: 'idle', error: 'recognizerBusy' });
  });

  it('reports a recognizer that cannot be created', async () => {
    mockCreate.mockRejectedValue(new Error('speechUnavailable'));
    const hook = mount();
    await toggle(hook);
    expect(hook.result.current.error).toBe('speechUnavailable');
  });

  it('reports errors raised during dictation and lets the next tap start again', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onError(new Error('noSpeech'));
    });
    expect(hook.result.current).toMatchObject({ phase: 'idle', error: 'noSpeech' });
    await toggle(hook);
    expect(mockCreate).toHaveBeenCalledTimes(2);
    expect(hook.result.current.error).toBe('');
  });

  it('ignores an error from a round that was cancelled', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      hook.result.current.cancel();
    });
    act(() => {
      options().onError(new Error('late'));
    });
    expect(hook.result.current.error).toBe('');
  });

  it('cancel disposes the session and returns to idle', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onReady();
    });
    act(() => {
      hook.result.current.cancel();
    });
    expect(session.dispose).toHaveBeenCalledTimes(1);
    expect(hook.result.current.phase).toBe('idle');
    expect(options().isCurrent()).toBe(false);
  });

  it('disposes a dictation that arrives after the round was cancelled', async () => {
    let resolveCreate: (value: typeof session) => void = () => undefined;
    mockCreate.mockReturnValue(new Promise(resolve => {
      resolveCreate = resolve;
    }));
    const hook = mount();
    await toggle(hook);
    act(() => {
      hook.result.current.cancel();
    });
    await act(async () => {
      resolveCreate(session);
    });
    await flush();
    expect(session.dispose).toHaveBeenCalledTimes(1);
    expect(session.start).not.toHaveBeenCalled();
  });

  it('closes an open microphone when the app goes to the background', async () => {
    const hook = mount();
    await toggle(hook);
    act(() => {
      options().onReady();
    });
    emit('background');
    expect(session.dispose).toHaveBeenCalledTimes(1);
    expect(hook.result.current.phase).toBe('idle');
  });

  it('ignores background while only the permission dialog is showing', async () => {
    mockPermission.mockReturnValue(new Promise(() => undefined));
    const hook = mount();
    await toggle(hook);
    emit('background');
    expect(hook.result.current.phase).toBe('preparing');
  });

  it('ignores inactive (not background) app states', async () => {
    const hook = mount();
    await toggle(hook);
    emit('inactive');
    expect(session.dispose).not.toHaveBeenCalled();
  });

  it('waits for the app to come back after an Android permission dialog', async () => {
    jest.useFakeTimers();
    mockPermission.mockImplementation(async () => {
      (AppState as { currentState: string }).currentState = 'background';
    });
    const hook = mount();
    await toggle(hook);
    expect(mockCreate).not.toHaveBeenCalled();
    emit('active');
    await flush();
    expect(mockCreate).toHaveBeenCalledTimes(1);
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(hook.result.current.phase).toBe('preparing');
  });

  it('gives up quietly if the app does not come back within 1.5 s', async () => {
    jest.useFakeTimers();
    mockPermission.mockImplementation(async () => {
      (AppState as { currentState: string }).currentState = 'background';
    });
    const hook = mount();
    await toggle(hook);
    act(() => {
      jest.advanceTimersByTime(1499);
    });
    await flush();
    expect(hook.result.current.phase).toBe('preparing');
    act(() => {
      jest.advanceTimersByTime(1);
    });
    await flush();
    expect(mockCreate).not.toHaveBeenCalled();
    expect(hook.result.current).toMatchObject({ phase: 'idle', error: '' });
  });

  it('removes its listeners and disposes the session on unmount', async () => {
    const hook = mount();
    await toggle(hook);
    expect(hook.result.current.phase).toBe('preparing');
    act(() => view!.unmount());
    view = undefined;
    expect(session.dispose).toHaveBeenCalledTimes(1);
    expect(removed).toBeGreaterThanOrEqual(1);
    expect(listeners).toHaveLength(0);
    expect(options().isCurrent()).toBe(false);
  });

  it('passes a new locale to the next round', async () => {
    const hook = mount('vi-VN');
    hook.rerender({ l: 'en-US', o: false });
    await toggle(hook);
    expect(options().locale).toBe('en-US');
  });
});

describe('useSwipeableAppearance', () => {
  let changed: ((value: boolean) => void) | undefined;
  let remove: jest.Mock;
  beforeEach(() => {
    useAppStore.setState({ themeMode: 'light', themeStyle: 'default', radiusPreset: 'sharp', customCardRadius: undefined, reduceMotion: false, accentColor: 'blue' } as never);
    remove = jest.fn();
    changed = undefined;
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
    jest.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation((_event, handler) => {
      changed = handler as (value: boolean) => void;
      return { remove } as never;
    });
  });
  const mount = async () => {
    const hook = renderHook(() => useSwipeableAppearance(), undefined);
    await flush();
    return hook;
  };

  it('is not reduced when neither the app nor the system asks', async () => {
    const hook = await mount();
    expect(hook.result.current.reducedMotion).toBe(false);
  });

  it('follows the app reduce-motion setting', async () => {
    useAppStore.setState({ reduceMotion: true } as never);
    const hook = await mount();
    expect(hook.result.current.reducedMotion).toBe(true);
  });

  it('follows the system reduce-motion setting', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
    const hook = await mount();
    expect(hook.result.current.reducedMotion).toBe(true);
  });

  it('reacts when the system setting changes', async () => {
    const hook = await mount();
    expect(AccessibilityInfo.addEventListener).toHaveBeenCalledWith('reduceMotionChanged', expect.any(Function));
    act(() => {
      changed?.(true);
    });
    expect(hook.result.current.reducedMotion).toBe(true);
    act(() => {
      changed?.(false);
    });
    expect(hook.result.current.reducedMotion).toBe(false);
  });

  it('treats a failed system query as not reduced', async () => {
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(new Error('no a11y'));
    const hook = await mount();
    expect(hook.result.current.reducedMotion).toBe(false);
  });

  it('ignores a system answer that arrives after unmount', async () => {
    let answer: (value: boolean) => void = () => undefined;
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(new Promise(resolve => {
      answer = resolve;
    }));
    const errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    renderHook(() => useSwipeableAppearance(), undefined);
    act(() => view!.unmount());
    view = undefined;
    await act(async () => {
      answer(true);
    });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(errors).not.toHaveBeenCalled();
  });

  it('uses the preset card and control radius', async () => {
    const hook = await mount();
    const { styles } = hook.result.current;
    expect(styles.container.borderRadius).toBe(RadiusPresets.sharp.card);
    expect(styles.foreground.borderRadius).toBe(RadiusPresets.sharp.card);
    expect(styles.action.borderRadius).toBe(RadiusPresets.sharp.control);
  });

  it('prefers a custom card radius', async () => {
    useAppStore.setState({ customCardRadius: 21 } as never);
    const hook = await mount();
    expect(hook.result.current.styles.container.borderRadius).toBe(21);
    expect(hook.result.current.styles.action.borderRadius).toBe(RadiusPresets.sharp.control);
  });

  it('keeps a custom radius of zero instead of the preset', async () => {
    useAppStore.setState({ customCardRadius: 0 } as never);
    const hook = await mount();
    expect(hook.result.current.styles.container.borderRadius).toBe(0);
  });

  it('colours the card, actions and destructive action from the theme', async () => {
    const hook = await mount();
    const { styles } = hook.result.current;
    expect(styles.foreground.backgroundColor).toBe(Colors.light.card);
    expect(styles.destructive.backgroundColor).toBe(Colors.light.errorLight);
    expect(styles.destructiveLabel.color).toBe(Colors.light.errorText);
  });

  it('switches colours with dark mode', async () => {
    useAppStore.setState({ themeMode: 'dark' } as never);
    const hook = await mount();
    expect(hook.result.current.styles.foreground.backgroundColor).toBe(Colors.dark.card);
  });

  it('keeps the same styles object across unrelated re-renders', async () => {
    const hook = await mount();
    const before = hook.result.current.styles;
    act(() => {
      changed?.(true);
    });
    expect(hook.result.current.styles).toBe(before);
  });

  it('rebuilds styles when the radius preset changes', async () => {
    const hook = await mount();
    act(() => {
      useAppStore.setState({ radiusPreset: 'compact' } as never);
    });
    expect(hook.result.current.styles.container.borderRadius).toBe(RadiusPresets.compact.card);
  });
});
