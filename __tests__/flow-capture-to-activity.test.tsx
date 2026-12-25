/**
 * End-to-end flows through the real app navigation: Home capture chat -> send ->
 * Home banner -> Activity. Only `fetch` (the webhook) is faked.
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
const HOOK = 'https://automation.example.test/webhook/notes';
// Quick captures go to a Make destination by default (n8n needs a template that ships for it).
const connection: AutomationConnection = { id: 'flow-hook', name: 'Sổ ghi chú', provider: 'make', webhookUrl: HOOK, createdAt: '', updatedAt: '' };
const REPLY = 'Đã ghi vào sổ chi tiêu.';
let view: TestRenderer.ReactTestRenderer;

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
/** The webhook answers SUCCESS for the event it was sent, echoing its event ID. */
const succeed = () => jest.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
  const body = JSON.parse(String(init?.body));
  return { ok: true, status: 200, headers: { get: () => null },
    json: async () => ({ status: 'SUCCESS', eventId: body.eventId, aiReply: REPLY }) } as unknown as Response;
});

beforeEach(async () => {
  AppState.currentState = 'active';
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
  await i18n.changeLanguage('vi');
});

test('a note sent from Home shows the reply, the "sent" banner, and then its entry on Activity', async () => {
  const network = succeed();
  expect(route()).toBe('EveSenseHome');
  expect(banners()).not.toContain('banner-sent');

  await press('capture-task');
  await typeNote('Mua sữa cho bé 120k');
  await press('confirm-capture');

  // One POST to the chosen webhook, carrying the typed note.
  expect(network).toHaveBeenCalledTimes(1);
  const [url, init] = network.mock.calls[0];
  expect(url).toBe(HOOK);
  expect(init?.method).toBe('POST');
  const body = JSON.parse(String(init?.body));
  expect(body).toMatchObject({ note: 'Mua sữa cho bé 120k', routingMode: 'hybrid_auto' });
  // The reply is shown in the chat.
  expect(rendered()).toContain(REPLY);

  // Closing the chat leaves the "sent" notice on Home.
  await press('cancel-capture');
  expect(banners()).toContain('banner-sent');
  expect(banners()).not.toContain('banner-unsent');
  expect(rendered()).toContain(i18n.t('evesense.banner.sentTitle', { destination: connection.name }));

  // Storage: delivered, journalled, nothing left in the outbox.
  expect(await offlineQueue.getQueue()).toEqual([]);
  const history = await dispatchHistory.read();
  expect(history).toHaveLength(1);
  expect(history[0]).toMatchObject({ eventId: body.eventId, destination: connection.name, processingState: 'completed', httpStatus: 200 });

  // The banner leads to Activity, where the entry is listed; the notice is then spent.
  await press('banner-sent');
  expect(route()).toBe('Activity');
  expect(pressable(`history-open-${body.eventId}`).length).toBeGreaterThan(0);
  expect(rendered()).toContain(connection.name);
  await press('tab-EveSenseHome');
  expect(banners()).not.toContain('banner-sent');
  expect(network).toHaveBeenCalledTimes(1);
});

test('with Edge (on device) mode a capture stays on the phone: no fetch, kept in the device list', async () => {
  const network = jest.spyOn(globalThis, 'fetch');
  // Settings -> Advanced -> On device, through the real screens.
  await press('tab-EveSenseSettings');
  await press('open-advanced-settings');
  await press('routing-mode-edge_local');
  await act(async () => { navigation.goBack(); });
  expect(useAppStore.getState().routingMode).toBe('edge_local');
  await press('tab-EveSenseHome');

  await press('capture-task');
  await typeNote('Chìa khóa trong ngăn kéo');
  await press('confirm-capture');

  expect(network).not.toHaveBeenCalled();
  expect(rendered()).toContain(i18n.t('evesense.delivery.errors.savedOnDevice'));
  const queue = await offlineQueue.getQueue();
  expect(queue).toHaveLength(1);
  expect(queue[0]).toMatchObject({ status: 'pending', localResult: { localOnly: true }, payload: { note: 'Chìa khóa trong ngăn kéo', routingMode: 'edge_local' } });
  expect(queue[0].nextAttemptAt).toBeUndefined();
  expect((await dispatchHistory.read())[0]).toMatchObject({ destination: 'device', processingState: 'local' });

  // An on-device save is neither "unsent" nor "sent to" a destination.
  await press('cancel-capture');
  expect(banners()).not.toContain('banner-unsent');
  expect(banners()).not.toContain('banner-sent');

  await press('tab-Activity');
  await showSegment('device');
  expect(pressable(`local-event-${queue[0].id}`).length).toBeGreaterThan(0);
  expect(rendered()).toContain('Chìa khóa trong ngăn kéo');
  expect(network).not.toHaveBeenCalled();
});

test('switching the app to English mid-flow re-labels Home, the banner and Activity', async () => {
  // Leave a failed send behind so Home has a notice to translate.
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  await press('capture-task');
  await typeNote('Gửi báo cáo tuần');
  await press('confirm-capture');
  await press('cancel-capture');
  const viTitle = i18n.getFixedT('vi')('evesense.banner.unsentTitle', { count: 1 });
  expect(rendered()).toContain(viTitle);

  await press('tab-EveSenseSettings');
  await press('open-appearance-settings');
  const english = view.root.findAll(node => node.props.accessibilityRole === 'tab' && node.props.accessibilityLabel === 'English' && typeof node.props.onPress === 'function')[0];
  await act(async () => { english.props.onPress(); });
  expect(i18n.language).toBe('en');
  expect(useAppStore.getState().language).toBe('en');

  await press('tab-EveSenseHome');
  const enTitle = i18n.getFixedT('en')('evesense.banner.unsentTitle', { count: 1 });
  expect(enTitle).toBe('1 not delivered');
  expect(rendered()).toContain(enTitle);
  expect(rendered()).toContain(i18n.getFixedT('en')('evesense.banner.unsentCta'));
  expect(rendered()).not.toContain(viTitle);

  await press('tab-Activity');
  for (const key of ['evesense.activity.title', 'evesense.activity.sent', 'evesense.activity.device']) {
    // Whole labels: the earlier Vietnamese error text in the hidden chat may still quote "Hoạt động".
    expect(rendered()).toContain(JSON.stringify(i18n.getFixedT('en')(key)));
    expect(rendered()).not.toContain(JSON.stringify(i18n.getFixedT('vi')(key)));
  }
  // The capture itself is untouched by the language change.
  expect((await offlineQueue.getQueue())[0].payload.note).toBe('Gửi báo cáo tuần');
});
