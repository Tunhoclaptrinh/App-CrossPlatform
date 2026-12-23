import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppNavigator } from '@/navigation/AppNavigator';
import type { RootStackParamList } from '@/navigation/types';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';

let view: TestRenderer.ReactTestRenderer;
const navigation = createNavigationContainerRef<RootStackParamList>();
const records: DispatchHistoryEntry[] = Array.from({ length: 5 }, (_, index) => ({
  eventId: `sent-${index}`, taskName: `Tác vụ ${index}`, destination: index === 4 ? 'device' : 'Nhóm A',
  timestamp: new Date().toISOString(), processingState: index === 4 ? 'local' : 'completed',
}));
const nodes = (id: string) => view.root.findAll(node => node.props.testID === id);
const texts = () => view.root.findAllByType(Text).map(node => React.Children.toArray(node.props.children).join(''));
const header = () => view.root.findAll(node => node.props.header?.title === 'Hoạt động')[0].props.header;
const segments = () => view.root.findAll(node => node.props.options?.some?.((option: { value: string }) => option.value === 'sent') && typeof node.props.onChange === 'function')[0];
async function press(id: string) {
  await act(async () => nodes(id).find(node => typeof node.props.onPress === 'function')!.props.onPress());
}
async function action(id: string) {
  await act(async () => header().rightActions.find((item: { id: string }) => item.id === id).onPress());
}
beforeEach(async () => {
  await AsyncStorage.clear();
  await i18n.changeLanguage('vi');
  await useAppStore.persist.rehydrate();
  useAppStore.setState({ introSeen: true, storeHydrationStatus: 'ready', reduceMotion: true, themeMode: 'light', themeStyle: 'default' });
  await AsyncStorage.setItem('@evesense_dispatch_history_v1', JSON.stringify(records));
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network disabled'));
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
        <NavigationContainer ref={navigation}><AppNavigator /></NavigationContainer>
      </SafeAreaProvider>,
    );
  });
  await press('tab-Activity');
});
afterEach(async () => {
  await act(async () => view?.unmount());
  jest.restoreAllMocks();
});

test('sent shows the weekly banner above the history filters and keeps the header actions and tab count', async () => {
  expect(nodes('activity-banner').length).toBeGreaterThan(0);
  expect(nodes('activity-empty-rabbit')).toHaveLength(0);
  expect(texts()).not.toContain(i18n.t('evesense.delivery.title'));
  expect(segments().props.options.find((option: { value: string }) => option.value === 'sent').badge).toBe(5);
  expect(texts()).toContain(i18n.t('evesense.activity.weekTitle', { count: 4 }));
  expect(texts()).toContain(i18n.t('evesense.activity.weekSubtitle'));
  const ordered = JSON.stringify(view.toJSON());
  expect(ordered.indexOf('activity-banner')).toBeLessThan(ordered.indexOf('history-filter-all'));
  expect(ordered.indexOf('history-filter-all')).toBeLessThan(ordered.indexOf('history-day-'));
  expect(view.root.findAllByType(ScrollView).some(node => node.props.horizontal)).toBe(true);
  const all = nodes('history-filter-all').find(node => typeof node.props.onPress === 'function')!;
  expect(StyleSheet.flatten(all.props.style).borderBottomWidth).toBe(2);
  await press('history-show-more');
  expect(nodes('history-open-sent-4').length).toBeGreaterThan(0);
  await press('history-info');
  expect(texts()).toContain(i18n.t('evesense.delivery.description'));
  await press('history-filter-completed');
  expect(StyleSheet.flatten(all.props.style).borderBottomColor).toBe('transparent');
});

test('header refresh rereads the journal and clear retains cancel and confirm behavior', async () => {
  const read = jest.spyOn(dispatchHistory, 'read');
  await action('history-refresh');
  expect(read).toHaveBeenCalled();
  const clear = jest.spyOn(dispatchHistory, 'clear');
  await action('history-clear');
  const dialog = () => view.root.findAll(node => node.props.visible === true && node.props.confirmText === i18n.t('evesense.delivery.clearHistory'))[0];
  await act(async () => dialog().props.onCancel());
  expect(clear).not.toHaveBeenCalled();
  await action('history-clear');
  await act(async () => dialog().props.onConfirm());
  expect(clear).toHaveBeenCalledTimes(1);
  expect(await dispatchHistory.read()).toEqual([]);
  expect(nodes('activity-empty-rabbit').length).toBeGreaterThan(0);
  expect(segments().props.options.find((option: { value: string }) => option.value === 'sent').badge).toBeUndefined();
});

test.each(['archive', 'device'])('the %s tab shows its own empty illustration and keeps its banner', async value => {
  await act(async () => segments().props.onChange(value));
  expect(nodes('activity-banner').length).toBeGreaterThan(0);
  expect(nodes(`activity-empty-${value}-rabbit`).length).toBeGreaterThan(0);
  expect(nodes('activity-empty-rabbit')).toHaveLength(0);
  expect(texts()).not.toContain(i18n.t('evesense.activity.weekSubtitle'));
  expect(header().rightActions).toBeUndefined();
});
