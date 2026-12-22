/**
 * Replies after a send: the task's reply switch, the language they are read
 * in, and the on-device reply that arrives after Send is free again.
 */
import React from 'react';
import { AppState } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppNavigator } from '@/navigation/AppNavigator';
import { useAppStore } from '@/hooks/useAppStore';
import { DEFAULT_GESTURE_SETTINGS, DEFAULT_VOICE_SETTINGS } from '@/types/evesense';
import type { AutomationConnection, QuickTask } from '@/types/evesense';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import { HandsFreeSheet } from '@/screens/EveSenseHome/components/HandsFree/HandsFreeSheet';
import * as device from '@/services/device/eveSenseDevice';
import * as history from '@/services/evesense/dispatchHistory';
import type { DispatchResult } from '@/services/evesense/dispatcher';
import { haptics } from '@/utils/haptics';
import i18n from '@/i18n';

const mockLocalReply = jest.fn();
jest.mock('@/services/ai/onDevice/localModel', () => ({
  ...jest.requireActual('@/services/ai/onDevice/localModel'),
  generateLocalReply: (...args: unknown[]) => mockLocalReply(...args),
}));
jest.mock('@/screens/EveSenseHome/useWidgetActions', () => ({ useWidgetActions: () => undefined }));

const connection: AutomationConnection = {
  id: 'fb-n8n', name: 'Máy chủ', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/fb', createdAt: '', updatedAt: '',
};
const task: QuickTask = {
  id: 'fb-expense', templateId: 'expense', templateVersion: 1, name: 'Chi tiêu', connectionId: connection.id,
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true, createdAt: '', updatedAt: '',
};
const capture = { note: 'Hóa đơn 120000 đồng' };
const answered = (aiReply: string): DispatchResult => ({
  success: true, delivery: 'remote', processingState: 'completed', message: 'Đã gửi', data: { aiReply, suggestions: ['Xem lại'] },
});
const savedHere: DispatchResult = { success: true, delivery: 'local', processingState: 'local', message: 'Đã lưu trên máy' };

let view: TestRenderer.ReactTestRenderer;
const chat = () => view.root.findByType(MultimodalDialogueSheet);
const spoken = () => jest.mocked(device.speak).mock.calls;

async function setUp(feedbackEnabled: boolean, routingMode: 'hybrid_auto' | 'edge_local' = 'hybrid_auto') {
  useAppStore.setState({
    introSeen: true, storeHydrationStatus: 'ready', themeMode: 'light', themeStyle: 'default', reduceMotion: true,
    quickTasks: [{ ...task, feedbackEnabled }], connections: [connection], evidenceArchiveEntries: [], routingMode, hapticsEnabled: false,
    voiceSettings: { ...DEFAULT_VOICE_SETTINGS, continuousConversation: true, autoReadResponses: true },
    gestureSettings: { ...DEFAULT_GESTURE_SETTINGS },
  });
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
        <NavigationContainer><AppNavigator /></NavigationContainer>
      </SafeAreaProvider>,
    );
  });
  const open = view.root.findAll(node => node.props.testID === `run-task-${task.id}` && typeof node.props.onPress === 'function')[0];
  await act(async () => { await open.props.onPress(); });
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-12-22T09:00:00Z'));
  AppState.currentState = 'active';
  mockLocalReply.mockReset();
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  await i18n.changeLanguage('vi');
  jest.spyOn(device, 'speak').mockResolvedValue('ok');
  jest.spyOn(device, 'stopSpeaking').mockImplementation(() => undefined);
  jest.spyOn(device, 'subscribeShake').mockImplementation(() => jest.fn());
  jest.spyOn(haptics, 'light').mockImplementation(() => undefined);
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No external network in tests'));
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('task reply switch', () => {
  test('on: the reply is shown, read in its own language and the voice conversation continues', async () => {
    await setUp(true);
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(answered('Saved your expense, thank you for the note.'));
    await act(async () => { await chat().props.onConfirmDispatch(capture); });
    expect(chat().props.transmissionFeedback).toMatchObject({ reply: 'Saved your expense, thank you for the note.', suggestions: ['Xem lại'] });
    expect(spoken().at(-1)).toEqual(['Saved your expense, thank you for the note.', expect.anything(), expect.anything(), 'en-US']);
    expect(view.root.findByType(HandsFreeSheet).props.reply).toBe('Saved your expense, thank you for the note.');
  });

  test('off: only the delivery status is shown and read, and the conversation stops', async () => {
    await setUp(false);
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(answered('Đã ghi 120.000 đ.'));
    await act(async () => { await chat().props.onConfirmDispatch(capture); });
    const feedback = chat().props.transmissionFeedback;
    expect(feedback.reply).toBeUndefined();
    expect(feedback.message).toBe('Đã gửi');
    expect(feedback.suggestions ?? []).toEqual([]);
    expect(spoken().map(call => call[0])).toEqual(['Đã gửi']);
    expect(view.root.findByType(HandsFreeSheet).props.reply).toBe('');
  });

  test('off: a question the workflow asks back still shows', async () => {
    await setUp(false);
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue({
      success: false, delivery: 'remote', processingState: 'review_required', message: 'Cần xem lại', data: { aiReply: 'Bao nhiêu tiền?' },
    });
    await act(async () => { await chat().props.onConfirmDispatch(capture); });
    expect(chat().props.transmissionFeedback.reply).toBe('Bao nhiêu tiền?');
  });
});

describe('on-device reply', () => {
  function deferred() {
    let resolve!: (value: { text: string; language: string } | undefined) => void;
    const promise = new Promise<{ text: string; language: string } | undefined>(done => { resolve = done; });
    return { promise, resolve };
  }

  test('Send is free while the model writes; its line is added when ready', async () => {
    await setUp(true, 'edge_local');
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(savedHere);
    const reply = deferred();
    mockLocalReply.mockReturnValue(reply.promise);
    await act(async () => { chat().props.onSaveLocal(capture); });
    expect(chat().props.isTransmitting).toBe(false);
    expect(chat().props.transmissionFeedback).toMatchObject({ type: 'success', message: 'Đã lưu trên máy' });
    expect(chat().props.transmissionFeedback.reply).toBeUndefined();
    expect(spoken()).toHaveLength(0);
    await act(async () => { reply.resolve({ text: 'Đã ghi hóa đơn.', language: 'vi-VN' }); });
    expect(chat().props.transmissionFeedback).toMatchObject({ reply: 'Đã ghi hóa đơn.', message: 'Đã lưu trên máy\nĐã ghi hóa đơn.' });
    expect(spoken().at(-1)).toEqual(['Đã ghi hóa đơn.', expect.anything(), expect.anything(), 'vi-VN']);
  });

  test('no model reply: the save result is read instead', async () => {
    await setUp(true, 'edge_local');
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(savedHere);
    mockLocalReply.mockResolvedValue(undefined);
    await act(async () => { await chat().props.onSaveLocal(capture); });
    await act(async () => { await Promise.resolve(); });
    expect(spoken().map(call => call[0])).toEqual(['Đã lưu trên máy']);
  });

  test('a late reply is dropped once a new capture began', async () => {
    await setUp(true, 'edge_local');
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(savedHere);
    const reply = deferred();
    mockLocalReply.mockReturnValue(reply.promise);
    await act(async () => { chat().props.onSaveLocal(capture); });
    await act(async () => { chat().props.onNewCapture(); });
    await act(async () => { reply.resolve({ text: 'Đã ghi hóa đơn.', language: 'vi-VN' }); });
    expect(chat().props.transmissionFeedback.reply).toBeUndefined();
    expect(spoken()).toHaveLength(0);
  });

  test('a late reply is dropped once the chat closed', async () => {
    await setUp(true, 'edge_local');
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(savedHere);
    const reply = deferred();
    mockLocalReply.mockReturnValue(reply.promise);
    await act(async () => { chat().props.onSaveLocal(capture); });
    await act(async () => { chat().props.onClose(); });
    await act(async () => { reply.resolve({ text: 'Đã ghi hóa đơn.', language: 'vi-VN' }); });
    expect(spoken()).toHaveLength(0);
  });

  test('replies switched off: the model is never asked', async () => {
    await setUp(false, 'edge_local');
    jest.spyOn(history, 'dispatchTrackedTask').mockResolvedValue(savedHere);
    await act(async () => { await chat().props.onSaveLocal(capture); });
    expect(mockLocalReply).not.toHaveBeenCalled();
    expect(spoken().map(call => call[0])).toEqual(['Đã lưu trên máy']);
  });
});
