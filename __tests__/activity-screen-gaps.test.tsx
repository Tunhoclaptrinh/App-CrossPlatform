import React from 'react';
import { DeviceEventEmitter } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import i18n from '@/i18n';
import { Spacing } from '@/constants';
import { useAppStore } from '@/hooks/useAppStore';
import { ActivityScreen } from '@/screens/Activity/ActivityScreen';
import { DispatchHistoryPanel } from '@/screens/EveSenseHome/components/DispatchHistoryPanel';
import { EvidenceArchivePanel } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/EvidenceArchivePanel';
import { HitlSheet } from '@/screens/EveSenseHome/components/HitlSheet';
import { LocalQueuePanel } from '@/screens/Activity/components/LocalQueuePanel';
import { hitlStore, offlineQueue, OUTBOX_CHANGED_EVENT, HITL_CHANGED_EVENT } from '@/services/evesense';
import type { HitlRecord, QueuedOfflineEvent } from '@/services/evesense';
import { dispatchHistory, HISTORY_CHANGED_EVENT } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import type { ActivityScreenProps } from '@/navigation/types';

jest.mock('@react-navigation/native', () => {
  const actual = jest.requireActual('@react-navigation/native');
  const { useEffect } = jest.requireActual('react');
  return {
    ...actual,
    useFocusEffect: (callback: () => void) => {
      mockRegisterFocus(callback);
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

let mockFocus: (() => void) | undefined;
function mockRegisterFocus(callback: () => void) {
  mockFocus = callback;
}

type Segment = 'sent' | 'archive' | 'device';
interface HeaderAction {
  id: string;
  disabled: boolean;
  accessibilityLabel: string;
  onPress: () => void;
}

const DAY = 24 * 60 * 60 * 1000;
const entry = (id: string, destination: string, ageMs: number): DispatchHistoryEntry => ({
  eventId: id,
  taskName: `Task ${id}`,
  destination,
  timestamp: new Date(Date.now() - ageMs).toISOString(),
  processingState: destination === 'device' ? 'local' : 'completed',
});
const queued = (id: string): QueuedOfflineEvent =>
  ({ id, taskId: 't', taskName: `Queued ${id}`, templateId: 'tpl', payload: {}, queuedAt: new Date().toISOString(), retryCount: 0, status: 'pending' }) as unknown as QueuedOfflineEvent;
const hitl = (eventId: string, status: HitlRecord['status']): HitlRecord => ({
  eventId,
  connectionId: 'c1',
  taskName: `Workflow ${eventId}`,
  receivedAt: new Date().toISOString(),
  status,
  request: { action: 'confirm', title: `Approve ${eventId}?`, summary: [], options: [], callbackUrl: 'https://example.test/cb', timeoutSeconds: 15 },
});

let view: TestRenderer.ReactTestRenderer | undefined;
const navigate = jest.fn();
let readHistory: jest.SpyInstance;
let clearHistory: jest.SpyInstance;
let getQueue: jest.SpyInstance;
let pendingHitl: jest.SpyInstance;
const initialStore = useAppStore.getState();

const flush = async () => {
  for (let i = 0; i < 10; i += 1) await Promise.resolve();
};
const render = async () => {
  const props = { navigation: { navigate }, route: { key: 'Activity', name: 'Activity' } } as unknown as ActivityScreenProps;
  await act(async () => {
    view = TestRenderer.create(
      <SafeAreaProvider initialMetrics={{ frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 24, right: 0, bottom: 0, left: 0 } }}>
        <ActivityScreen {...props} />
      </SafeAreaProvider>,
    );
    await flush();
  });
};
const root = () => view!.root;
const header = () => root().findAll(node => node.props.header?.title === i18n.t('evesense.activity.title'), { deep: false })[0].props.header;
const actions = (): HeaderAction[] | undefined => header().rightActions;
const action = (id: string) => actions()!.find(item => item.id === id)!;
const segments = () =>
  root().findAll(node => Array.isArray(node.props.options) && typeof node.props.onChange === 'function' && node.props.fullWidth === true, { deep: false })[0];
const badge = (value: Segment) => segments().props.options.find((option: { value: Segment }) => option.value === value).badge;
const choose = async (value: Segment) => {
  await act(async () => {
    segments().props.onChange(value);
    await flush();
  });
};
const byTestId = (id: string) => root().findAll(node => node.props.testID === id, { deep: false });
const dialog = () => root().findAll(node => node.props.confirmText === i18n.t('evesense.delivery.clearHistory') && 'visible' in node.props, { deep: false })[0];
const history = () => root().findByType(DispatchHistoryPanel);
const emit = async (event: string) => {
  await act(async () => {
    DeviceEventEmitter.emit(event);
    await flush();
  });
};
const press = async (handler: () => unknown) => {
  await act(async () => {
    await handler();
    await flush();
  });
};

beforeAll(async () => {
  await i18n.changeLanguage('en');
});

beforeEach(() => {
  jest.clearAllMocks();
  mockFocus = undefined;
  useAppStore.setState({ evidenceArchiveEntries: [] });
  readHistory = jest.spyOn(dispatchHistory, 'read').mockResolvedValue([]);
  clearHistory = jest.spyOn(dispatchHistory, 'clear').mockResolvedValue(undefined);
  getQueue = jest.spyOn(offlineQueue, 'getQueue').mockResolvedValue([]);
  pendingHitl = jest.spyOn(hitlStore, 'pending').mockResolvedValue([]);
});

afterEach(async () => {
  await act(async () => view?.unmount());
  view = undefined;
  jest.restoreAllMocks();
  useAppStore.setState({ evidenceArchiveEntries: initialStore.evidenceArchiveEntries });
});

describe('counts on the segment badges', () => {
  it('counts every journal entry but only this week\'s cloud sends in the summary', async () => {
    readHistory.mockResolvedValue([
      entry('a', 'Team A', 1000),
      entry('b', 'Team B', 2 * DAY),
      entry('c', 'device', 1000),
      entry('d', 'Team A', 8 * DAY),
    ]);
    await render();
    expect(badge('sent')).toBe(4);
    expect(byTestId('activity-banner')[0].props.title).toBe(i18n.t('evesense.activity.weekTitle', { count: 2 }));
    expect(byTestId('activity-banner')[0].props.subtitle).toBe(i18n.t('evesense.activity.weekSubtitle'));
  });

  it('falls back to zero when the journal cannot be read', async () => {
    readHistory.mockRejectedValue(new Error('corrupt'));
    await render();
    expect(badge('sent')).toBeUndefined();
    expect(byTestId('activity-banner')[0].props.title).toBe(i18n.t('evesense.activity.weekTitle', { count: 0 }));
    expect(actions()!.map(item => item.id)).toEqual(['history-refresh']);
    expect(action('history-refresh').disabled).toBe(false);
  });

  it('shows the device badge from the local queue and hands the events to the panel', async () => {
    const events = [queued('1'), queued('2'), queued('3')];
    getQueue.mockResolvedValue(events);
    await render();
    expect(badge('device')).toBe(3);
    await choose('device');
    expect(root().findByType(LocalQueuePanel).props.events).toEqual(events);
    expect(byTestId('activity-banner')[0].props.title).toBe(i18n.t('evesense.activity.deviceStatTitle', { count: 3 }));
    expect(byTestId('activity-banner')[0].props.subtitle).toBe(i18n.t('evesense.activity.deviceStatSubtitle'));
  });

  it('says nothing is waiting on an empty device tab instead of a send count', async () => {
    readHistory.mockResolvedValue([entry('a', 'Team', Date.now())]);
    await render();
    await choose('device');
    expect(byTestId('activity-banner')[0].props.title).toBe(i18n.t('evesense.activity.deviceStatTitle', { count: 0 }));
    expect(byTestId('activity-banner')[0].props.subtitle).toBe(i18n.t('evesense.activity.deviceStatSubtitleEmpty'));
    expect(JSON.stringify(byTestId('activity-banner')[0].props)).not.toContain(i18n.t('evesense.activity.weekSubtitle'));
  });

  it('shows the archive badge from the store', async () => {
    useAppStore.setState({ evidenceArchiveEntries: [{ id: 'x' }, { id: 'y' }] as never });
    await render();
    expect(badge('archive')).toBe(2);
    await choose('archive');
    expect(byTestId('activity-banner')[0].props.title).toBe(i18n.t('evesense.activity.archiveStatTitle', { count: 2 }));
  });

  it('hides empty badges', async () => {
    await render();
    expect(badge('sent')).toBeUndefined();
    expect(badge('archive')).toBeUndefined();
    expect(badge('device')).toBeUndefined();
  });
});

describe('device segment', () => {
  it('shows a storage error instead of the list when the queue cannot be read', async () => {
    getQueue.mockRejectedValue(new Error('disk'));
    await render();
    await choose('device');
    const alert = root().findAll(node => node.props.accessibilityRole === 'alert', { deep: false });
    expect(alert.length).toBeGreaterThan(0);
    expect(React.Children.toArray(alert[0].props.children).join('')).toBe(i18n.t('evesense.storageError'));
    expect(root().findAllByType(LocalQueuePanel)).toHaveLength(0);
  });

  it('recovers from a storage error when the outbox changes', async () => {
    getQueue.mockRejectedValueOnce(new Error('disk'));
    await render();
    await choose('device');
    expect(root().findAllByType(LocalQueuePanel)).toHaveLength(0);
    getQueue.mockResolvedValue([queued('1')]);
    await emit(OUTBOX_CHANGED_EVENT);
    expect(root().findByType(LocalQueuePanel).props.events).toHaveLength(1);
    expect(badge('device')).toBe(1);
  });

  it('re-reads the queue and the journal after a local change', async () => {
    await render();
    await choose('device');
    const before = getQueue.mock.calls.length;
    getQueue.mockResolvedValue([queued('9')]);
    await press(() => root().findByType(LocalQueuePanel).props.onChanged());
    expect(getQueue.mock.calls.length).toBe(before + 1);
    expect(readHistory).toHaveBeenCalledTimes(2);
    expect(badge('device')).toBe(1);
  });

  it('opens connection settings from the queue panel', async () => {
    await render();
    await choose('device');
    act(() => {
      root().findByType(LocalQueuePanel).props.onAddConnection();
    });
    expect(navigate).toHaveBeenCalledWith('AdvancedSettings');
  });

  it('passes the search query and clears it on request', async () => {
    await render();
    await choose('device');
    act(() => {
      header().onSearchToggle(true);
      header().onSearchChange('queued');
    });
    expect(root().findByType(LocalQueuePanel).props.query).toBe('queued');
    act(() => {
      root().findByType(LocalQueuePanel).props.onClearQuery();
    });
    expect(root().findByType(LocalQueuePanel).props.query).toBe('');
  });
});

describe('archive segment', () => {
  it('renders the archive panel with a banner but no sent-only actions', async () => {
    readHistory.mockResolvedValue([entry('a', 'Team', 1000)]);
    await render();
    await choose('archive');
    expect(root().findAllByType(EvidenceArchivePanel)).toHaveLength(1);
    expect(root().findAllByType(DispatchHistoryPanel)).toHaveLength(0);
    // The archive banner counts records, not sends (one send in history, zero records).
    expect(byTestId('activity-banner')[0].props.title).toBe(i18n.t('evesense.activity.archiveStatTitle', { count: 0 }));
    expect(byTestId('activity-banner')[0].props.subtitle).toBe(i18n.t('evesense.activity.archiveStatSubtitle'));
    expect(byTestId('activity-banner')[0].props.subtitle).not.toBe(i18n.t('evesense.activity.weekSubtitle'));
    expect(actions()).toBeUndefined();
  });

  it('opens the template library', async () => {
    await render();
    await choose('archive');
    act(() => {
      root().findByType(EvidenceArchivePanel).props.onOpenTemplates();
    });
    expect(navigate).toHaveBeenCalledWith('TemplateLibrary');
  });

  it('scrolls the archive search into view above the keyboard', async () => {
    await render();
    await choose('archive');
    const scroll = {
      measureInWindow: jest.fn((callback: (x: number, y: number) => void) => callback(0, 120)),
      scrollResponderScrollNativeHandleToKeyboard: jest.fn(),
    };
    const layout = root().findAll(node => node.props.scrollRef && node.props.surface === 'theme', { deep: false })[0];
    layout.props.scrollRef.current = scroll;
    const target = { id: 'search-box' };
    act(() => {
      root().findByType(EvidenceArchivePanel).props.onRevealSearch(target);
    });
    expect(scroll.measureInWindow).toHaveBeenCalledTimes(1);
    expect(scroll.scrollResponderScrollNativeHandleToKeyboard).toHaveBeenCalledWith(target, 120 + Spacing.lg, true);
  });

  it('does nothing when there is no scroll view to reveal in', async () => {
    await render();
    await choose('archive');
    const layout = root().findAll(node => node.props.scrollRef && node.props.surface === 'theme', { deep: false })[0];
    layout.props.scrollRef.current = null;
    expect(() =>
      act(() => {
        root().findByType(EvidenceArchivePanel).props.onRevealSearch({});
      }),
    ).not.toThrow();
  });

  it('clears the archive query from the panel', async () => {
    await render();
    await choose('archive');
    act(() => {
      header().onSearchToggle(true);
      header().onSearchChange('receipt');
    });
    expect(root().findByType(EvidenceArchivePanel).props.query).toBe('receipt');
    act(() => {
      root().findByType(EvidenceArchivePanel).props.onClearQuery();
    });
    expect(root().findByType(EvidenceArchivePanel).props.query).toBe('');
  });
});

describe('search in the header', () => {
  it('passes the query to the history panel and clears it when search closes', async () => {
    await render();
    act(() => {
      header().onSearchToggle(true);
    });
    expect(header().isSearching).toBe(true);
    act(() => {
      header().onSearchChange('invoice');
    });
    expect(header().searchValue).toBe('invoice');
    expect(history().props.query).toBe('invoice');
    act(() => {
      header().onSearchToggle(false);
    });
    expect(header().isSearching).toBe(false);
    expect(history().props.query).toBe('');
  });

  it('the history panel can clear the query', async () => {
    await render();
    act(() => {
      header().onSearchToggle(true);
      header().onSearchChange('abc');
    });
    act(() => {
      history().props.onClearQuery();
    });
    expect(history().props.query).toBe('');
    expect(header().isSearching).toBe(true);
  });

  it('switching segments closes search and resets the query', async () => {
    await render();
    act(() => {
      header().onSearchToggle(true);
      header().onSearchChange('abc');
    });
    await choose('archive');
    expect(header().isSearching).toBe(false);
    expect(header().searchValue).toBe('');
    expect(root().findByType(EvidenceArchivePanel).props.query).toBe('');
  });

  it.each([
    ['sent', 'evesense.delivery.searchPlaceholder'],
    ['archive', 'evesense.archive.searchPlaceholder'],
    ['device', 'evesense.queue.searchPlaceholder'],
  ] as const)('uses the %s placeholder', async (value, key) => {
    await render();
    await choose(value);
    expect(header().searchPlaceholder).toBe(i18n.t(key));
    expect(header().searchable).toBe(true);
  });
});

describe('sent header actions', () => {
  it('disables refresh while the journal is loading', async () => {
    let finish!: (value: DispatchHistoryEntry[]) => void;
    readHistory.mockReturnValueOnce(new Promise(resolve => (finish = resolve)));
    await render();
    expect(action('history-refresh').disabled).toBe(true);
    await act(async () => {
      finish([entry('a', 'Team', 1000)]);
      await flush();
    });
    expect(action('history-refresh').disabled).toBe(false);
    expect(action('history-clear').disabled).toBe(false);
    expect(action('history-clear').accessibilityLabel).toBe(i18n.t('evesense.delivery.clearHistory'));
  });

  it('refresh re-reads both stores and tells the panel to reload', async () => {
    await render();
    const key = history().props.refreshKey;
    readHistory.mockResolvedValue([entry('a', 'Team', 1000)]);
    await press(() => action('history-refresh').onPress());
    expect(readHistory).toHaveBeenCalledTimes(2);
    expect(getQueue).toHaveBeenCalledTimes(2);
    expect(history().props.refreshKey).toBe(key + 1);
    expect(badge('sent')).toBe(1);
  });

  it('cancelling the clear dialog keeps the history', async () => {
    readHistory.mockResolvedValue([entry('a', 'Team', 1000)]);
    await render();
    expect(dialog().props.visible).toBe(false);
    act(() => action('history-clear').onPress());
    expect(dialog().props.visible).toBe(true);
    expect(dialog().props.title).toBe(i18n.t('evesense.delivery.clearHistoryTitle'));
    expect(dialog().props.destructive).toBe(true);
    act(() => dialog().props.onCancel());
    expect(dialog().props.visible).toBe(false);
    expect(clearHistory).not.toHaveBeenCalled();
  });

  it('confirming clears the journal, re-reads and drops the clear action', async () => {
    readHistory.mockResolvedValueOnce([entry('a', 'Team', 1000)]);
    await render();
    const key = history().props.refreshKey;
    act(() => action('history-clear').onPress());
    await press(() => dialog().props.onConfirm());
    expect(clearHistory).toHaveBeenCalledTimes(1);
    expect(dialog().props.visible).toBe(false);
    expect(badge('sent')).toBeUndefined();
    expect(actions()!.map(item => item.id)).toEqual(['history-refresh']);
    expect(history().props.refreshKey).toBe(key + 1);
  });

  it('still re-reads when clearing fails', async () => {
    readHistory.mockResolvedValue([entry('a', 'Team', 1000)]);
    clearHistory.mockRejectedValue(new Error('locked'));
    await render();
    act(() => action('history-clear').onPress());
    await press(() => dialog().props.onConfirm());
    expect(readHistory).toHaveBeenCalledTimes(2);
    expect(badge('sent')).toBe(1);
  });
});

describe('workflows awaiting a choice', () => {
  const records = [hitl('e1', 'awaiting'), hitl('e2', 'failed')];

  it('lists pending requests with task and status', async () => {
    pendingHitl.mockResolvedValue(records);
    await render();
    const group = root().findAll(node => node.props.title === i18n.t('evesense.hitl.pendingTitle'), { deep: false })[0];
    expect(group.props.footer).toBe(i18n.t('evesense.hitl.pendingHint'));
    const first = byTestId('hitl-pending-e1')[0];
    const second = byTestId('hitl-pending-e2')[0];
    expect(first.props.title).toBe('Approve e1?');
    expect(first.props.subtitle).toBe(`Workflow e1 · ${i18n.t('evesense.hitl.status.awaiting')}`);
    expect(second.props.subtitle).toBe(`Workflow e2 · ${i18n.t('evesense.hitl.status.failed')}`);
    expect(first.props.showDivider).toBe(true);
    expect(second.props.showDivider).toBe(false);
  });

  it('opens the sheet for a tapped request and closes it again', async () => {
    pendingHitl.mockResolvedValue(records);
    await render();
    expect(root().findByType(HitlSheet).props.record).toBeNull();
    act(() => byTestId('hitl-pending-e2')[0].props.onPress());
    expect(root().findByType(HitlSheet).props.record).toEqual(records[1]);
    act(() => root().findByType(HitlSheet).props.onClose());
    expect(root().findByType(HitlSheet).props.record).toBeNull();
  });

  it('hides the list when the store cannot be read', async () => {
    pendingHitl.mockRejectedValue(new Error('broken'));
    await render();
    expect(byTestId('hitl-pending-e1')).toHaveLength(0);
    expect(root().findAll(node => node.props.title === i18n.t('evesense.hitl.pendingTitle'), { deep: false })).toHaveLength(0);
  });

  it('only shows the list on the sent segment', async () => {
    pendingHitl.mockResolvedValue(records);
    await render();
    await choose('archive');
    expect(byTestId('hitl-pending-e1')).toHaveLength(0);
  });

  it('refreshes when a request changes', async () => {
    await render();
    expect(byTestId('hitl-pending-e1')).toHaveLength(0);
    pendingHitl.mockResolvedValue([records[0]]);
    await emit(HITL_CHANGED_EVENT);
    expect(byTestId('hitl-pending-e1')).toHaveLength(1);
  });
});

describe('live updates', () => {
  it('a journal change re-reads and reloads the history panel', async () => {
    await render();
    const key = history().props.refreshKey;
    readHistory.mockResolvedValue([entry('a', 'Team', 1000), entry('b', 'Team', 1000)]);
    await emit(HISTORY_CHANGED_EVENT);
    expect(badge('sent')).toBe(2);
    expect(history().props.refreshKey).toBe(key + 1);
  });

  it('focusing the screen again re-reads and reloads', async () => {
    await render();
    const key = history().props.refreshKey;
    await act(async () => {
      mockFocus!();
      await flush();
    });
    expect(getQueue).toHaveBeenCalledTimes(2);
    expect(history().props.refreshKey).toBe(key + 1);
  });

  it('stops listening after unmount', async () => {
    await render();
    await act(async () => view!.unmount());
    view = undefined;
    const reads = readHistory.mock.calls.length;
    const hitlReads = pendingHitl.mock.calls.length;
    DeviceEventEmitter.emit(OUTBOX_CHANGED_EVENT);
    DeviceEventEmitter.emit(HISTORY_CHANGED_EVENT);
    DeviceEventEmitter.emit(HITL_CHANGED_EVENT);
    await flush();
    expect(readHistory.mock.calls.length).toBe(reads);
    expect(pendingHitl.mock.calls.length).toBe(hitlReads);
  });
});
