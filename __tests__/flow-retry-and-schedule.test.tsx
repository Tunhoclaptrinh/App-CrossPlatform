/**
 * End-to-end flows through the real app navigation for sends that do not go out
 * right away: a failed send waits in the outbox and is retried from Activity, and a
 * send planned for later waits without being reported as a failure. Only `fetch` is faked.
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
import { offlineQueue } from '@/services/evesense';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { AutomationConnection } from '@/types/evesense';
import i18n from '@/i18n';

const navigation = createNavigationContainerRef<RootStackParamList>();
const HOOK = 'https://automation.example.test/webhook/retry';
const connection: AutomationConnection = { id: 'retry-hook', name: 'Kho báo cáo', provider: 'make', webhookUrl: HOOK, createdAt: '', updatedAt: '' };
let view: TestRenderer.ReactTestRenderer;
/** How the fake webhook answers the next request: a thrown network error, or an HTTP status. */
let answer: 'offline' | number;

const byId = (id: string) => view.root.findAll(node => node.props.testID === id);
const pressable = (id: string) => byId(id).filter(node => typeof node.props.onPress === 'function');
async function press(id: string) {
  const button = pressable(id)[0];
  expect(button).toBeDefined();
  await act(async () => { await button.props.onPress(); });
}
const rendered = () => JSON.stringify(view.toJSON());
const route = () => navigation.getCurrentRoute()?.name;
const banners = () => [...new Set(view.root.findAll(node => typeof node.props.testID === 'string' && node.props.testID.startsWith('banner-')).map(node => node.props.testID as string))];
async function typeNote(text: string) {
  const input = view.root.findAll(node => node.props.testID === 'capture-note' && typeof node.props.onChangeText === 'function')[0];
  await act(async () => { input.props.onChangeText(text); });
}
async function showSegment(value: 'sent' | 'archive' | 'device') {
  const segments = view.root.findAll(node => Array.isArray(node.props.options) && typeof node.props.onChange === 'function')[0];
  await act(async () => { segments.props.onChange(value); });
}
const sentBodies = (network: jest.SpyInstance) => network.mock.calls.map(([, init]) => JSON.parse(String((init as RequestInit).body)));

function fakeWebhook() {
  return jest.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
    if (answer === 'offline') throw new TypeError('Network request failed');
    const body = JSON.parse(String(init?.body));
    const ok = answer < 400;
    return { ok, status: answer, headers: { get: () => null },
      json: async () => (ok ? { status: 'SUCCESS', eventId: body.eventId, aiReply: 'Đã nhận.' } : { status: 'ERROR', message: 'workflow down' }) } as unknown as Response;
  });
}

beforeEach(async () => {
  AppState.currentState = 'active';
  answer = 200;
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  await i18n.changeLanguage('vi');
  useAppStore.setState({ introSeen: true, storeHydrationStatus: 'ready', language: 'vi', themeMode: 'light', themeStyle: 'default',
    reduceMotion: true, quickTasks: [], connections: [connection], evidenceArchiveEntries: [], routingMode: 'hybrid_auto' });
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 20, left: 0 } }}>
        <NavigationContainer ref={navigation}><AppNavigator /></NavigationContainer>
      </SafeAreaProvider>,
    );
  });
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

describe.each([
  ['the network is down', 'offline' as const, { lastError: 'network' }, 'queued'],
  ['the webhook answers 500', 500, { lastHttpStatus: 500 }, 'remote_error'],
])('when %s', (_label, failure, stored, journalState) => {
  test('the send lands in the outbox, Home warns, and a retry from Activity clears it', async () => {
    const network = fakeWebhook();
    answer = failure;
    await press('capture-task');
    await typeNote('Báo cáo kho cuối ngày');
    await press('confirm-capture');

    // Storage: one pending outbox entry with an automatic retry planned.
    expect(network).toHaveBeenCalledTimes(1);
    const [queued] = await offlineQueue.getQueue();
    expect(queued).toMatchObject({ status: 'pending', retryCount: 0, payload: { note: 'Báo cáo kho cuối ngày' }, ...stored });
    expect(Date.parse(queued.nextAttemptAt!)).toBeGreaterThan(Date.parse(queued.queuedAt));
    expect((await dispatchHistory.read())[0]).toMatchObject({ eventId: queued.id, processingState: journalState });

    // Home: the unsent notice (not the "sent" one) with its count.
    await press('cancel-capture');
    expect(banners()).toContain('banner-unsent');
    expect(banners()).not.toContain('banner-sent');
    expect(rendered()).toContain(i18n.t('evesense.banner.unsentTitle', { count: 1 }));

    // The notice opens Activity; the entry is under "On this device".
    await press('banner-unsent');
    expect(route()).toBe('Activity');
    await showSegment('device');
    await press(`local-event-${queued.id}`);
    expect(byId('local-item-detail').length).toBeGreaterThan(0);

    // The webhook is back: retrying sends the same event once more.
    answer = 200;
    await press('local-item-resend');
    expect(network).toHaveBeenCalledTimes(2);
    const [first, retry] = sentBodies(network);
    expect(retry.eventId).toBe(first.eventId);
    expect(retry.note).toBe('Báo cáo kho cuối ngày');
    expect(rendered()).toContain(i18n.t('evesense.queue.sent', { destination: connection.name }));
    expect(await offlineQueue.getQueue()).toEqual([]);
    const history = await dispatchHistory.read();
    expect(history).toHaveLength(1);
    expect(history[0]).toMatchObject({ eventId: queued.id, processingState: 'completed', httpStatus: 200 });

    // Back on Home the warning is gone.
    await press('tab-EveSenseHome');
    expect(banners()).not.toContain('banner-unsent');
    expect(rendered()).not.toContain(i18n.t('evesense.banner.unsentTitle', { count: 1 }));
  });
});

test('a manual retry that fails again marks the capture failed and keeps the Home warning', async () => {
  const network = fakeWebhook();
  answer = 503;
  await press('capture-task');
  await typeNote('Phiếu nhập hàng 12 thùng');
  await press('confirm-capture');
  await press('cancel-capture');
  const [queued] = await offlineQueue.getQueue();

  await press('tab-Activity');
  await showSegment('device');
  await press('resend-all-local');
  expect(network).toHaveBeenCalledTimes(2);
  expect(rendered()).toContain(i18n.t('evesense.queue.summary', { sent: 0, failed: 1, skipped: 0 }));
  const [after] = await offlineQueue.getQueue();
  // A manual retry does not re-arm the automatic sender: it needs the user now.
  expect(after).toMatchObject({ id: queued.id, status: 'failed', retryCount: 1, lastHttpStatus: 503 });
  expect(after.nextAttemptAt).toBeUndefined();
  expect(rendered()).toContain(i18n.t('evesense.queue.failedHttp', { status: 503 }));

  await press('tab-EveSenseHome');
  expect(banners()).toContain('banner-unsent');
  expect(rendered()).toContain(i18n.t('evesense.banner.unsentTitle', { count: 1 }));
});

test('scheduling a send for later shows the scheduled message and leaves a pending event, not an unsent one', async () => {
  const network = fakeWebhook();
  const before = Date.now();
  await press('capture-task');
  await typeNote('Nhắc gửi hóa đơn điện');
  await press('send-menu');
  expect(byId('send-panel').length).toBeGreaterThan(0);
  await press('send-later');
  await press('send-at-inOneHour');

  // Nothing leaves the phone now.
  expect(network).not.toHaveBeenCalled();
  const queue = await offlineQueue.getQueue();
  expect(queue).toHaveLength(1);
  const [event] = queue;
  expect(event.status).toBe('pending');
  expect(event.payload.note).toBe('Nhắc gửi hóa đơn điện');
  expect(event.payload.data).toMatchObject({ connectionId: connection.id, scheduledAt: event.nextAttemptAt });
  const at = Date.parse(event.nextAttemptAt!);
  expect(at).toBeGreaterThanOrEqual(before + 60 * 60 * 1000);
  expect(at).toBeLessThanOrEqual(Date.now() + 60 * 60 * 1000);

  // The chat says when it will go.
  const when = new Date(event.nextAttemptAt!).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
  expect(rendered()).toContain(i18n.t('evesense.chat.send.scheduled', { time: when }));

  // A planned send is not a failure: Home shows no unsent warning.
  await press('cancel-capture');
  expect(banners()).not.toContain('banner-unsent');

  // Activity lists it as scheduled, with its time.
  await press('tab-Activity');
  await showSegment('device');
  const time = new Date(event.nextAttemptAt!).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  expect(rendered()).toContain(i18n.t('evesense.queue.scheduledAt', { time }));
  expect(network).not.toHaveBeenCalled();
});

test('holding a send for Wi-Fi waits without a time and is not reported as unsent', async () => {
  const network = fakeWebhook();
  await press('capture-task');
  await typeNote('Ảnh kiểm kê để gửi qua Wi-Fi');
  await press('send-menu');
  await press('send-wifi');

  expect(network).not.toHaveBeenCalled();
  const [event] = await offlineQueue.getQueue();
  expect(event).toMatchObject({ status: 'pending', payload: { data: { wifiOnly: true, connectionId: connection.id } } });
  expect(event.payload.data?.scheduledAt).toBeUndefined();
  expect(rendered()).toContain(i18n.t('evesense.chat.send.waitingWifi'));

  await press('cancel-capture');
  expect(banners()).not.toContain('banner-unsent');
  await press('tab-Activity');
  await showSegment('device');
  expect(rendered()).toContain(i18n.t('evesense.queue.waitingWifi'));
});
