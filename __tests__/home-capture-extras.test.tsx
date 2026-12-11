import React from 'react';
import { Vibration, Platform } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { captureOutcome, CAPTURE_RHYTHMS, playCaptureHaptic } from '../src/screens/EveSenseHome/captureHaptics';
import { enqueueShare } from '../src/screens/EveSenseHome/shareQueue';
import { estimateSpeechMs, useFollowUpListening } from '../src/screens/EveSenseHome/components/HandsFree/useFollowUpListening';
import { IntroGuide } from '../src/screens/EveSenseHome/components/IntroGuide';
import { useAppStore } from '../src/hooks/useAppStore';

describe('capture result vibration', () => {
  it('has a different rhythm for delivered, queued and failed', () => {
    expect(captureOutcome({ success: true, processingState: 'local' })).toBe('success');
    expect(captureOutcome({ success: false, delivery: 'queued' })).toBe('queued');
    expect(captureOutcome({ success: false })).toBe('error');
    expect(new Set(Object.values(CAPTURE_RHYTHMS).map(String)).size).toBe(3);
  });

  it('plays the rhythm only when the setting and haptics are on', () => {
    const os = Platform.OS;
    Platform.OS = 'android';
    const vibrate = jest.spyOn(Vibration, 'vibrate').mockImplementation(() => undefined);
    playCaptureHaptic('queued', true, false);
    expect(vibrate).not.toHaveBeenCalled();
    playCaptureHaptic('queued', true, true);
    expect(vibrate).toHaveBeenCalledWith(CAPTURE_RHYTHMS.queued);
    vibrate.mockRestore();
    Platform.OS = os;
  });
});

describe('shared content queue', () => {
  const share = (text: string) => ({ text, files: [{ uri: `file://${text}`, mimeType: 'text/plain', name: text }] });

  it('never changes the share already handed over and merges the ones behind it', () => {
    const first = share('a');
    const queue = [share('b'), share('c')].reduce(enqueueShare, enqueueShare([], first));
    expect(queue).toHaveLength(2);
    expect(queue[0]).toBe(first);
    expect(queue[1].text).toBe('b\nc');
    expect(queue[1].files.map(file => file.name)).toEqual(['b', 'c']);
  });
});

describe('continuous conversation', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const listen = jest.fn();
  let followUp: ReturnType<typeof useFollowUpListening>;
  const Probe = () => {
    followUp = useFollowUpListening(listen);
    return null;
  };

  it('listens once after the reply, only for captures that began by voice', async () => {
    let view!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => { view = ReactTestRenderer.create(<Probe />); });
    const wait = (ms: number) => act(async () => { jest.advanceTimersByTime(ms); });
    followUp.replied('Đã lưu', 1);
    await wait(60000);
    expect(listen).not.toHaveBeenCalled();
    followUp.begin();
    followUp.replied('Đã lưu', 1);
    await wait(estimateSpeechMs('Đã lưu', 1) - 1);
    expect(listen).not.toHaveBeenCalled();
    await wait(1);
    expect(listen).toHaveBeenCalledTimes(1);
    followUp.replied('Đã lưu', 1);
    await wait(60000);
    followUp.begin();
    followUp.replied('Đã lưu', 1);
    followUp.end();
    await wait(60000);
    expect(listen).toHaveBeenCalledTimes(1);
    await act(async () => view.unmount());
  });

  it('waits longer for long, slow or numeric replies, with a ceiling', () => {
    expect(estimateSpeechMs('45.000', 1)).toBeGreaterThan(estimateSpeechMs('abcdef', 1));
    expect(estimateSpeechMs('một câu trả lời', 0.7)).toBeGreaterThan(estimateSpeechMs('một câu trả lời', 1.5));
    expect(estimateSpeechMs('a'.repeat(5000), 1)).toBe(60000);
  });
});

describe('first-run introduction', () => {
  it('is unseen by default and the flag is persisted', () => {
    expect(useAppStore.getState().introSeen).toBe(false);
    useAppStore.getState().setIntroSeen(true);
    const persisted = useAppStore.persist.getOptions().partialize?.(useAppStore.getState());
    expect(persisted?.introSeen).toBe(true);
    useAppStore.getState().setIntroSeen(false);
  });

  it('can be paged through or skipped', async () => {
    const onDone = jest.fn();
    let view!: ReactTestRenderer.ReactTestRenderer;
    await act(async () => {
      view = ReactTestRenderer.create(
        <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 360, height: 800 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } }}>
          <IntroGuide visible onDone={onDone} />
        </SafeAreaProvider>,
      );
    });
    const press = (testID: string) =>
      act(async () => view.root.findAll(node => node.props.testID === testID && !!node.props.onPress)[0].props.onPress());
    await press('intro-skip');
    expect(onDone).toHaveBeenCalledTimes(1);
    for (let page = 0; page < 6 && onDone.mock.calls.length === 1; page += 1) await press('intro-next');
    expect(onDone).toHaveBeenCalledTimes(2);
    await act(async () => view.unmount());
  });
});
