import React from 'react';
import { Text, TextInput } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppBadge } from '@/components';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { DispatchHistoryPanel } from '@/screens/EveSenseHome/components/DispatchHistoryPanel';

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
async function search(query: string) { await act(async () => view.root.findByType(TextInput).props.onChangeText(query)); }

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
  expect(text()).toContain('Không có lượt gửi phù hợp');
  await press('history-reset-filters');
  expect(receipts()).toHaveLength(3);
  expect(view.root.findByType(TextInput).props.value).toBe('');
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
