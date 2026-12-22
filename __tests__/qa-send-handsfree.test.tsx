/**
 * QA round on the Home screen: a capture is sent at most once however fast
 * Send is tapped, a failed or timed-out send can be retried as the same
 * capture, and hands-free never takes the microphone from chat dictation.
 */
import React from 'react';
import { AppState } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppNavigator } from '@/navigation/AppNavigator';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/hooks/useAppStore';
import { DEFAULT_GESTURE_SETTINGS, DEFAULT_VOICE_SETTINGS } from '@/types/evesense';
import type { AutomationConnection, QuickTask } from '@/types/evesense';
import { HandsFreeSheet } from '@/screens/EveSenseHome/components/HandsFree/HandsFreeSheet';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { estimateSpeechMs } from '@/screens/EveSenseHome/components/HandsFree/useFollowUpListening';
import { microphoneOwner } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import * as native from '@/services/evesense/nativeMedia';
import * as device from '@/services/device/eveSenseDevice';
import * as history from '@/services/evesense/dispatchHistory';
import * as drafts from '@/services/evesense/captureDrafts';
import type { DispatchResult } from '@/services/evesense/dispatcher';
import { haptics } from '@/utils/haptics';
import i18n from '@/i18n';

jest.mock('@/screens/EveSenseHome/useWidgetActions', () => ({ useWidgetActions: () => undefined }));

const navigation = createNavigationContainerRef<RootStackParamList>();
const connection: AutomationConnection = {
  id: 'qa-n8n', name: 'Máy chủ QA', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/qa', createdAt: '', updatedAt: '',
};
const task: QuickTask = {
  id: 'qa-expense', templateId: 'expense', templateVersion: 1, name: 'Chi tiêu QA', connectionId: connection.id,
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false, createdAt: '', updatedAt: '',
};
const delivered: DispatchResult = { success: true, delivery: 'remote', processingState: 'accepted', message: 'Đã gửi' };

let view: TestRenderer.ReactTestRenderer;
let sessions: Array<Parameters<typeof native.createNativeDictation>[0]>;
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const button = (id: string) => nodes(id).find(node => typeof node.props.onPress === 'function');
const press = async (id: string) => {
  const target = button(id);
  expect(target).toBeDefined();
  await act(async () => { await target!.props.onPress(); });
};
const chat = () => view.root.findByType(MultimodalDialogueSheet);
const handsFree = () => view.root.findByType(HandsFreeSheet);
const composer = () => nodes('capture-note').find(node => typeof node.props.onChangeText === 'function')!;
const type = async (value: string) => { await act(async () => { composer().props.onChangeText(value); }); };
const text = () => JSON.stringify(view.toJSON());
const settle = async () => { await act(async () => { await Promise.resolve(); await Promise.resolve(); }); };

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-22T09:00:00Z'));
  AppState.currentState = 'active';
  sessions = [];
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  await i18n.changeLanguage('vi');
  useAppStore.setState({
    introSeen: true, storeHydrationStatus: 'ready', themeMode: 'light', themeStyle: 'default', reduceMotion: true,
    quickTasks: [task], connections: [connection], evidenceArchiveEntries: [], routingMode: 'hybrid_auto', hapticsEnabled: false,
    voiceSettings: { ...DEFAULT_VOICE_SETTINGS, continuousConversation: false, autoReadResponses: false },
    gestureSettings: { ...DEFAULT_GESTURE_SETTINGS },
    homeAppearance: { ...useAppStore.getState().homeAppearance, edgeHandle: true },
  });
  jest.spyOn(native, 'createNativeDictation').mockImplementation(async options => {
    sessions.push(options);
    return { start: jest.fn(async () => options.onReady()), stop: jest.fn(() => options.onStop()), dispose: jest.fn() };
  });
  jest.spyOn(native, 'requestCapturePermission').mockResolvedValue(undefined);
  jest.spyOn(device, 'speak').mockResolvedValue('ok');
  jest.spyOn(device, 'stopSpeaking').mockImplementation(() => undefined);
  jest.spyOn(device, 'subscribeShake').mockImplementation(() => jest.fn());
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No external network in QA tests'));
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
        <NavigationContainer ref={navigation}><AppNavigator /></NavigationContainer>
      </SafeAreaProvider>,
    );
  });
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
  expect(microphoneOwner()).toBeUndefined();
});

describe('sending', () => {
  test('rapid taps on Send while the first send is in flight send the capture once', async () => {
    let finish!: (result: DispatchResult) => void;
    const dispatch = jest.spyOn(history, 'dispatchTrackedTask').mockImplementation(
      () => new Promise(resolve => { finish = resolve; }),
    );
    await press(`run-task-${task.id}`);
    await type('Cà phê 45000 đồng');
    const send = button('confirm-capture')!.props.onPress;
    await act(async () => { send(); send(); send(); });
    await settle();
    await act(async () => { button('confirm-capture')!.props.onPress(); });
    await settle();
    expect(dispatch).toHaveBeenCalledTimes(1);
    await act(async () => { finish(delivered); });
    await settle();
    // After it went through, the same button only closes the receipt.
    await press('confirm-capture');
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(chat().props.visible).toBe(false);
  });

  test('Send now and Save on the phone tapped together still make one send', async () => {
    const dispatch = jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(delivered);
    await press(`run-task-${task.id}`);
    await type('Taxi 120000 đồng');
    const props = chat().props;
    await act(async () => {
      props.onConfirmDispatch({ note: 'Taxi 120000 đồng' });
      props.onSaveLocal?.({ note: 'Taxi 120000 đồng' });
    });
    await settle();
    expect(dispatch).toHaveBeenCalledTimes(1);
  });

  test('a failed send keeps the text and the retry goes out as the same capture (same event id)', async () => {
    const dispatch = jest.spyOn(history, 'dispatchTrackedTask')
      .mockResolvedValueOnce({ success: false, delivery: 'queued', processingState: 'remote_error', message: 'Không gửi được, đã giữ lại' })
      .mockResolvedValueOnce(delivered);
    await press(`run-task-${task.id}`);
    await type('Ăn trưa 65000 đồng');
    await press('confirm-capture');
    expect(text()).toContain('Không gửi được, đã giữ lại');
    expect(composer().props.value).toBe('Ăn trưa 65000 đồng');
    await press('confirm-capture');
    expect(dispatch).toHaveBeenCalledTimes(2);
    const [first, second] = dispatch.mock.calls.map(call => call[2]);
    expect(second.eventId).toBe(first.eventId);
  });

  test('a send that throws (timeout, storage) unlocks Send and shows an error instead of hanging', async () => {
    const dispatch = jest.spyOn(history, 'dispatchTrackedTask')
      .mockRejectedValueOnce(new Error('timeout'))
      .mockResolvedValueOnce(delivered);
    await press(`run-task-${task.id}`);
    await type('Gửi xe 5000 đồng');
    await press('confirm-capture');
    expect(text()).toContain(i18n.t('evesense.storageError'));
    expect(chat().props.isTransmitting).toBe(false);
    expect(button('confirm-capture')!.props.disabled).toBe(false);
    await press('confirm-capture');
    expect(dispatch).toHaveBeenCalledTimes(2);
  });

  test('closing is refused while a send is in flight, so the result cannot land in a closed sheet', async () => {
    let finish!: (result: DispatchResult) => void;
    jest.spyOn(history, 'dispatchTrackedTask').mockImplementation(() => new Promise(resolve => { finish = resolve; }));
    await press(`run-task-${task.id}`);
    await type('Đang gửi thì đóng');
    await act(async () => { button('confirm-capture')!.props.onPress(); });
    await settle();
    await act(async () => { chat().props.onClose(); });
    expect(chat().props.visible).toBe(true);
    await act(async () => { finish(delivered); });
    await settle();
    expect(chat().props.transmissionFeedback.type).toBe('success');
  });
});

describe('hands-free and the chat microphone', () => {
  test('while the chat is dictating, no hands-free entry can open or take the microphone', async () => {
    await press(`run-task-${task.id}`);
    await type('Nội dung đang đọc');
    await press('attach-image');
    await press('attach-voice');
    await press('dictate-speech');
    await settle();
    expect(microphoneOwner()).toBe('dictation');
    await act(async () => { chat().props.onHandsFree?.(); });
    await press('edge-handle');
    await press('edge-voice');
    expect(handsFree().props.visible).toBe(false);
    expect(chat().props.visible).toBe(true);
    expect(microphoneOwner()).toBe('dictation');
    expect(composer().props.value).toBe('Nội dung đang đọc');
    // Words that arrive keep joining the same draft.
    await act(async () => { sessions.at(-1)!.onText('thêm chữ'); });
    expect(composer().props.value).toBe('Nội dung đang đọc thêm chữ');
    await act(async () => { sessions.at(-1)!.onStop(); });
    await act(async () => { jest.advanceTimersByTime(1300); });
    expect(microphoneOwner()).toBeUndefined();
  });

  test('while the chat is dictating, the title and the hands-free action are off and no draft is saved', async () => {
    const save = jest.spyOn(drafts.captureDrafts, 'save');
    await press(`run-task-${task.id}`);
    await type('Nội dung đang đọc');
    await press('attach-image');
    await press('attach-voice');
    await press('dictate-speech');
    await settle();
    expect(microphoneOwner()).toBe('dictation');
    expect(button('chat-title')!.props.disabled).toBe(true);
    await press('attach-image');
    await press('attach-voice');
    const handsFreeAction = button('attach-hands-free')!;
    expect(handsFreeAction.props.disabled).toBe(true);
    expect(save).not.toHaveBeenCalled();
    await act(async () => { sessions.at(-1)!.onStop(); });
    await act(async () => { jest.advanceTimersByTime(1300); });
    expect(microphoneOwner()).toBeUndefined();
    expect(button('chat-title')!.props.disabled).toBe(false);
  });

  test('a hands-free review hands the microphone back so chat dictation starts at once', async () => {
    await press('edge-handle');
    await press('edge-voice');
    expect(handsFree().props.visible).toBe(true);
    await press('hands-free-wake');
    expect(microphoneOwner()).toBe('speaker');
    const speaker = sessions.at(-1)!;
    await act(async () => { speaker.onText('ghi chi tiêu 45 nghìn ăn trưa'); speaker.onStop(); });
    await act(async () => { jest.advanceTimersByTime(1000); });
    const call = jest.mocked(device.speak).mock.calls.at(-1)!;
    await act(async () => { jest.advanceTimersByTime(estimateSpeechMs(call[0], device.VOICE_TUNING[call[1]].rate * (call[2] ?? 1))); });
    const confirm = sessions.at(-1)!;
    await act(async () => { confirm.onText('gửi'); confirm.onStop(); });
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(handsFree().props.visible).toBe(false);
    expect(chat().props.visible).toBe(true);
    expect(microphoneOwner()).toBeUndefined();
    expect(composer().props.value).toContain('45');
    // A late callback from the closed speaker session must not write into the chat.
    await act(async () => { confirm.onText('không được vào bản nháp'); });
    expect(composer().props.value).not.toContain('không được vào bản nháp');
    await press('attach-image');
    await press('attach-voice');
    await press('dictate-speech');
    await settle();
    expect(microphoneOwner()).toBe('dictation');
    await act(async () => { sessions.at(-1)!.onError(new Error('noSpeechDetected')); });
    expect(microphoneOwner()).toBeUndefined();
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  test('pausing hands-free while it reads back stops the voice and does not reopen the microphone later', async () => {
    await press('edge-handle');
    await press('edge-voice');
    await press('hands-free-wake');
    const speaker = sessions.at(-1)!;
    await act(async () => { speaker.onText('ghi chi tiêu 30 nghìn gửi xe'); speaker.onStop(); });
    await act(async () => { jest.advanceTimersByTime(1000); });
    expect(nodes('hands-free-phase')[0].props.children).toBe(i18n.t('evesense.speaker.states.speaking'));
    const opened = sessions.length;
    jest.mocked(device.stopSpeaking).mockClear();
    await press('hands-free-stop');
    expect(device.stopSpeaking).toHaveBeenCalled();
    await act(async () => { jest.advanceTimersByTime(60000); });
    expect(sessions.length).toBe(opened);
    expect(nodes('hands-free-listening')).toHaveLength(0);
    await press('hands-free-close');
    expect(handsFree().props.visible).toBe(false);
    expect(chat().props.visible).toBe(false);
  });
});
