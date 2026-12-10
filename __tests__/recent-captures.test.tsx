import React from 'react';
import { Image, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { useAppStore } from '@/hooks/useAppStore';
import i18n from '@/i18n';
import { RecentCaptures } from '@/screens/EveSenseHome/components/RecentCaptures';
import type { QueuedOfflineEvent } from '@/services/evesense';

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60000).toISOString();

const events: QueuedOfflineEvent[] = [
  {
    id: 'photo',
    taskId: 'task-1',
    taskName: 'Hóa đơn / chi tiêu',
    templateId: 'expense',
    payload: { imageUri: 'file:///receipt.jpg' } as QueuedOfflineEvent['payload'],
    queuedAt: minutesAgo(5),
    retryCount: 0,
    status: 'pending',
    localResult: { localOnly: true },
  },
  {
    id: 'note',
    taskId: 'task-2',
    taskName: 'Ghi nhớ đồ',
    templateId: 'not-a-template',
    payload: { note: 'Chìa khóa ở ngăn kéo' } as QueuedOfflineEvent['payload'],
    queuedAt: minutesAgo(0),
    retryCount: 0,
    status: 'pending',
  },
];

let view: TestRenderer.ReactTestRenderer;
const text = () => JSON.stringify(view.toJSON());
/** Only what is drawn on screen (accessibility labels excluded). */
const visibleText = () =>
  view.root
    .findAllByType(Text)
    .map(node => React.Children.toArray(node.props.children).join(''))
    .join(' | ');

beforeEach(async () => {
  useAppStore.setState({ themeMode: 'dark', themeStyle: 'apple-glass', reduceMotion: true });
  await i18n.changeLanguage('vi');
});
afterEach(async () => {
  if (view) await act(async () => view.unmount());
});

test('shows photo thumbnails, note tiles with a fallback icon, and relative age', async () => {
  const onOpen = jest.fn();
  await act(async () => {
    view = TestRenderer.create(<RecentCaptures events={events} onOpen={onOpen} />);
  });
  const photos = view.root.findAllByType(Image);
  expect(photos).toHaveLength(1);
  expect(photos[0].props.source).toEqual({ uri: 'file:///receipt.jpg' });
  expect(text()).toContain('Chìa khóa ở ngăn kéo');
  expect(text()).toContain(i18n.t('evesense.home.minutesAgo', { count: 5 }));
  expect(text()).toContain(i18n.t('evesense.home.justNow'));

  const tile = view.root.findAll(
    node => node.props.testID === 'recent-capture-photo' && typeof node.props.onPress === 'function',
  )[0];
  expect(tile.props.accessibilityLabel).toContain(i18n.t('evesense.router.savedLocally'));
  await act(async () => tile.props.onPress());
  expect(onOpen).toHaveBeenCalledTimes(1);
});

test('strip variant keeps tiles compact and moves the age into the accessibility label', async () => {
  await act(async () => {
    view = TestRenderer.create(
      <RecentCaptures variant="strip" events={events} onOpen={jest.fn()} />,
    );
  });
  expect(visibleText()).not.toContain('Chìa khóa ở ngăn kéo');
  expect(visibleText()).not.toContain(i18n.t('evesense.home.justNow'));
  const note = view.root.findAll(
    node => node.props.testID === 'recent-capture-note' && typeof node.props.onPress === 'function',
  )[0];
  expect(note.props.accessibilityLabel).toContain('Chìa khóa ở ngăn kéo');
  expect(note.props.accessibilityLabel).toContain(i18n.t('evesense.home.justNow'));
});
