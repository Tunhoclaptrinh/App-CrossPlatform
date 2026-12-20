import React from 'react';
import { PanResponder, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { Mic, Square } from 'lucide-react-native';
import i18n from '@/i18n';
import { Colors, RadiusPresets } from '@/constants';
import { useAppStore } from '@/hooks/useAppStore';
import { MicButton } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/MicButton';
import { SendPanel, sendTimes } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/SendPanel';
import { createChatStyles } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/chat/styles';
import type { AutomationConnection } from '@/types/evesense';

const styles = createChatStyles(Colors.light, false, RadiusPresets.sharp, { top: 0, bottom: 0 });
const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);

let view: TestRenderer.ReactTestRenderer | undefined;
beforeAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', globalContrast: 'normal', reduceMotion: true, hapticsEnabled: false } as never);
});
afterEach(() => {
  act(() => view?.unmount());
  view = undefined;
  jest.clearAllMocks();
  jest.useRealTimers();
});

describe('MicButton', () => {
  const handlers = {
    onPress: jest.fn(),
    onLongPress: jest.fn(),
    onHoldRelease: jest.fn(),
    onHoldCancel: jest.fn(),
    onLock: jest.fn(),
  };
  const render = (props: Partial<React.ComponentProps<typeof MicButton>> = {}) => {
    act(() => {
      view = TestRenderer.create(
        <MicButton styles={styles} testID="mic" accessibilityLabel="Microphone" active={false} {...handlers} {...props} />,
      );
    });
  };
  const rerender = (props: Partial<React.ComponentProps<typeof MicButton>>) => {
    act(() => {
      view!.update(<MicButton styles={styles} testID="mic" accessibilityLabel="Microphone" active={false} {...handlers} {...props} />);
    });
  };
  const host = () => view!.root.findAll(node => node.props.testID === 'mic' && node.props.onAccessibilityAction)[0];
  const event = { nativeEvent: {} } as never;
  type Config = Parameters<typeof PanResponder.create>[0];
  let config: Config;
  const gestureOf = (gesture: { dx?: number; dy?: number }) => ({ dx: 0, dy: 0, ...gesture }) as never;
  const grant = () => act(() => {
    config.onPanResponderGrant?.(event, gestureOf({}));
  });
  const release = (gesture: { dx?: number; dy?: number } = {}) => act(() => {
    config.onPanResponderRelease?.(event, gestureOf(gesture));
  });
  const terminate = () => act(() => {
    config.onPanResponderTerminate?.(event, gestureOf({}));
  });
  const hold = () => {
    grant();
    act(() => {
      jest.advanceTimersByTime(300);
    });
  };

  beforeEach(() => {
    jest.useFakeTimers();
    const create = PanResponder.create;
    jest.spyOn(PanResponder, 'create').mockImplementation(next => {
      config = next;
      return create(next);
    });
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('is an accessible button with its label and enabled state', () => {
    render();
    expect(host().props).toMatchObject({
      accessible: true,
      accessibilityRole: 'button',
      accessibilityLabel: 'Microphone',
      accessibilityState: { disabled: false },
    });
  });

  it('shows a mic when idle and a stop square while active', () => {
    render();
    expect(view!.root.findAllByType(Mic)).toHaveLength(1);
    expect(view!.root.findAllByType(Square)).toHaveLength(0);
    rerender({ active: true });
    expect(view!.root.findAllByType(Square)).toHaveLength(1);
    expect(view!.root.findAllByType(Mic)).toHaveLength(0);
  });

  it('reports and dims the disabled state', () => {
    render({ disabled: true });
    expect(host().props.accessibilityState).toEqual({ disabled: true });
    expect(host().props.style).toEqual(expect.arrayContaining([styles.disabled]));
  });

  it('does not take the touch when disabled', () => {
    render({ disabled: true });
    expect(config.onStartShouldSetPanResponder?.(event, gestureOf({}))).toBe(false);
  });

  it('takes the touch when enabled and keeps it', () => {
    render();
    expect(config.onStartShouldSetPanResponder?.(event, gestureOf({}))).toBe(true);
    expect(config.onPanResponderTerminationRequest?.(event, gestureOf({}))).toBe(false);
  });

  it('reads the latest disabled flag without rebuilding the responder', () => {
    render();
    rerender({ disabled: true });
    expect(config.onStartShouldSetPanResponder?.(event, gestureOf({}))).toBe(false);
  });

  it('builds its responder once across re-renders', () => {
    render();
    rerender({ active: true });
    rerender({ disabled: true });
    expect(PanResponder.create).toHaveBeenCalledTimes(1);
  });

  it('treats a short touch as a tap', () => {
    render();
    grant();
    act(() => {
      jest.advanceTimersByTime(299);
    });
    release();
    expect(handlers.onPress).toHaveBeenCalledTimes(1);
    expect(handlers.onLongPress).not.toHaveBeenCalled();
    expect(handlers.onHoldRelease).not.toHaveBeenCalled();
  });

  it('starts recording after holding 300 ms', () => {
    render();
    hold();
    expect(handlers.onLongPress).toHaveBeenCalledTimes(1);
  });

  it('stops the recording when a hold is released in place', () => {
    render();
    hold();
    release();
    expect(handlers.onHoldRelease).toHaveBeenCalledTimes(1);
    expect(handlers.onPress).not.toHaveBeenCalled();
    expect(handlers.onHoldCancel).not.toHaveBeenCalled();
  });

  it('locks the recording when slid up past the lock distance', () => {
    render();
    hold();
    release({ dy: -57 });
    expect(handlers.onLock).toHaveBeenCalledTimes(1);
    expect(handlers.onHoldRelease).not.toHaveBeenCalled();
  });

  it('does not lock for a short slide up', () => {
    render();
    hold();
    release({ dy: -56 });
    expect(handlers.onLock).not.toHaveBeenCalled();
    expect(handlers.onHoldRelease).toHaveBeenCalledTimes(1);
  });

  it('keeps a slid-up recording going when no lock handler is given', () => {
    render({ onLock: undefined });
    hold();
    release({ dy: -100 });
    expect(handlers.onHoldRelease).not.toHaveBeenCalled();
    expect(handlers.onHoldCancel).not.toHaveBeenCalled();
  });

  it('drops the recording when slid left past the cancel distance', () => {
    render();
    hold();
    release({ dx: -71 });
    expect(handlers.onHoldCancel).toHaveBeenCalledTimes(1);
    expect(handlers.onHoldRelease).not.toHaveBeenCalled();
  });

  it('prefers the lock when slid both up and left', () => {
    render();
    hold();
    release({ dx: -100, dy: -100 });
    expect(handlers.onLock).toHaveBeenCalledTimes(1);
    expect(handlers.onHoldCancel).not.toHaveBeenCalled();
  });

  it('only stops (taps) while active, never starting a hold', () => {
    render({ active: true });
    grant();
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    release({ dx: -100 });
    expect(handlers.onLongPress).not.toHaveBeenCalled();
    expect(handlers.onPress).toHaveBeenCalledTimes(1);
    expect(handlers.onHoldCancel).not.toHaveBeenCalled();
  });

  it('forgets the hold when the system takes the touch', () => {
    render();
    grant();
    terminate();
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(handlers.onLongPress).not.toHaveBeenCalled();
  });

  it('treats the next touch as a tap after a terminated hold', () => {
    render();
    hold();
    terminate();
    grant();
    release();
    expect(handlers.onPress).toHaveBeenCalledTimes(1);
    expect(handlers.onHoldRelease).not.toHaveBeenCalled();
  });

  it('calls the latest handlers after a re-render', () => {
    render();
    const onPress = jest.fn();
    rerender({ onPress });
    grant();
    release();
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(handlers.onPress).not.toHaveBeenCalled();
  });

  it('clears the hold timer on unmount', () => {
    render();
    grant();
    act(() => view!.unmount());
    view = undefined;
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(handlers.onLongPress).not.toHaveBeenCalled();
  });

  it('maps accessibility actions to tap and hold', () => {
    render();
    act(() => {
      host().props.onAccessibilityAction({ nativeEvent: { actionName: 'longpress' } });
    });
    expect(handlers.onLongPress).toHaveBeenCalledTimes(1);
    act(() => {
      host().props.onAccessibilityAction({ nativeEvent: { actionName: 'activate' } });
    });
    expect(handlers.onPress).toHaveBeenCalledTimes(1);
    expect(host().props.accessibilityActions).toEqual([{ name: 'activate' }, { name: 'longpress' }]);
  });
});

describe('SendPanel', () => {
  const conn = (id: string, name: string): AutomationConnection => ({ id, name, provider: 'make', webhookUrl: `https://hook.example/${id}` } as AutomationConnection);
  const CONNECTIONS = [conn('a', 'Make A'), conn('b', 'Make B'), conn('c', 'Make C')];
  const handlers = {
    onNow: jest.fn(),
    onLocal: jest.fn(),
    onMasked: jest.fn(),
    onSchedule: jest.fn(),
    onMany: jest.fn(),
    onClose: jest.fn(),
  };
  const render = (props: Partial<React.ComponentProps<typeof SendPanel>> = {}) => {
    act(() => {
      view = TestRenderer.create(
        <SendPanel styles={styles} destination="My Make" connections={CONNECTIONS} canSend canCloud {...handlers} {...props} />,
      );
    });
  };
  const all = (testID: string) => view!.root.findAll(node => node.props.testID === testID && node.props.onPress !== undefined && typeof node.type !== 'string');
  const row = (testID: string) => all(testID)[0];
  const has = (testID: string) => view!.root.findAll(node => node.props.testID === testID).length > 0;
  const press = (testID: string) => act(() => {
    row(testID).props.onPress();
  });
  const texts = () => view!.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
  const rowIds = () => [...new Set(view!.root.findAll(node => typeof node.props.testID === 'string' && /^send-(now|later|wifi|many|local|masked|at-|many-)/.test(node.props.testID)).map(node => node.props.testID as string))];

  it('lists every way to send in order', () => {
    render();
    expect(rowIds()).toEqual(['send-now', 'send-later', 'send-wifi', 'send-many', 'send-local', 'send-masked']);
    expect(texts()).toEqual(expect.arrayContaining([t('evesense.chat.send.title'), 'My Make']));
  });

  it('shows only now and masked without optional handlers', () => {
    render({ onSchedule: undefined, onMany: undefined, onLocal: undefined });
    expect(rowIds()).toEqual(['send-now', 'send-masked']);
  });

  it('hides "several places" with only one connection', () => {
    render({ connections: [conn('a', 'Make A')] });
    expect(has('send-many')).toBe(false);
  });

  it('sends now, masked and locally through their callbacks', () => {
    render();
    press('send-now');
    press('send-masked');
    press('send-local');
    expect(handlers.onNow).toHaveBeenCalledTimes(1);
    expect(handlers.onMasked).toHaveBeenCalledTimes(1);
    expect(handlers.onLocal).toHaveBeenCalledTimes(1);
  });

  it('queues for Wi-Fi only', () => {
    render();
    press('send-wifi');
    expect(handlers.onSchedule).toHaveBeenCalledWith({ wifiOnly: true });
  });

  it('disables every row when nothing can be sent', () => {
    render({ canSend: false });
    for (const id of ['send-now', 'send-later', 'send-wifi', 'send-many', 'send-local', 'send-masked']) {
      expect(row(id).props.disabled).toBe(true);
    }
  });

  it('keeps device rows but disables cloud rows in on-device mode', () => {
    render({ canCloud: false });
    expect(row('send-now').props.disabled).toBe(false);
    expect(row('send-local').props.disabled).toBe(false);
    expect(row('send-masked').props.disabled).toBe(false);
    expect(row('send-later').props.disabled).toBe(true);
    expect(row('send-wifi').props.disabled).toBe(true);
    expect(row('send-many').props.disabled).toBe(true);
    expect(texts()).toContain(t('evesense.chat.send.deviceMode'));
  });

  it('does not show the device-mode note when the cloud is on', () => {
    render();
    expect(texts()).not.toContain(t('evesense.chat.send.deviceMode'));
  });

  it('opens the time choices with a back link and the app-must-run note', () => {
    render();
    press('send-later');
    expect(rowIds()).toEqual(['send-at-inOneHour', 'send-at-tonight', 'send-at-morning']);
    expect(has('send-back')).toBe(true);
    expect(texts()).toContain(t('evesense.chat.send.appMustRun'));
    expect(texts()).toEqual(expect.arrayContaining([t('evesense.chat.send.inOneHour'), t('evesense.chat.send.tonight'), t('evesense.chat.send.morning')]));
  });

  it('schedules at the chosen time as an ISO string', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 20, 10, 0, 0));
    render();
    press('send-later');
    press('send-at-tonight');
    expect(handlers.onSchedule).toHaveBeenCalledWith({ at: new Date(2026, 11, 20, 20, 0, 0).toISOString() });
    press('send-at-morning');
    expect(handlers.onSchedule).toHaveBeenLastCalledWith({ at: new Date(2026, 11, 21, 8, 0, 0).toISOString() });
    press('send-at-inOneHour');
    expect(handlers.onSchedule).toHaveBeenLastCalledWith({ at: new Date(2026, 11, 20, 11, 0, 0).toISOString() });
  });

  it('goes back to the main list from the time choices', () => {
    render();
    press('send-later');
    press('send-back');
    expect(has('send-back')).toBe(false);
    expect(rowIds()[0]).toBe('send-now');
  });

  it('lists the connections as unchecked choices with a disabled confirm', () => {
    render();
    press('send-many');
    expect(rowIds()).toEqual(['send-many-a', 'send-many-b', 'send-many-c', 'send-many-confirm']);
    expect(row('send-many-a').props.accessibilityState).toEqual({ disabled: false, selected: false });
    expect(row('send-many-confirm').props.disabled).toBe(true);
    expect(row('send-many-confirm').props.title).toBe(t('evesense.chat.send.manyConfirm', { count: 0 }));
    expect(texts()).toEqual(expect.arrayContaining(['Make A', 'Make B', 'Make C']));
  });

  it('toggles connections and sends to the chosen ones in pick order', () => {
    render();
    press('send-many');
    press('send-many-c');
    press('send-many-a');
    expect(row('send-many-c').props.accessibilityState.selected).toBe(true);
    expect(row('send-many-confirm').props.disabled).toBe(false);
    expect(row('send-many-confirm').props.title).toBe(t('evesense.chat.send.manyConfirm', { count: 2 }));
    press('send-many-confirm');
    expect(handlers.onMany).toHaveBeenCalledWith(['c', 'a']);
  });

  it('unchecks a connection tapped twice', () => {
    render();
    press('send-many');
    press('send-many-b');
    press('send-many-b');
    expect(row('send-many-b').props.accessibilityState.selected).toBe(false);
    expect(row('send-many-confirm').props.disabled).toBe(true);
  });

  it('keeps the picks after going back and returning', () => {
    render();
    press('send-many');
    press('send-many-b');
    press('send-back');
    press('send-many');
    expect(row('send-many-b').props.accessibilityState.selected).toBe(true);
  });

  it('closes from the done action and the backdrop', () => {
    render();
    const done = view!.root.findAll(node => node.props.accessibilityLabel === t('evesense.chat.close') && node.props.onPress && typeof node.type !== 'string');
    expect(done.length).toBeGreaterThan(0);
    act(() => {
      done.forEach(node => node.props.onPress());
    });
    expect(handlers.onClose).toHaveBeenCalled();
    expect(has('send-panel')).toBe(true);
  });

  it('shows weekday and time for each scheduled choice in Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    try {
      render();
      press('send-later');
      const times = sendTimes();
      const subtitle = times.morning.toLocaleString('vi-VN', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
      expect(texts()).toContain(subtitle);
    } finally {
      await act(async () => {
        await i18n.changeLanguage('en');
      });
    }
  });

  it('hints tonight at 20:00 in the later row', () => {
    render();
    const tonight = sendTimes().tonight.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    expect(texts()).toContain(t('evesense.chat.send.laterHint', { time: tonight }));
  });
});

describe('sendTimes', () => {
  it('keeps tonight on the same day before 20:00', () => {
    const now = new Date(2026, 11, 20, 19, 59);
    const times = sendTimes(now);
    expect(times.tonight).toEqual(new Date(2026, 11, 20, 20, 0, 0, 0));
    expect(times.morning).toEqual(new Date(2026, 11, 21, 8, 0, 0, 0));
  });

  it('moves tonight to tomorrow at exactly 20:00', () => {
    const times = sendTimes(new Date(2026, 11, 20, 20, 0, 0, 0));
    expect(times.tonight).toEqual(new Date(2026, 11, 21, 20, 0, 0, 0));
  });

  it('crosses month and year boundaries', () => {
    const times = sendTimes(new Date(2026, 11, 31, 23, 30));
    expect(times.inOneHour).toEqual(new Date(2027, 0, 1, 0, 30));
    expect(times.tonight).toEqual(new Date(2027, 0, 1, 20, 0, 0, 0));
    expect(times.morning).toEqual(new Date(2027, 0, 1, 8, 0, 0, 0));
  });
});
