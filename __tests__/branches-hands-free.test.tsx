import React from 'react';
import { Animated, AppState, PanResponder, type PanResponderCallbacks, StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Camera } from 'lucide-react-native';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { DEFAULT_VOICE_SETTINGS } from '@/types/evesense';
import * as native from '@/services/evesense/nativeMedia';
import * as speech from '@/services/device/eveSenseDevice';
import * as scheduler from '@/services/device/reminders';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import { useSmartSpeaker, FOLLOW_UP_MS } from '@/screens/EveSenseHome/components/HandsFree/useSmartSpeaker';
import { useHandsFree } from '@/screens/EveSenseHome/components/HandsFree/useHandsFree';
import { estimateSpeechMs } from '@/screens/EveSenseHome/components/HandsFree/useFollowUpListening';
import { acquireMicrophone, microphoneOwner } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import { CaptureHero, type CaptureHeroProps } from '@/screens/EveSenseHome/components/CaptureHero/CaptureHero';

let mockFocused = true;
jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'),
  useIsFocused: () => mockFocused,
}));

type Options = Parameters<typeof native.createNativeDictation>[0];
type Dictation = Awaited<ReturnType<typeof native.createNativeDictation>>;
type Draft = Awaited<ReturnType<typeof captureDrafts.list>>[number];
let view: TestRenderer.ReactTestRenderer | undefined;
let sessions: Array<{ options: Options; dispose: jest.Mock }>;
let appListeners: Array<(state: string) => void>;
const advance = async (ms: number) => { await act(async () => { jest.advanceTimersByTime(ms); }); };
const draft = (id: string, note: string): Draft => ({ id, note, status: 'draft', fields: {}, intent: 'auto', pinned: false, updatedAt: '' });
const defer = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((done, fail) => { resolve = done; reject = fail; });
  return { promise, resolve, reject };
};

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-12T10:00:00+07:00'));
  sessions = [];
  appListeners = [];
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  Object.defineProperty(AppState, 'currentState', { configurable: true, value: 'active', writable: true });
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    const call = listener as (state: string) => void;
    appListeners.push(call);
    return { remove: () => { appListeners = appListeners.filter(item => item !== call); } };
  });
  useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, continuousConversation: false }, routingMode: 'edge_local' });
  jest.spyOn(native, 'createNativeDictation').mockImplementation(async options => {
    const session = { options, dispose: jest.fn() };
    sessions.push(session);
    return { start: jest.fn(async () => options.onReady()), stop: jest.fn(), dispose: session.dispose } as Dictation;
  });
  jest.spyOn(speech, 'speak').mockResolvedValue('ok');
  jest.spyOn(speech, 'stopSpeaking').mockImplementation(() => undefined);
});
afterEach(async () => {
  await act(async () => { view?.unmount(); });
  view = undefined;
  jest.restoreAllMocks();
  jest.useRealTimers();
  expect(microphoneOwner()).toBeUndefined();
});

describe('useSmartSpeaker branches', () => {
  let speaker: ReturnType<typeof useSmartSpeaker>;
  const review = jest.fn();
  const activity = jest.fn();
  interface ProbeProps { active?: boolean; reply?: string; withActivity?: boolean }
  function Probe({ active = true, reply, withActivity = true }: ProbeProps) {
    speaker = useSmartSpeaker({
      active, offline: true, reply, onReview: review, onOpenActivity: withActivity ? activity : undefined, onClose: jest.fn(),
    });
    return null;
  }
  const mount = async (props: ProbeProps = {}) => { await act(async () => { view = TestRenderer.create(<Probe {...props} />); }); };
  const say = async (value: string) => {
    const session = sessions.at(-1)!;
    await act(async () => { session.options.onText(value); session.options.onStop(); });
    await advance(1000);
  };
  const spoken = () => jest.mocked(speech.speak).mock.calls.map(call => call[0]);
  const readBack = async () => {
    const call = jest.mocked(speech.speak).mock.calls.at(-1)!;
    await advance(estimateSpeechMs(call[0], speech.VOICE_TUNING[call[1]].rate * (call[2] ?? 1)));
  };
  const wake = async () => { await act(async () => { speaker.wake(); }); };
  const expense = async () => { await wake(); await say('ghi chi tiêu 45 nghìn ăn trưa'); };

  beforeEach(() => { review.mockClear(); activity.mockClear(); });

  test('wake does nothing while the sheet is inactive', async () => {
    await mount({ active: false });
    await wake();
    expect(speaker.phase).toBe('waiting');
    expect(sessions).toHaveLength(0);
    expect(speech.stopSpeaking).not.toHaveBeenCalled();
  });

  test('opening after a reply with continuous conversation listens at once, then times out to waiting', async () => {
    useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, continuousConversation: true } });
    await mount({ reply: 'Đã lưu' });
    expect(speaker.phase).toBe('listening');
    expect(sessions).toHaveLength(1);
    await advance(FOLLOW_UP_MS);
    expect(speaker.phase).toBe('waiting');
  });

  test('a tap after a reply opens only the eight-second follow-up window', async () => {
    await mount({ reply: 'Đã lưu' });
    expect(speaker.phase).toBe('waiting');
    await wake();
    expect(speaker.phase).toBe('listening');
    await advance(FOLLOW_UP_MS - 1);
    expect(speaker.phase).toBe('listening');
    await advance(1);
    expect(speaker.phase).toBe('waiting');
  });

  test('an unknown voice id paces the read-back at rate 1 times the speech rate', async () => {
    useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, aiVoice: 'robot' as never, speechRate: 1, continuousConversation: false } });
    await mount(); await expense();
    const value = spoken().at(-1)!;
    await advance(estimateSpeechMs(value, 1) - 1);
    expect(speaker.phase).toBe('speaking');
    await advance(1);
    expect(speaker.phase).toBe('listening');
  });

  test('speech that resolves after a pause never reopens the microphone', async () => {
    const late = defer<'ok'>();
    jest.mocked(speech.speak).mockReturnValueOnce(late.promise as never);
    await mount(); await expense();
    expect(speaker.phase).toBe('speaking');
    jest.mocked(speech.stopSpeaking).mockClear();
    await act(async () => { speaker.pause(); });
    expect(speech.stopSpeaking).toHaveBeenCalledTimes(1);
    expect(speaker).toMatchObject({ phase: 'waiting', paused: true });
    const count = sessions.length;
    await act(async () => { late.resolve('ok'); });
    await advance(60000);
    expect(speaker.phase).toBe('waiting');
    expect(sessions).toHaveLength(count);
  });

  test('speech that fails after a pause does not replace the message', async () => {
    const late = defer<'ok'>();
    jest.mocked(speech.speak).mockReturnValueOnce(late.promise as never);
    await mount(); await expense();
    const message = speaker.message;
    await act(async () => { speaker.pause(); });
    await act(async () => { late.reject(new Error('tts crashed')); });
    expect(speaker.message).toBe(message);
    expect(speaker.message).not.toContain(i18n.t('evesense.speaker.speechUnavailable'));
  });

  test('“send” with nothing pending says there is no draft and returns to waiting', async () => {
    await mount(); await wake(); await say('gửi');
    expect(spoken()).toEqual([i18n.t('evesense.speaker.noDraft')]);
    expect(review).not.toHaveBeenCalled();
    await readBack();
    expect(speaker.phase).toBe('waiting');
  });

  test('Activity without an opener is unsupported instead of pending', async () => {
    await mount({ withActivity: false }); await wake(); await say('xem hoạt động hôm nay');
    expect(spoken()).toEqual([i18n.t('evesense.speaker.unsupported')]);
    expect(speaker.pending).toBeUndefined();
  });

  test('a confirmed Activity whose opener went away is reported unsupported', async () => {
    await mount(); await wake(); await say('xem hoạt động hôm nay'); await readBack();
    expect(speaker.pending?.kind).toBe('activity');
    await act(async () => { view!.update(<Probe withActivity={false} />); });
    await say('đồng ý');
    expect(activity).not.toHaveBeenCalled();
    expect(spoken().at(-1)).toBe(i18n.t('evesense.speaker.unsupported'));
  });

  test('a refused reminder is read back as failed', async () => {
    jest.setSystemTime(new Date(2026, 11, 12, 21));
    jest.spyOn(scheduler, 'scheduleReminder').mockResolvedValue('denied');
    await mount(); await wake(); await say('nhắc tôi 8 giờ tối chia tiền'); await readBack(); await say('gửi');
    expect(spoken().at(-1)).toBe(i18n.t('evesense.speaker.reminderFailed'));
  });

  test('a reminder that throws reports a storage error', async () => {
    jest.setSystemTime(new Date(2026, 11, 12, 21));
    jest.spyOn(scheduler, 'scheduleReminder').mockRejectedValue(new Error('disk'));
    await mount(); await wake(); await say('nhắc tôi 8 giờ tối chia tiền'); await readBack(); await say('gửi');
    expect(spoken().at(-1)).toBe(i18n.t('evesense.storageError'));
  });

  test('a draft deletion that finishes after a pause is not announced', async () => {
    const removal = defer<void>();
    jest.spyOn(captureDrafts, 'list').mockResolvedValue([draft('d-1', 'Nháp')]);
    const remove = jest.spyOn(captureDrafts, 'remove').mockReturnValue(removal.promise);
    await mount(); await wake(); await say('hủy bản nháp'); await readBack(); await say('đồng ý');
    expect(remove).toHaveBeenCalledWith('d-1');
    expect(speaker.phase).toBe('understanding');
    await act(async () => { speaker.pause(); });
    await act(async () => { removal.resolve(); });
    expect(spoken()).not.toContain(i18n.t('evesense.speaker.discarded'));
  });

  test('wake word alone while waiting starts command listening without speaking', async () => {
    useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, wakeWordEnabled: true, continuousConversation: false } });
    await mount();
    await say('Hey Eve');
    expect(speaker.phase).toBe('listening');
    expect(speech.speak).not.toHaveBeenCalled();
  });

  test('with the wake word on, returning to waiting keeps the recognizer listening for it', async () => {
    useAppStore.setState({ voiceSettings: { ...DEFAULT_VOICE_SETTINGS, wakeWordEnabled: true, continuousConversation: false } });
    await mount(); await wake(); await say('bật đèn phòng khách'); await readBack();
    expect(speaker.phase).toBe('waiting');
    await advance(1000);
    expect(speaker.listening).toBe(true);
  });

  test('without the wake word, waiting turns the recognizer off', async () => {
    await mount(); await wake(); await say('bật đèn phòng khách'); await readBack();
    expect(speaker.phase).toBe('waiting');
    await advance(1000);
    expect(speaker.listening).toBe(false);
  });

  test('“read the draft” during a pending review repeats the summary', async () => {
    await mount(); await expense(); await readBack();
    const summary = spoken().at(-1);
    await say('đọc lại bản nháp');
    expect(spoken().at(-1)).toBe(summary);
    expect(speaker.pending?.kind).toBe('review');
  });

  test('“discard the draft” during a pending review cancels it', async () => {
    await mount(); await expense(); await readBack();
    await say('hủy bản nháp');
    expect(speaker.pending).toBeUndefined();
    expect(speaker.message).toBe(i18n.t('evesense.speaker.cancelled'));
    expect(review).not.toHaveBeenCalled();
  });

  test('after unanswered confirmations the spoken draft is still readable and discardable without storage', async () => {
    const list = jest.spyOn(captureDrafts, 'list').mockResolvedValue([]);
    const remove = jest.spyOn(captureDrafts, 'remove').mockResolvedValue(undefined);
    await mount(); await expense(); await readBack();
    for (let i = 0; i < 2; i += 1) { await say('không rõ'); await readBack(); }
    await say('vẫn không rõ');
    expect(speaker.message).toBe(i18n.t('evesense.speaker.noConfirmation'));
    await wake(); await say('đọc lại bản nháp');
    expect(spoken().at(-1)).toBe('ghi chi tiêu 45k ăn trưa');
    expect(speaker.text).toBe('ghi chi tiêu 45k ăn trưa');
    await readBack(); await wake(); await say('hủy bản nháp');
    expect(spoken().at(-1)).toBe(i18n.t('evesense.speaker.confirmDiscard'));
    await readBack(); await say('đồng ý');
    expect(list).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect(spoken().at(-1)).toBe(i18n.t('evesense.speaker.discarded'));
    expect(speaker.text).toBe('');
  });

  test('reading a draft when none is saved says so', async () => {
    jest.spyOn(captureDrafts, 'list').mockResolvedValue([{ ...draft('sent', 'Đã gửi'), status: 'sent' } as never]);
    await mount(); await wake(); await say('đọc lại bản nháp');
    expect(spoken()).toEqual([i18n.t('evesense.speaker.noDraft')]);
  });

  test('a storage failure while parsing is spoken as a storage error', async () => {
    jest.spyOn(captureDrafts, 'list').mockRejectedValue(new Error('disk'));
    await mount(); await wake(); await say('đọc lại bản nháp');
    expect(spoken()).toEqual([i18n.t('evesense.storageError')]);
  });

  test('a missing amount is asked for and the answer is combined with the first request', async () => {
    await mount(); await wake(); await say('ghi chi tiêu');
    expect(spoken()).toEqual([i18n.t('evesense.speaker.needAmount')]);
    await readBack();
    expect(speaker.phase).toBe('listening');
    await say('45 nghìn ăn trưa');
    expect(spoken().at(-1)).toContain('45.000');
    expect(speaker.pending).toMatchObject({ kind: 'review', review: { amount: 45000 } });
  });

  test('clarification gives up after two retries', async () => {
    await mount(); await wake();
    for (let i = 0; i < 2; i += 1) { await say('ghi chi tiêu'); await readBack(); }
    await say('ghi chi tiêu');
    expect(speaker.phase).toBe('waiting');
    expect(speaker.message).toBe(i18n.t('evesense.speaker.noConfirmation'));
    expect(spoken().filter(value => value === i18n.t('evesense.speaker.needAmount'))).toHaveLength(2);
  });

  test('tapping while a confirmation is pending reads the summary again', async () => {
    await mount(); await expense(); await readBack();
    const summary = spoken().at(-1);
    jest.mocked(speech.speak).mockClear();
    await wake();
    expect(spoken()).toEqual([summary]);
  });

  test('review() hands over the pending draft with its review hints', async () => {
    await mount(); await expense();
    await act(async () => { speaker.review(); });
    expect(review).toHaveBeenCalledWith('ghi chi tiêu 45k ăn trưa', { templateId: 'expense', intent: 'expense', amount: 45000 });
    expect(microphoneOwner()).toBeUndefined();
  });

  test('review() hands over plain heard text when nothing is pending, and ignores an empty sheet', async () => {
    await mount();
    await act(async () => { speaker.review(); });
    expect(review).not.toHaveBeenCalled();
    await wake(); await say('bật đèn phòng khách');
    expect(speaker.pending).toBeUndefined();
    await act(async () => { speaker.review(); });
    expect(review).toHaveBeenCalledWith('bật đèn phòng khách');
  });
});

describe('useHandsFree branches', () => {
  let voice: ReturnType<typeof useHandsFree>;
  const onCommand = jest.fn();
  function Probe({ ownership }: { ownership?: Parameters<typeof useHandsFree>[0]['ownership'] }) {
    voice = useHandsFree({ active: true, offline: false, locale: 'vi-VN', onCommand, ownership });
    return null;
  }
  const mount = async (element: React.ReactElement = <Probe />) => { await act(async () => { view = TestRenderer.create(element); }); };

  beforeEach(() => onCommand.mockClear());

  test('a busy microphone pauses with captureBusy and opens no recognizer', async () => {
    const recording = acquireMicrophone('recording')!;
    try {
      await mount();
      expect(voice).toMatchObject({ paused: true, error: 'captureBusy', listening: false });
      expect(sessions).toHaveLength(0);
    } finally { recording.release(); }
  });

  test('a lease that is no longer current is treated as busy', async () => {
    await mount(<Probe ownership={{ owner: 'speaker', current: () => false, release: jest.fn() }} />);
    expect(voice.error).toBe('captureBusy');
  });

  test('isCurrent follows both the session and the lease', async () => {
    await mount();
    const { isCurrent } = sessions[0].options;
    expect(isCurrent?.()).toBe(true);
    await act(async () => { voice.pause(); });
    expect(isCurrent?.()).toBe(false);
  });

  test('an empty stop restarts listening without committing anything', async () => {
    await mount();
    await act(async () => { sessions[0].options.onStop(); });
    await advance(1000);
    expect(sessions).toHaveLength(2);
    expect(sessions[0].dispose).toHaveBeenCalled();
    expect(voice.transcript).toBe('');
  });

  test('noSpeechDetected keeps listening instead of failing', async () => {
    await mount();
    await act(async () => { sessions[0].options.onError(new Error('noSpeechDetected')); });
    await advance(1000);
    expect(voice).toMatchObject({ paused: false, error: '' });
    expect(sessions).toHaveLength(2);
  });

  test('callbacks of a closed session are ignored', async () => {
    await mount();
    const { options } = sessions[0];
    await act(async () => { voice.pause(); });
    await act(async () => {
      options.onReady();
      options.onText('muộn');
      options.onError(new Error('microphoneDenied'));
    });
    expect(voice).toMatchObject({ listening: false, error: '', transcript: '' });
  });

  test('a recognizer created after close is disposed at once', async () => {
    const created = defer<Dictation>();
    jest.mocked(native.createNativeDictation).mockReturnValueOnce(created.promise);
    await mount();
    await act(async () => { voice.pause(); });
    const dispose = jest.fn();
    const start = jest.fn();
    await act(async () => { created.resolve({ start, stop: jest.fn(), dispose } as never); });
    expect(dispose).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  test.each([
    [new Error('microphoneDenied'), 'microphoneDenied'],
    ['plain string', 'captureFailed'],
  ])('a failing recognizer factory (%p) reports %s', async (reason, key) => {
    jest.mocked(native.createNativeDictation).mockRejectedValueOnce(reason);
    await mount();
    expect(voice).toMatchObject({ paused: true, error: key, listening: false });
  });

  test('a factory failure after close is ignored', async () => {
    const created = defer<Dictation>();
    jest.mocked(native.createNativeDictation).mockReturnValueOnce(created.promise);
    await mount();
    await act(async () => { voice.pause(); });
    await act(async () => { created.reject(new Error('late')); });
    expect(voice.error).toBe('');
  });

  test('pausing keeps words already heard but drops a lone command word', async () => {
    await mount();
    await act(async () => { sessions[0].options.onText('cà phê sữa'); });
    await act(async () => { voice.pause(); });
    expect(voice.transcript).toBe('cà phê sữa');
    await act(async () => { voice.resume(); });
    await act(async () => { sessions.at(-1)!.options.onText('gửi'); });
    await act(async () => { voice.pause(); });
    await act(async () => { voice.resume(); });
    await act(async () => { sessions.at(-1)!.options.onText('đá'); });
    await act(async () => { voice.pause(); });
    expect(voice.transcript).toBe('cà phê sữa đá');
    expect(onCommand).not.toHaveBeenCalled();
  });
});

describe('CaptureHero branches', () => {
  const profile = { id: 'expense', label: 'Chi tiêu', icon: Camera, color: '#2563EB', prompt: 'Chụp hoá đơn', subPrompt: 'sub' } as const;
  let config: PanResponderCallbacks;
  const base = (): CaptureHeroProps => ({
    profile: { ...profile }, automatic: true, subPrompt: 'Gợi ý', destinationLabel: 'Make', disabled: false,
    recordDisabled: false, isRecording: false, onViewfinderPress: jest.fn(), onCapture: jest.fn(), onRecordPressIn: jest.fn(),
    onRecordPressOut: jest.fn(), onRecord: jest.fn(), onLockVoice: jest.fn(), onWrite: jest.fn(),
  });
  const mount = async (props: Partial<CaptureHeroProps> = {}) => {
    const all = { ...base(), ...props };
    await act(async () => { view = TestRenderer.create(<CaptureHero {...all} />); });
    return all;
  };
  const byTestId = (id: string) => view!.root.findAll(node => node.props.testID === id)[0];
  const texts = () => view!.root.findAllByType(Text).map(node => node.props.children).flat().filter(item => typeof item === 'string');
  const gesture = (dy: number) => ({ dy }) as never;

  beforeAll(async () => { await i18n.changeLanguage('en'); });
  afterAll(async () => { await i18n.changeLanguage('vi'); });
  beforeEach(() => {
    mockFocused = true;
    useAppStore.setState({
      reduceMotion: false, themeMode: 'dark', themeStyle: 'liquid', globalContrast: 'normal',
      homeAppearance: { ...useAppStore.getState().homeAppearance, mascot: false },
    });
    const create = PanResponder.create.bind(PanResponder);
    jest.spyOn(PanResponder, 'create').mockImplementation(value => { config = value; return create(value); });
  });

  test('without the mascot the halo breathes while focused, behind the profile icon', async () => {
    const start = jest.fn();
    const stop = jest.fn();
    const loop = jest.spyOn(Animated, 'loop').mockReturnValue({ start, stop, reset: jest.fn() });
    await mount();
    expect(loop).toHaveBeenCalledTimes(1);
    expect(start).toHaveBeenCalledTimes(1);
    expect(view!.root.findAllByType(Camera).some(node => node.props.size === 26)).toBe(true);
    expect(byTestId('capture-mascot')).toBeUndefined();
    await act(async () => { view!.unmount(); });
    view = undefined;
    expect(stop).toHaveBeenCalledTimes(1);
  });

  test('an unfocused tab keeps the halo still', async () => {
    mockFocused = false;
    const loop = jest.spyOn(Animated, 'loop');
    await mount();
    expect(loop).not.toHaveBeenCalled();
  });

  test('a fixed profile shows the automatic mode label with its name', async () => {
    await mount();
    expect(texts()).toContain(`${i18n.t('evesense.home.modeAuto')} · Chi tiêu`);
    await act(async () => { view!.update(<CaptureHero {...base()} automatic={false} />); });
    expect(texts()).toContain(`${i18n.t('evesense.home.modeManual')} · Chi tiêu`);
  });

  test('the destination becomes a link only with a handler, and a status line is announced', async () => {
    const onDestinationPress = jest.fn();
    await mount({ onDestinationPress, statusText: 'Phát hiện: hoá đơn', destinationAccessibilityLabel: 'Đổi đích' });
    const link = view!.root.findAll(node => node.props.accessibilityLabel === 'Đổi đích' && node.props.hitSlop)[0];
    expect(link.props.accessibilityRole).toBe('link');
    expect(link.props.disabled).toBe(false);
    link.props.onPress();
    expect(onDestinationPress).toHaveBeenCalledTimes(1);
    const status = view!.root.findAll(node => node.props.accessibilityLiveRegion === 'polite')[0];
    expect(status.props.children).toBe('Phát hiện: hoá đơn');
  });

  test('recording highlights the mic, shows the lock hint and disabled buttons dim', async () => {
    await mount();
    const idle = StyleSheet.flatten(byTestId('record-task').props.style);
    expect(texts()).not.toContain(i18n.t('evesense.handsFree.swipeUp'));
    expect(StyleSheet.flatten(byTestId('capture-task').props.style).opacity).toBeUndefined();
    await act(async () => { view!.update(<CaptureHero {...base()} isRecording disabled recordDisabled />); });
    const busy = StyleSheet.flatten(byTestId('record-task').props.style);
    expect(busy.backgroundColor).not.toBe(idle.backgroundColor);
    expect(busy.opacity).toBeLessThan(1);
    expect(texts()).toContain(i18n.t('evesense.handsFree.swipeUp'));
    expect(StyleSheet.flatten(byTestId('capture-task').props.style).opacity).toBe(busy.opacity);
    expect(StyleSheet.flatten(byTestId('write-task').props.style).opacity).toBe(busy.opacity);
  });

  test('a disabled mic does not take the swipe gesture', async () => {
    await mount({ recordDisabled: true });
    const slot = byTestId('record-task').parent!;
    expect(slot.props.onResponderRelease).toBeUndefined();
    await act(async () => { view!.update(<CaptureHero {...base()} />); });
    expect(byTestId('record-task').parent!.props.onResponderRelease).toEqual(expect.any(Function));
  });

  test('dragging shows the lock hint and only a long upward swipe locks hands-free', async () => {
    const props = await mount();
    expect(config.onMoveShouldSetPanResponderCapture!({} as never, gesture(-20))).toBe(true);
    expect(config.onMoveShouldSetPanResponderCapture!({} as never, gesture(-5))).toBe(false);
    expect(config.onPanResponderTerminationRequest!({} as never, gesture(0))).toBe(false);
    await act(async () => { config.onPanResponderGrant!({} as never, gesture(0)); });
    expect(texts()).toContain(i18n.t('evesense.handsFree.swipeUp'));
    await act(async () => { config.onPanResponderRelease!({} as never, gesture(-30)); });
    expect(props.onLockVoice).not.toHaveBeenCalled();
    expect(texts()).not.toContain(i18n.t('evesense.handsFree.swipeUp'));
    await act(async () => { config.onPanResponderGrant!({} as never, gesture(0)); });
    await act(async () => { config.onPanResponderRelease!({} as never, gesture(-80)); });
    expect(props.onLockVoice).toHaveBeenCalledTimes(1);
    await act(async () => { config.onPanResponderGrant!({} as never, gesture(0)); });
    await act(async () => { config.onPanResponderTerminate!({} as never, gesture(0)); });
    expect(texts()).not.toContain(i18n.t('evesense.handsFree.swipeUp'));
  });
});
