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
import { CaptureHero } from '@/screens/EveSenseHome/components/CaptureHero';
import { HandsFreeSheet } from '@/screens/EveSenseHome/components/HandsFree/HandsFreeSheet';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { estimateSpeechMs } from '@/screens/EveSenseHome/components/HandsFree/useFollowUpListening';
import { microphoneOwner } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import * as native from '@/services/evesense/nativeMedia';
import * as device from '@/services/device/eveSenseDevice';
import { haptics } from '@/utils/haptics';
import i18n from '@/i18n';
import type { RecordingPort } from '@/services/evesense/recordingSession';

let mockWidget: (action: 'voice' | 'camera' | 'write') => void;
jest.mock('@/screens/EveSenseHome/useWidgetActions', () => ({
  useWidgetActions: (_ready: boolean, run: typeof mockWidget) => { mockWidget = run; },
}));
const navigation = createNavigationContainerRef<RootStackParamList>();
const connection: AutomationConnection = { id: 'voice-n8n', name: 'Nơi gửi của tôi', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/test', createdAt: '', updatedAt: '' };
const task: QuickTask = { id: 'voice-expense', templateId: 'expense', templateVersion: 1, name: 'Chi tiêu riêng',
  connectionId: connection.id, pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false, createdAt: '', updatedAt: '' };
const debt: QuickTask = { ...task, id: 'voice-debt', templateId: 'debt_note', name: 'Ghi nợ riêng' };
const journal: QuickTask = { ...task, id: 'voice-journal', templateId: 'conversation_journal', name: 'Nhật ký riêng' };
let view: TestRenderer.ReactTestRenderer;
let sessions: Array<Parameters<typeof native.createNativeDictation>[0]>;
let shake: (() => void) | undefined;
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const button = (id: string) => nodes(id).find(node => typeof node.props.onPress === 'function')!;
const press = async (id: string) => { await act(async () => button(id).props.onPress()); };
const openSpeaker = async () => { await press('edge-handle'); await press('edge-voice'); };
const chat = () => view.root.findByType(MultimodalDialogueSheet);
const handsFree = () => view.root.findByType(HandsFreeSheet);
async function say(value: string) {
  const options = sessions.at(-1)!;
  await act(async () => { options.onText(value); options.onStop(); });
  await act(async () => { jest.advanceTimersByTime(1000); });
}
async function readBack() {
  const call = jest.mocked(device.speak).mock.calls.at(-1)!;
  await act(async () => { jest.advanceTimersByTime(estimateSpeechMs(call[0], device.VOICE_TUNING[call[1]].rate * (call[2] ?? 1))); });
}
beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-12T10:00:00Z'));
  AppState.currentState = 'active';
  sessions = []; shake = undefined;
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  await i18n.changeLanguage('vi');
  useAppStore.setState({ introSeen: true, storeHydrationStatus: 'ready', themeMode: 'light', themeStyle: 'default', reduceMotion: true,
    quickTasks: [task, debt, journal], connections: [connection], evidenceArchiveEntries: [], routingMode: 'hybrid_auto', hapticsEnabled: true,
    voiceSettings: { ...DEFAULT_VOICE_SETTINGS, continuousConversation: false }, gestureSettings: { ...DEFAULT_GESTURE_SETTINGS },
    homeAppearance: { ...useAppStore.getState().homeAppearance, edgeHandle: true },
  });
  jest.spyOn(native, 'createNativeDictation').mockImplementation(async options => {
    sessions.push(options);
    return { start: jest.fn(async () => options.onReady()), stop: jest.fn(), dispose: jest.fn() };
  });
  jest.spyOn(native, 'requestCapturePermission').mockResolvedValue(undefined);
  jest.spyOn(device, 'speak').mockResolvedValue('ok');
  jest.spyOn(device, 'stopSpeaking').mockImplementation(() => undefined);
  jest.spyOn(device, 'subscribeShake').mockImplementation((_sensitivity, callback) => { shake = () => callback(3); return jest.fn(); });
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  jest.spyOn(haptics, 'heavy').mockImplementation(() => undefined);
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No external network in voice integration tests'));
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

test('edge/widget open one speaker, and shake/double tap/mic cannot replace it; reopening respects two seconds', async () => {
  await press('edge-handle');
  const edge = button('edge-voice').props.onPress;
  const staleShake = shake!;
  const hero = view.root.findByType(CaptureHero).props;
  await act(async () => { edge(); mockWidget('voice'); });
  expect(handsFree().props.visible).toBe(true);
  expect(chat().props.visible).toBe(false);
  expect(haptics.light).toHaveBeenCalledTimes(1);
  await act(async () => { staleShake(); hero.onViewfinderPress(); hero.onViewfinderPress(); hero.onRecord(); hero.onLockVoice(); mockWidget('voice'); });
  expect(handsFree().props.visible).toBe(true);
  expect(chat().props.visible).toBe(false);
  expect(haptics.light).toHaveBeenCalledTimes(1);
  expect(haptics.heavy).not.toHaveBeenCalled();
  await press('hands-free-close');
  await act(async () => mockWidget('voice'));
  expect(handsFree().props.visible).toBe(false);
  await act(async () => { jest.advanceTimersByTime(2100); });
  await act(async () => mockWidget('voice'));
  expect(handsFree().props.visible).toBe(true);
  expect(haptics.light).toHaveBeenCalledTimes(2);
});

test.each<[string, QuickTask]>([
  ['ghi chi tiêu 45 nghìn ăn trưa', task],
  ['ghi nợ An 100 nghìn', debt],
  ['ghi nhanh hôm nay rất vui', journal],
])('confirmed %s opens the installed task and preserves its destination without sending', async (command, expected) => {
  await openSpeaker(); await press('hands-free-wake'); await say(command);
  expect(chat().props.visible).toBe(false);
  expect(handsFree().props.visible).toBe(true);
  await readBack(); await say('gửi');
  expect(handsFree().props.visible).toBe(false);
  expect(chat().props.visible).toBe(true);
  expect(chat().props.selectedTask).toMatchObject({ id: expected.id, templateId: expected.templateId, name: expected.name, connectionId: connection.id });
  expect(chat().props.boundConnection?.id).toBe(connection.id);
  expect(chat().props.initialNote).toBeTruthy();
  expect(chat().props.triggerSource).toBe('voice_wake');
  expect(microphoneOwner()).toBeUndefined();
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('a journal command without an installed task uses the existing template selection path', async () => {
  await act(async () => { useAppStore.setState({ quickTasks: [] }); });
  await openSpeaker(); await press('hands-free-wake'); await say('ghi nhanh hôm nay rất vui');
  await readBack(); await say('đồng ý');
  expect(chat().props.selectedTask.templateId).toBe('conversation_journal');
  expect(chat().props.selectedTask.archive.policyId).toBe('conversation-v1');
  expect(chat().props.initialNote).toBe('hôm nay rất vui');
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('Activity opens only after voice confirmation, with no capture submission', async () => {
  await openSpeaker(); await press('hands-free-wake'); await say('xem hoạt động hôm nay');
  expect(navigation.getCurrentRoute()?.name).toBe('EveSenseHome');
  await readBack(); await say('đồng ý');
  expect(navigation.getCurrentRoute()?.name).toBe('Activity');
  expect(handsFree().props.visible).toBe(false);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('opening from chat while a recording permission request is pending keeps that chat and its owner', async () => {
  await press(`run-task-${debt.id}`);
  const input = nodes('capture-note').find(node => typeof node.props.onChangeText === 'function')!;
  await act(async () => input.props.onChangeText('Nội dung cần giữ'));
  let grant!: () => void;
  jest.mocked(native.requestCapturePermission).mockReturnValueOnce(new Promise<void>(resolve => { grant = resolve; }));
  const port: RecordingPort = { requestPermission: jest.fn(async () => undefined), start: jest.fn(async () => '/cache/voice-test.m4a'),
    stop: jest.fn(async () => '/cache/voice-test.m4a'), read: jest.fn(), removeOwned: jest.fn(async () => undefined), release: jest.fn(async () => undefined) };
  jest.spyOn(native, 'createNativeRecordingPort').mockResolvedValue(port);
  // The existing attachment action starts the real recorder while text remains in the draft.
  await press('attach-image'); await press('attach-voice');
  const record = button('attach-record').props.onPress;
  await act(async () => { record(); await Promise.resolve(); });
  expect(microphoneOwner()).toBe('recording');
  await act(async () => chat().props.onHandsFree());
  expect(chat().props.visible).toBe(true);
  expect(handsFree().props.visible).toBe(false);
  expect(nodes('capture-note').find(node => typeof node.props.onChangeText === 'function')!.props.value).toBe('Nội dung cần giữ');
  await act(async () => grant());
  expect(port.start).toHaveBeenCalledTimes(1);
});
