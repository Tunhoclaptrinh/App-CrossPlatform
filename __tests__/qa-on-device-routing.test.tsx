/**
 * "On device" means nothing leaves the phone: a task switch during a capture
 * (the receipt scan does one by itself) must not route it to that task's webhook.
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
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { microphoneOwner } from '@/screens/EveSenseHome/components/HandsFree/microphoneLease';
import * as native from '@/services/evesense/nativeMedia';
import * as device from '@/services/device/eveSenseDevice';
import * as history from '@/services/evesense/dispatchHistory';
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
const other: QuickTask = { ...task, id: 'qa-receipt', name: 'Hóa đơn Make', connectionId: connection.id };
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
const composer = () => nodes('capture-note').find(node => typeof node.props.onChangeText === 'function')!;
const type = async (value: string) => { await act(async () => { composer().props.onChangeText(value); }); };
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
    quickTasks: [task, other], connections: [connection], evidenceArchiveEntries: [], routingMode: 'edge_local', hapticsEnabled: false,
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


describe('On device mode', () => {
  test('switching task (as the receipt scan does) keeps the capture on the phone', async () => {
    const dispatch = jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(delivered);
    await press(`run-task-${task.id}`);
    await type('Hóa đơn 120000 đồng');
    await act(async () => { chat().props.onPickTask(other); });
    await press('confirm-capture');
    await settle();
    expect(dispatch).toHaveBeenCalledTimes(1);
    const [sentTo, , payload] = dispatch.mock.calls[0];
    expect(sentTo).toBeUndefined();
    expect(payload.routingMode).toBe('edge_local');
  });

  test('in Hybrid the same task switch still uses that task\'s connection', async () => {
    await act(async () => { useAppStore.setState({ routingMode: 'hybrid_auto' }); });
    const dispatch = jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(delivered);
    await press(`run-task-${task.id}`);
    await type('Hóa đơn 120000 đồng');
    await act(async () => { chat().props.onPickTask(other); });
    await press('confirm-capture');
    await settle();
    expect(dispatch).toHaveBeenCalledTimes(1);
    expect(dispatch.mock.calls[0][0]?.id).toBe(connection.id);
  });
});
