import React from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppBadge } from '@/components';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { DispatchHistoryPanel } from '@/screens/EveSenseHome/components/DispatchHistoryPanel';
import { groupHistoryByDay, newestHistoryFirst } from '@/screens/EveSenseHome/components/DispatchHistoryPanel/historyDates';
import { createStyles } from '@/screens/EveSenseHome/components/DispatchHistoryPanel/styles';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { Colors } from '@/constants';
import { contrastRatio } from '@/utils/colorContrast';

jest.mock('@react-navigation/native', () => ({
  ...jest.requireActual('@react-navigation/native'), useIsFocused: () => true,
}));

let view: TestRenderer.ReactTestRenderer;
const states: DispatchHistoryEntry['processingState'][] = [
  'accepted', 'completed', 'review_required', 'remote_error', 'unknown', 'local', 'queued',
];
const entries: DispatchHistoryEntry[] = states.map((processingState, index) => ({
  eventId: `receipt-${index}`, taskName: `Hóa đơn Đà Nẵng ${index}`, destination: index === 5 ? 'device' : 'Make nhóm A',
  timestamp: '2026-11-04T10:00:00.000Z', processingState, httpStatus: index === 5 ? undefined : 200,
}));
const text = () => JSON.stringify(view.toJSON());
const nativeTexts = () => view.root.findAllByType(Text).map(node => React.Children.toArray(node.props.children).join(''));
const Badge = (AppBadge as unknown as { type: typeof AppBadge }).type;
const receipts = () => view.root.findAllByType(Badge).map(node => node.props.label);
async function render() { await act(async () => { view = TestRenderer.create(<DispatchHistoryPanel refreshKey={0} />); }); }
async function press(id: string) {
  const button = view.root.findAll(node => node.props.testID === id && typeof node.props.onPress === 'function')[0];
  expect(button).toBeDefined();
  await act(async () => { await button.props.onPress(); });
}
async function search(query: string) {
  if (view.root.findAllByType(TextInput).length === 0) await press('history-toggle-search');
  await act(async () => view.root.findByType(TextInput).props.onChangeText(query));
}

beforeEach(async () => {
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', reduceMotion: true });
  await i18n.changeLanguage('vi');
  await AsyncStorage.setItem('@evesense_dispatch_history_v1', JSON.stringify(entries));
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
  jest.restoreAllMocks();
});

test('keeps accepted and queued out of completed and separates review states from local saves', async () => {
  await render();
  expect(receipts()).toHaveLength(3);
  await press('history-filter-completed');
  expect(receipts()).toEqual([i18n.t('evesense.delivery.shortStates.completed')]);
  await press('history-filter-pending');
  expect(receipts()).toEqual(['accepted', 'queued'].map(state => i18n.t(`evesense.delivery.shortStates.${state}`)));
  await press('history-filter-attention');
  expect(receipts()).toEqual(['review_required', 'remote_error', 'unknown'].map(state => i18n.t(`evesense.delivery.shortStates.${state}`)));
  await press('history-filter-local');
  expect(receipts()).toEqual([i18n.t('evesense.delivery.shortStates.local')]);
});

test('combines accent-insensitive search with status filters, destination, HTTP and correlation ID', async () => {
  await render();
  await search('  HOA DON  da nang make 200 receipt-1  ');
  expect(receipts()).toEqual([i18n.t('evesense.delivery.shortStates.completed')]);
  await press('history-filter-pending');
  expect(receipts()).toHaveLength(0);
  expect(text()).toContain('Không có hoạt động phù hợp');
  await press('history-reset-filters');
  expect(receipts()).toHaveLength(3);
  expect(view.root.findAllByType(TextInput)).toHaveLength(0);
  await search('tren thiet bi');
  expect(receipts()).toEqual([i18n.t('evesense.delivery.shortStates.local')]);
  await press('history-clear-search');
  await search('Hóa đơn Đà Nẵng'.normalize('NFD'));
  expect(receipts()).toHaveLength(3);
});

test('opens one receipt at a time with a truthful explanation and selectable event ID', async () => {
  await render();
  expect(nativeTexts()).not.toContain('HTTP 200');
  await press('history-details-receipt-0');
  expect(nativeTexts()).toContain('HTTP 200');
  expect(text()).toContain('chưa xác nhận kết quả nghiệp vụ');
  expect(view.root.findAll(node => node.props.selectable && node.props.children === 'receipt-0').length).toBeGreaterThan(0);
  await press('history-details-receipt-1');
  expect(view.root.findAll(node => node.props.testID === 'history-receipt-receipt-0')).toHaveLength(0);
  expect(text()).toContain('mã sự kiện khớp');
  await press('history-details-receipt-1');
  expect(view.root.findAll(node => node.props.testID === 'history-receipt-receipt-1')).toHaveLength(0);
});

test('pages longer history and resets the preview when filtering or collapsing', async () => {
  const many = Array.from({ length: 24 }, (_, index) => ({ ...entries[0], eventId: `long-${index}` }));
  await AsyncStorage.setItem('@evesense_dispatch_history_v1', JSON.stringify(many));
  await render();
  expect(receipts()).toHaveLength(3);
  await press('history-show-more');
  expect(receipts()).toHaveLength(13);
  await press('history-show-more');
  expect(receipts()).toHaveLength(23);
  await press('history-show-more');
  expect(receipts()).toHaveLength(24);
  await press('history-collapse');
  expect(receipts()).toHaveLength(3);
  await press('history-show-more');
  await press('history-filter-pending');
  expect(receipts()).toHaveLength(3);
});

test('read failure can be retried without mutating or resubmitting any event', async () => {
  const before = await AsyncStorage.getItem('@evesense_dispatch_history_v1');
  const read = jest.spyOn(dispatchHistory, 'read').mockRejectedValueOnce(new Error('disk unavailable'));
  const record = jest.spyOn(dispatchHistory, 'record');
  const fetch = jest.spyOn(globalThis, 'fetch');
  await render();
  expect(text()).toContain('Chưa đọc được nhật ký');
  await press('history-refresh');
  expect(read).toHaveBeenCalledTimes(2);
  expect(receipts()).toHaveLength(3);
  await press('history-details-receipt-0');
  await search('receipt-1');
  expect(await AsyncStorage.getItem('@evesense_dispatch_history_v1')).toBe(before);
  expect(record).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});

test('renders a first-use empty state and localizes searching and receipts in English', async () => {
  await AsyncStorage.removeItem('@evesense_dispatch_history_v1');
  await render();
  expect(text()).toContain('Hoạt động đầu tiên sẽ xuất hiện');
  expect(view.root.findAllByType(TextInput)).toHaveLength(0);
  await AsyncStorage.setItem('@evesense_dispatch_history_v1', JSON.stringify(entries));
  await act(async () => { await i18n.changeLanguage('en'); });
  await press('history-refresh');
  await search('completion');
  expect(receipts()).toEqual([i18n.t('evesense.delivery.shortStates.completed')]);
  await press('history-details-receipt-1');
  expect(text()).toContain('matching event ID');
});

test('ignores a stale read after the panel is unmounted', async () => {
  let resolveRead: (value: DispatchHistoryEntry[]) => void = () => undefined;
  jest.spyOn(dispatchHistory, 'read').mockImplementationOnce(() => new Promise(resolve => { resolveRead = resolve; }));
  await render();
  expect(text()).toContain('Đang đọc nhật ký');
  await act(async () => view.unmount());
  await act(async () => resolveRead(entries));
  expect(view.toJSON()).toBeNull();
});

test('keeps technical history guidance available behind an accessible disclosure', async () => {
  await render();
  const guidance = i18n.t('evesense.delivery.description');
  expect(text()).not.toContain(guidance);
  await press('history-info');
  expect(text()).toContain(guidance);
  await press('history-info');
  expect(text()).not.toContain(guidance);
  expect(receipts()).toHaveLength(3);
});

test('search opens on demand and closing it clears keywords while retaining the status filter', async () => {
  await render();
  expect(view.root.findAllByType(TextInput)).toHaveLength(0);
  await press('history-filter-attention');
  await search('receipt-3');
  expect(receipts()).toEqual([i18n.t('evesense.delivery.shortStates.remote_error')]);
  expect(view.root.findByType(TextInput).props.autoFocus).toBe(true);
  await press('history-toggle-search');
  expect(view.root.findAllByType(TextInput)).toHaveLength(0);
  expect(receipts()).toEqual(['review_required', 'remote_error', 'unknown'].map(state => i18n.t(`evesense.delivery.shortStates.${state}`)));
});

test('tapping the activity heading and its explicit details button share one expanded receipt', async () => {
  await render();
  await press('history-open-receipt-0');
  expect(text()).toContain(i18n.t('evesense.delivery.activityDetails'));
  expect(text()).toContain('2026');
  expect(nativeTexts()).toContain('HTTP 200');
  await press('history-open-receipt-1');
  expect(view.root.findAll(node => node.props.testID === 'history-receipt-receipt-0')).toHaveLength(0);
  await press('history-details-receipt-1');
  expect(view.root.findAll(node => node.props.testID === 'history-receipt-receipt-1')).toHaveLength(0);
});

test('a failed refresh keeps the loaded list and selected receipt visible and searchable', async () => {
  await render();
  await press('history-details-receipt-0');
  const read = jest.spyOn(dispatchHistory, 'read').mockRejectedValueOnce(new Error('disk unavailable'));
  await press('history-refresh');
  expect(text()).toContain('Chưa đọc được nhật ký');
  expect(receipts()).toHaveLength(3);
  expect(view.root.findAll(node => node.props.testID === 'history-receipt-receipt-0').length).toBeGreaterThan(0);
  await search('receipt-1');
  expect(receipts()).toEqual([i18n.t('evesense.delivery.shortStates.completed')]);
  await press('history-refresh');
  expect(read).toHaveBeenCalledTimes(2);
  expect(text()).not.toContain('Chưa đọc được nhật ký');
});

test('sorts without mutating storage order and groups by local calendar day across a year boundary', () => {
  const now = new Date(2026, 0, 1, 12);
  const dated = [
    {...entries[0], eventId: 'older', timestamp: new Date(2024, 11, 31, 23).toISOString()},
    {...entries[0], eventId: 'yesterday', timestamp: new Date(2025, 11, 31, 23, 59).toISOString()},
    {...entries[0], eventId: 'today', timestamp: new Date(2026, 0, 1, 0, 1).toISOString()},
  ];
  const original = JSON.stringify(dated);
  const ordered = newestHistoryFirst(dated);
  const groups = groupHistoryByDay(ordered, 'en-US', {today: 'Today', yesterday: 'Yesterday'}, now);
  expect(ordered.map(entry => entry.eventId)).toEqual(['today', 'yesterday', 'older']);
  expect(groups.map(group => group.entries[0].eventId)).toEqual(['today', 'yesterday', 'older']);
  expect(groups[0].title).toBe('Today');
  expect(groups[1].title).toBe('Yesterday');
  expect(groups[2].title).toContain('2024');
  expect(JSON.stringify(dated)).toBe(original);
  expect(groupHistoryByDay([], 'vi-VN', {today: 'Hôm nay', yesterday: 'Hôm qua'}, now)).toEqual([]);
});

test('text filters stay 32 high with expanded touch targets and emphasize only the selected choice', async () => {
  await render();
  const filter = (id: string) => view.root.findAll(node => node.props.testID === `history-filter-${id}` && node.props.accessibilityRole === 'button')[0];
  for (const id of ['all', 'attention', 'pending', 'completed', 'local']) {
    const target = filter(id);
    const style = StyleSheet.flatten(target.props.style);
    expect(style.height).toBe(32);
    expect(style.height + target.props.hitSlop.top + target.props.hitSlop.bottom).toBeGreaterThanOrEqual(44);
    expect(style.borderWidth ?? 0).toBe(0);
    expect(style.backgroundColor ?? 'transparent').toBe('transparent');
    expect(target.props.accessibilityState.selected).toBe(id === 'all');
  }
  await press('history-filter-pending');
  const label = filter('pending').findAll(node => node.props.children === i18n.t('evesense.delivery.filters.pending', { count: 2 }) && node.props.style)[0];
  expect(StyleSheet.flatten(label.props.style).fontWeight).toBe('700');
  expect(filter('pending').props.accessibilityState.selected).toBe(true);
  expect(filter('all').props.accessibilityState.selected).toBe(false);
});

test('paging and reset actions are text links and icon disclosures keep their accessibility state', async () => {
  await render();
  const link = (id: string) => view.root.findAllByType(TextLinkButton).find(node => node.props.testID === id);
  expect(link('history-show-more')).toBeDefined();
  await press('history-show-more');
  expect(link('history-collapse')).toBeDefined();
  expect(receipts()).toHaveLength(entries.length);
  await press('history-toggle-search');
  const searchToggle = view.root.findAll(node => node.props.testID === 'history-toggle-search' && node.props.accessibilityRole === 'button')[0];
  expect(searchToggle.props.accessibilityState.expanded).toBe(true);
  expect(StyleSheet.flatten(searchToggle.props.style).minHeight).toBeGreaterThanOrEqual(44);
  await search('no matching receipt');
  expect(link('history-reset-filters')).toBeDefined();
  await press('history-reset-filters');
  expect(receipts()).toHaveLength(3);
});

test('clearing still requires confirmation and cancellation preserves every stored event', async () => {
  const clear = jest.spyOn(dispatchHistory, 'clear');
  const fetch = jest.spyOn(globalThis, 'fetch');
  const before = await AsyncStorage.getItem('@evesense_dispatch_history_v1');
  await render();
  const dialog = () => view.root.findAll(node => node.props.title === i18n.t('evesense.delivery.clearHistoryTitle') && typeof node.props.onConfirm === 'function')[0];
  await press('history-clear');
  expect(dialog().props.visible).toBe(true);
  await act(async () => dialog().props.onCancel());
  expect(clear).not.toHaveBeenCalled();
  expect(await AsyncStorage.getItem('@evesense_dispatch_history_v1')).toBe(before);
  await press('history-clear');
  await act(async () => dialog().props.onConfirm());
  expect(clear).toHaveBeenCalledTimes(1);
  expect(receipts()).toHaveLength(0);
  expect(text()).toContain(i18n.t('evesense.delivery.empty'));
  expect(fetch).not.toHaveBeenCalled();
});

test.each(['light', 'dark'] as const)('read errors and failed receipts stay distinguishable in %s mode', async mode => {
  useAppStore.setState({ themeMode: mode });
  jest.spyOn(dispatchHistory, 'read').mockRejectedValueOnce(new Error('disk unavailable'));
  await render();
  const alert = view.root.findAll(node => node.props.accessibilityRole === 'alert' && node.props.children === i18n.t('evesense.delivery.readError'))[0];
  expect(StyleSheet.flatten(alert.props.style).color).toBe(Colors[mode].errorText);
  const styles = createStyles(Colors[mode], mode === 'dark');
  expect(contrastRatio(Colors[mode].errorText, styles.errorNotice.backgroundColor)).toBeGreaterThanOrEqual(4.5);
  const retry = view.root.findAllByType(TextLinkButton).find(node => node.props.title === i18n.t('evesense.delivery.retryRead'))!;
  await act(async () => retry.props.onPress());
  await press('history-filter-attention');
  expect(view.root.findAllByType(Badge).some(node => node.props.variant === 'error')).toBe(true);
  await press('history-details-receipt-3');
  const explanation = view.root.findAll(node => node.props.children === i18n.t('evesense.delivery.explanations.remote_error'))[0];
  expect(StyleSheet.flatten(explanation.props.style).color).toBe(Colors[mode].errorText);
});
