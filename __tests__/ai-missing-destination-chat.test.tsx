import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { AppNavigator } from '@/navigation/AppNavigator';
import { MultimodalDialogueSheet, type MultimodalDialogueSheetProps } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import type { AutomationConnection, QuickTask } from '@/types/evesense';
import { captureDrafts } from '@/services/evesense/captureDrafts';
import * as tools from '@/services/device/captureTools';
import * as device from '@/services/device/eveSenseDevice';

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } };
const task: QuickTask = {
  id: 'no-destination', templateId: 'debt_note', templateVersion: 1, name: 'Ghi nợ AI riêng',
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false,
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
const connection: AutomationConnection = {
  id: 'ai-destination', name: 'AI riêng', provider: 'n8n', webhookUrl: 'https://automation.example.com/webhook/test',
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
let view: TestRenderer.ReactTestRenderer;
const text = () => view.root.findAllByType(Text).map(node => React.Children.toArray(node.props.children).join(''));
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const press = async (id: string) => { await act(async () => nodes(id).find(node => typeof node.props.onPress === 'function')!.props.onPress()); };
async function mountSheet(changes: Partial<MultimodalDialogueSheetProps> = {}) {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}>
        <MultimodalDialogueSheet visible onClose={jest.fn()} selectedTask={task} initialNote="An nợ tôi 45000"
          activeProfileLabel="Tự động" activeProfileColor="#000000" destinationLabel="Trên máy"
          routingMode="hybrid_auto" inferredIntent="auto" onDraftChange={jest.fn()} onConfirmDispatch={jest.fn()}
          isTransmitting={false} transmissionFeedback={{ type: 'success', delivery: 'local', message: 'Đã lưu trên máy' }} {...changes} />
      </SafeAreaProvider>,
    );
  });
}
beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  await useAppStore.persist.rehydrate();
  useAppStore.setState({ quickTasks: [task], connections: [], storeHydrationStatus: 'ready', introSeen: true,
    routingMode: 'hybrid_auto', themeMode: 'light', themeStyle: 'default', reduceMotion: true });
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled'));
  jest.spyOn(captureDrafts, 'save').mockResolvedValue(undefined);
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

test('real Hybrid dispatch without a destination passes local delivery to chat and shows the truthful receipt', async () => {
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={metrics}><NavigationContainer><AppNavigator /></NavigationContainer></SafeAreaProvider>,
    );
  });
  await press(`run-task-${task.id}`);
  const composer = nodes('capture-note').find(node => typeof node.props.onChangeText === 'function')!;
  await act(async () => composer.props.onChangeText('An nợ tôi 45000'));
  await press('confirm-capture');
  const feedback = view.root.findByType(MultimodalDialogueSheet).props.transmissionFeedback;
  expect(feedback).toMatchObject({ type: 'success', delivery: 'local' });
  expect(feedback.processingState).toBeUndefined();
  expect(text()).toContain(i18n.t('evesense.chat.savedWithoutDestination'));
  expect(text().some(value => value.includes('Đã gửi'))).toBe(false);
  const status = nodes('delivery-status')[0].findAllByType(Text).map(node => node.props.children).join('');
  expect(status).toContain('Đã lưu trên máy');
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('copy and listen use the corrected message, preserving secondary reply and journal warnings', async () => {
  const copy = jest.spyOn(tools, 'copyText').mockResolvedValue(true);
  const speak = jest.spyOn(device, 'speak').mockResolvedValue('unavailable');
  const extra = 'Ghi chú được giữ nguyên\nKhông ghi được lịch sử';
  await mountSheet({ transmissionFeedback: { type: 'success', delivery: 'local', message: `Đã lưu trên máy\n${extra}` } });
  const expected = `${i18n.t('evesense.chat.savedWithoutDestination')}\n${extra}`;
  expect(text()).toContain(expected);
  await press('reply-copy');
  expect(copy).toHaveBeenCalledWith(expected);
  await press('reply-speak');
  expect(speak.mock.calls[0][0]).toBe(expected);
});

test.each(['accepted', 'completed', 'queued', 'remote_error'] as const)('%s retains the actual dispatcher message', async state => {
  const message = `Kết quả ${state}`;
  await mountSheet({ transmissionFeedback: { type: state === 'remote_error' ? 'error' : 'success',
    delivery: state === 'queued' ? 'queued' : 'remote', processingState: state, message } });
  expect(text()).toContain(message);
  expect(text().join(' ')).not.toContain(i18n.t('evesense.chat.savedWithoutDestination'));
});

test('a local-save failure is never presented as a successful save', async () => {
  await mountSheet({ transmissionFeedback: { type: 'error', delivery: 'local', message: 'Không lưu được trên máy' } });
  expect(text()).toContain('Không lưu được trên máy');
  expect(nodes('delivery-status')).toHaveLength(0);
  expect(text().join(' ')).not.toContain(i18n.t('evesense.chat.savedWithoutDestination'));
});

test('explicit device mode with a configured destination does not claim the task lacks one', async () => {
  await mountSheet({ selectedTask: { ...task, connectionId: connection.id }, connections: [connection], routingMode: 'edge_local' });
  expect(text()).toContain('Đã lưu trên máy');
  expect(text().join(' ')).not.toContain(i18n.t('evesense.chat.savedWithoutDestination'));
});

test('without a delivery result the screen does not guess a successful local save', async () => {
  await mountSheet({ transmissionFeedback: { type: 'success', message: 'Kết quả chưa phân loại' } });
  expect(text()).toContain('Kết quả chưa phân loại');
  expect(text().join(' ')).not.toContain(i18n.t('evesense.chat.savedWithoutDestination'));
});

test('standalone templates keep their existing local-save message', async () => {
  await mountSheet({ selectedTask: { ...task, templateId: 'expense' },
    transmissionFeedback: { type: 'success', delivery: 'local', message: 'Đã lưu trữ độc lập (45.000 đ)' } });
  expect(text()).toContain('Đã lưu trữ độc lập (45.000 đ)');
  expect(text().join(' ')).not.toContain(i18n.t('evesense.chat.savedWithoutDestination'));
});

test('the local-only explanation is translated into English', async () => {
  await i18n.changeLanguage('en');
  await mountSheet();
  expect(text()).toContain('Saved on this device, not sent because this task has no destination.');
});
