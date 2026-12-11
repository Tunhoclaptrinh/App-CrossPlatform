import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import i18n from '@/i18n';
import { AppNavigator } from '@/navigation/AppNavigator';
import { useAppStore } from '@/hooks/useAppStore';
import { CaptureHero } from '@/screens/EveSenseHome/components/CaptureHero';
import { MultimodalDialogueSheet } from '@/screens/EveSenseHome/components/MultimodalDialogueSheet';
import * as archiveDispatch from '@/services/evesense/archiveDispatch';
import * as historyDispatch from '@/services/evesense/dispatchHistory';
import { offlineQueue } from '@/services/evesense';
import type { AutomationConnection, QuickTask, RoutingMode } from '@/types/evesense';

const make: AutomationConnection = {
  id: 'banner-make', name: 'Make QA', provider: 'make', webhookUrl: 'https://example.invalid/make',
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
const other: AutomationConnection = { ...make, id: 'banner-other', name: 'Other QA', provider: 'custom', webhookUrl: 'https://example.invalid/other' };
const localTask: QuickTask = {
  id: 'banner-local-task', templateId: 'conversation_journal', templateVersion: 1, name: 'Nhật ký hội thoại',
  pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: false,
  archive: { enabled: true, destination: 'local', policyId: 'conversation-v1', includeConversation: true, includeImages: true },
  createdAt: '2026-12-12T00:00:00Z', updatedAt: '2026-12-12T00:00:00Z',
};
let view: TestRenderer.ReactTestRenderer;
const hero = () => view.root.findByType(CaptureHero).props;
const sheet = () => view.root.findByType(MultimodalDialogueSheet).props;

async function mount(connections: AutomationConnection[] = [make], routingMode: RoutingMode = 'hybrid_auto', task = localTask) {
  await act(async () => {
    await useAppStore.persist.rehydrate();
    useAppStore.setState({
      connections, quickTasks: [task], evidenceArchiveEntries: [], storeHydrationStatus: 'ready',
      introSeen: true, language: 'vi', themeMode: 'light', themeStyle: 'default', reduceMotion: true, routingMode,
    });
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, left: 0, right: 0, bottom: 20 } }}>
        <NavigationContainer><AppNavigator /></NavigationContainer>
      </SafeAreaProvider>,
    );
  });
}
async function openTask() {
  const button = view.root.findAll(node => node.props.testID === `run-task-${localTask.id}` && typeof node.props.onPress === 'function')[0];
  await act(async () => button.props.onPress());
  expect(sheet().visible).toBe(true);
}
async function closeTask() {
  await act(async () => sheet().onClose());
  expect(sheet().visible).toBe(false);
}
function expectHomeDestination(name: string) {
  expect(hero().destinationWarning).toBe(false);
  expect(hero().notice?.id).not.toBe('connect');
  expect(hero().destinationLabel).toBe(name);
}

beforeEach(async () => {
  // A fetch attempt fails in the test; it never reaches a service.
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network is disabled in this test'));
  jest.spyOn(archiveDispatch, 'dispatchWithArchive').mockResolvedValue({ success: true, delivery: 'local', processingState: 'local', message: 'QA local save' });
  jest.spyOn(historyDispatch, 'dispatchTrackedTask');
  await AsyncStorage.clear();
  await offlineQueue.clearAll();
  await historyDispatch.dispatchHistory.clear();
  await i18n.changeLanguage('vi');
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

test('closing a saved device task restores the configured Make banner and destination label', async () => {
  await mount();
  expectHomeDestination(make.name);
  await openTask();
  expect(sheet().boundConnection).toBeUndefined();
  expect(sheet().destinationLabel).toBe('Lưu trên thiết bị');
  await closeTask();
  expectHomeDestination(make.name);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('a saved device task still dispatches only to local storage when Make exists', async () => {
  await mount();
  await openTask();
  const capture = { note: 'QA local journal' };
  await act(async () => sheet().onConfirmDispatch(capture));
  expect(archiveDispatch.dispatchWithArchive).toHaveBeenCalledWith(
    undefined, localTask,
    expect.objectContaining({ note: capture.note, routingMode: 'edge_local', data: expect.objectContaining({ destination: 'Lưu trên thiết bị' }) }),
    expect.any(Function),
  );
  expect(historyDispatch.dispatchTrackedTask).not.toHaveBeenCalled();
  expect(globalThis.fetch).not.toHaveBeenCalled();
  await closeTask();
  expectHomeDestination(make.name);
});

test('no configured connection keeps the existing missing-destination notice after closing a device task', async () => {
  await mount([]);
  expect(hero().destinationWarning).toBe(true);
  expect(hero().notice?.id).toBe('connect');
  await openTask();
  expect(sheet().destinationLabel).toBe('Lưu trên thiết bị');
  await closeTask();
  expect(hero().destinationWarning).toBe(true);
  expect(hero().notice?.id).toBe('connect');
  expect(hero().destinationLabel).toBe('Chưa kết nối đám mây');
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('a per-capture device destination does not replace the Home Make label after chat closes', async () => {
  await mount();
  const write = view.root.findAll(node => node.props.testID === 'write-task' && typeof node.props.onPress === 'function')[0];
  await act(async () => write.props.onPress());
  await act(async () => sheet().onSelectDestination?.('device'));
  expect(sheet().routingMode).toBe('edge_local');
  expect(sheet().boundConnection).toBeUndefined();
  await closeTask();
  expectHomeDestination(make.name);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('the Home label prefers global Make after closing a task bound to another connection', async () => {
  await mount([other, make], 'hybrid_auto', { ...localTask, connectionId: other.id, archive: undefined });
  await openTask();
  expect(sheet().boundConnection?.id).toBe(other.id);
  expect(sheet().destinationLabel).toBe(other.name);
  await closeTask();
  expectHomeDestination(make.name);
  expect(globalThis.fetch).not.toHaveBeenCalled();
});

test('global device mode still shows the device destination even if Make is configured', async () => {
  await mount([make], 'edge_local');
  expectHomeDestination('Lưu trên thiết bị');
  await openTask();
  await closeTask();
  expectHomeDestination('Lưu trên thiết bị');
  expect(globalThis.fetch).not.toHaveBeenCalled();
});
