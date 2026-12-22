import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { DispatchHistoryRow } from '@/screens/EveSenseHome/components/DispatchHistoryPanel/DispatchHistoryRow';

let view: TestRenderer.ReactTestRenderer | undefined;
const entry: DispatchHistoryEntry = {
  eventId: 'with-reply',
  taskName: 'Chi tiêu',
  destination: 'Make',
  timestamp: '2026-11-04T10:00:00.000Z',
  processingState: 'completed',
  httpStatus: 200,
  reply: 'Đã ghi 50.000 đ vào sổ chi tiêu.',
  followUps: ['Xem sổ', 'Thêm khoản'],
};

async function render(value: DispatchHistoryEntry, expanded = true) {
  await act(async () => {
    view = TestRenderer.create(<DispatchHistoryRow entry={value} expanded={expanded} onToggle={jest.fn()} />);
  });
  return view!;
}
const texts = () =>
  view!.root.findAllByType(Text).map(node => React.Children.toArray(node.props.children).join(''));

beforeEach(async () => {
  await AsyncStorage.clear();
  await useAppStore.persist.rehydrate();
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', reduceMotion: true });
  await i18n.changeLanguage('vi');
});
afterEach(async () => {
  if (view) await act(async () => view!.unmount());
  view = undefined;
});

test('the details show the reply as selectable text with its short answers', async () => {
  const rendered = await render(entry);
  expect(rendered.root.findAll(node => node.props.testID === 'history-reply-with-reply').length).toBeGreaterThan(0);
  expect(texts()).toEqual(expect.arrayContaining([i18n.t('evesense.feedback.replyTitle'), entry.reply, 'Xem sổ', 'Thêm khoản']));
  const reply = rendered.root.findAllByType(Text).find(node => node.props.children === entry.reply)!;
  expect(reply.props.selectable).toBe(true);
});

test('an entry without a reply, or a collapsed row, shows no reply section', async () => {
  const plain: DispatchHistoryEntry = { ...entry, reply: undefined, followUps: undefined };
  let rendered = await render(plain);
  expect(rendered.root.findAll(node => node.props.testID === 'history-reply-with-reply')).toHaveLength(0);
  await act(async () => view!.unmount());
  rendered = await render(entry, false);
  expect(texts()).not.toContain(entry.reply);
});

test('the reply section is titled in English too', async () => {
  await i18n.changeLanguage('en');
  await render(entry);
  expect(texts()).toContain('Reply');
});
