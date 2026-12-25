import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { ActivityScreen } from '@/screens/Activity/ActivityScreen';
import { LocalQueuePanel } from '@/screens/Activity/components/LocalQueuePanel';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { hitlStore, offlineQueue } from '@/services/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { ActivityScreenProps } from '@/navigation/types';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return {
    ...actual,
    useFocusEffect: (callback: () => void) => {
      useEffect(() => callback(), [callback]);
    },
  };
});
jest.mock('@/screens/EveSenseHome/components/DispatchHistoryPanel', () => ({
  DispatchHistoryPanel: function MockDispatchHistoryPanel() {
    return null;
  },
}));
jest.mock('@/screens/EveSenseHome/components/EvidenceArchivePanel/EvidenceArchivePanel', () => ({
  EvidenceArchivePanel: function MockEvidenceArchivePanel() {
    return null;
  },
}));
jest.mock('@/screens/EveSenseHome/components/HitlSheet', () => ({
  HitlSheet: function MockHitlSheet() {
    return null;
  },
}));
jest.mock('@/screens/Activity/components/LocalQueuePanel', () => ({
  LocalQueuePanel: function MockLocalQueuePanel() {
    return null;
  },
}));

let view: TestRenderer.ReactTestRenderer | undefined;
let getQueue: jest.SpyInstance;

const flush = async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
};
const root = () => view!.root;
const render = async () => {
  const props = { navigation: { navigate: jest.fn() }, route: { key: 'Activity', name: 'Activity' } } as unknown as ActivityScreenProps;
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, right: 0, bottom: 0, left: 0 } }}>
        <ActivityScreen {...props} />
      </SafeAreaProvider>,
    );
    await flush();
  });
};
const openDevice = async () => {
  const segments = root().findAll(
    node => Array.isArray(node.props.options) && typeof node.props.onChange === 'function' && node.props.fullWidth === true,
    { deep: false },
  )[0];
  await act(async () => {
    segments.props.onChange('device');
    await flush();
  });
};
const retry = () => root().findAllByType(TextLinkButton).find(node => node.props.testID === 'device-read-retry');

beforeAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  jest.spyOn(dispatchHistory, 'read').mockResolvedValue([]);
  jest.spyOn(hitlStore, 'pending').mockResolvedValue([]);
  getQueue = jest.spyOn(offlineQueue, 'getQueue');
});
afterEach(async () => {
  await act(async () => {
    view?.unmount();
  });
  view = undefined;
  jest.restoreAllMocks();
});

describe('On device tab read error', () => {
  it('offers a retry that reads the phone again and shows the list once it works', async () => {
    getQueue.mockRejectedValue(new Error('disk'));
    await render();
    await openDevice();
    expect(root().findAll(node => node.props.testID === 'device-read-error').length).toBeGreaterThan(0);
    const button = retry();
    expect(button).toBeDefined();
    expect(button!.props.title).toBe(i18n.t('common.retry'));
    expect(root().findAllByType(LocalQueuePanel)).toHaveLength(0);

    const calls = getQueue.mock.calls.length;
    getQueue.mockResolvedValue([] as QueuedOfflineEvent[]);
    await act(async () => {
      button!.props.onPress();
      await flush();
    });
    expect(getQueue.mock.calls.length).toBe(calls + 1);
    expect(retry()).toBeUndefined();
    expect(root().findAllByType(LocalQueuePanel)).toHaveLength(1);
  });
});
