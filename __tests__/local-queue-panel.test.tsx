import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { LocalQueuePanel } from '@/screens/Activity/components/LocalQueuePanel';
import type { QueuedOfflineEvent } from '@/services/evesense/offlineQueue';
import { MAX_AUTO_ATTEMPTS } from '@/services/evesense/dispatcher';
import type { AutomationConnection, QuickTask } from '@/types/evesense';

const mockResendOne = jest.fn();
const mockResendAll = jest.fn();
const mockRemove = jest.fn();
jest.mock('@/services/evesense', () => ({
  ...jest.requireActual('@/services/evesense'),
  resendQueuedEvent: (...args: unknown[]) => mockResendOne(...args),
  resendAllQueued: (...args: unknown[]) => mockResendAll(...args),
  offlineQueue: { ...jest.requireActual('@/services/evesense').offlineQueue, remove: (id: string) => mockRemove(id) },
}));
const mockCancelReminder = jest.fn(async (_id: string) => undefined);
jest.mock('@/services/device/reminders', () => ({
  remindersSupported: () => false,
  getReminders: async () => [],
  cancelReminder: (id: string) => mockCancelReminder(id),
}));
// The detail sheet has its own tests; here it only needs to expose its callbacks.
jest.mock('@/screens/Activity/components/LocalItemDetail', () => ({
  LocalItemDetail: (props: { item: unknown }) => {
    const { View } = require('react-native');
    return props.item ? <View testID="local-item-detail" {...props} /> : null;
  },
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const NOW = new Date().toISOString();
const task: QuickTask = { id: 'task', name: 'Expenses', templateId: 'expense' } as QuickTask;
const make: AutomationConnection = { id: 'make', name: 'My Make', provider: 'make', webhookUrl: 'https://hook.eu1.make.com/x', createdAt: NOW, updatedAt: NOW };

const event = (id: string, overrides: Partial<QueuedOfflineEvent> = {}, payload: Record<string, unknown> = {}): QueuedOfflineEvent => ({
  id,
  taskId: 'task',
  taskName: 'Expenses',
  templateId: 'expense',
  payload: { eventId: id, note: `Note ${id}`, transcript: `Note ${id}`, inferredIntent: 'expense', ...payload } as never,
  queuedAt: NOW,
  retryCount: 0,
  status: 'pending',
  ...overrides,
});

let view: TestRenderer.ReactTestRenderer;
const props = { onChanged: jest.fn(async () => undefined), onAddConnection: jest.fn(), onClearQuery: jest.fn() };
const render = (events: QueuedOfflineEvent[], extra: { query?: string; connections?: AutomationConnection[] } = {}) => {
  useAppStore.setState({ quickTasks: [task], connections: extra.connections ?? [make] });
  act(() => {
    view = TestRenderer.create(<LocalQueuePanel events={events} query={extra.query} {...props} />);
  });
};
const rerender = (events: QueuedOfflineEvent[]) =>
  act(() => {
    view.update(<LocalQueuePanel events={events} {...props} />);
  });
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
  jest.restoreAllMocks();
});
beforeEach(async () => {
  await i18n.changeLanguage('en');
  jest.spyOn(haptics, 'success').mockImplementation(() => undefined);
});

const node = (testID: string) => view.root.findAll(item => item.props.testID === testID && (item.props.onPress || item.props.subtitle !== undefined))[0];
const has = (testID: string) => view.root.findAll(item => item.props.testID === testID).length > 0;
const texts = () => view.root.findAllByType(Text).map(item => ([] as unknown[]).concat(item.props.children).join(''));
const subtitle = (id: string) => node(`local-event-${id}`).props.subtitle as string;
const press = async (testID: string) => {
  await act(async () => {
    await node(testID).props.onPress();
  });
};
const message = () => view.root.findAll(item => item.props.testID === 'local-queue-message' && typeof item.props.children === 'string')[0]?.props.children;

describe('LocalQueuePanel', () => {
  describe('empty', () => {
    it('explains that nothing is waiting', () => {
      render([]);
      expect(has('device-empty')).toBe(true);
      expect(texts()).toContain(t('evesense.activity.deviceEmptyTitle'));
    });

    it('keeps the last message after the final item leaves', async () => {
      mockResendAll.mockResolvedValue({ sent: 1, failed: 0, skipped: 0, noConnection: 0 });
      render([event('a')]);
      await press('resend-all-local');
      rerender([]);
      expect(has('device-empty')).toBe(true);
      expect(message()).toBe(t('evesense.queue.summary', { sent: 1, failed: 0, skipped: 0, noConnection: 0 }));
    });
  });

  describe('header', () => {
    it('counts waiting items', () => {
      render([event('a'), event('b')]);
      expect(texts()).toContain(t('evesense.queue.pendingCount', { count: 2 }));
    });

    it('offers to add a connection when there is no cloud', async () => {
      render([event('a')], { connections: [] });
      expect(has('resend-all-local')).toBe(false);
      expect(texts()).toContain(t('evesense.queue.noConnectionHint'));
      await press('queue-add-connection');
      expect(props.onAddConnection).toHaveBeenCalled();
    });

    it('ignores on-device connections when looking for a cloud', () => {
      render([event('a')], { connections: [{ ...make, id: 'dev', provider: 'device' }] });
      expect(has('queue-add-connection')).toBe(true);
    });
  });

  describe('status line', () => {
    it.each([
      [{ status: 'syncing' as const }, () => t('evesense.queue.syncing')],
      [{ status: 'failed' as const, lastHttpStatus: 503 }, () => t('evesense.queue.failedHttp', { status: 503 })],
      [{ status: 'failed' as const, retryCount: 3 }, () => t('evesense.queue.failedTimes', { count: 3 })],
      [{}, () => t('evesense.router.queuedLocally')],
    ])('shows %j', (overrides, expected) => {
      render([event('a', overrides)]);
      expect(subtitle('a')).toContain(expected());
    });

    it('adds the attempt count to an HTTP failure', () => {
      render([event('a', { status: 'failed', lastHttpStatus: 500, retryCount: 2 })]);
      expect(subtitle('a')).toContain(t('evesense.queue.failedHttp', { status: 500 }));
      expect(subtitle('a')).toContain(t('evesense.queue.failedTimes', { count: 2 }));
    });

    it('hides the default on-device state', () => {
      render([event('a', { localResult: { localOnly: true } })]);
      expect(subtitle('a')).not.toContain(t('evesense.router.savedLocally'));
    });

    it('shows the next automatic retry', () => {
      const at = new Date(2026, 11, 20, 14, 5).toISOString();
      render([event('a', { nextAttemptAt: at, autoAttempts: 1, retryCount: 1 })]);
      expect(subtitle('a')).toContain(
        t('evesense.queue.autoRetry', {
          time: new Date(at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
          attempt: 2,
          max: MAX_AUTO_ATTEMPTS,
        }),
      );
    });

    it.each([
      [{ scheduledAt: '2026-12-21T08:00:00Z' }, 'evesense.queue.scheduledAt'],
      [{ wifiOnly: true }, 'evesense.queue.waitingWifi'],
    ])('describes a send the user planned (%j)', (data, key) => {
      const at = new Date(2026, 11, 21, 8, 0).toISOString();
      render([event('a', { nextAttemptAt: at }, { data })]);
      const time = new Date(at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
      expect(subtitle('a')).toContain(t(key, { time }));
    });
  });

  describe('sending', () => {
    it('sends everything and reports a summary', async () => {
      const summary = { sent: 2, failed: 1, skipped: 0, noConnection: 0 };
      mockResendAll.mockResolvedValue(summary);
      const events = [event('a'), event('b'), event('c')];
      render(events);
      await press('resend-all-local');
      expect(mockResendAll).toHaveBeenCalledWith(events, [task], [make]);
      expect(haptics.success).toHaveBeenCalled();
      expect(message()).toBe(t('evesense.queue.summary', summary));
      expect(props.onChanged).toHaveBeenCalled();
    });

    it('stays quiet when nothing went out', async () => {
      mockResendAll.mockResolvedValue({ sent: 0, failed: 2, skipped: 0, noConnection: 0 });
      render([event('a')]);
      await press('resend-all-local');
      expect(haptics.success).not.toHaveBeenCalled();
    });

    it('reports a storage problem', async () => {
      mockResendAll.mockRejectedValue(new Error('disk'));
      render([event('a')]);
      await press('resend-all-local');
      expect(message()).toBe(t('evesense.storageError'));
      expect(props.onChanged).toHaveBeenCalled();
    });

    it('locks the list while sending', async () => {
      let finish!: (value: unknown) => void;
      mockResendAll.mockReturnValue(new Promise(resolve => (finish = resolve)));
      render([event('a')]);
      let pending!: Promise<void>;
      act(() => {
        pending = node('resend-all-local').props.onPress();
      });
      expect(node('local-event-a').props.disabled).toBe(true);
      expect(node('resend-all-local').props.disabled).toBe(true);
      await act(async () => {
        finish({ sent: 0, failed: 0, skipped: 0, noConnection: 0 });
        await pending;
      });
      expect(node('local-event-a').props.disabled).toBe(false);
    });

    describe('one item from its detail', () => {
      const open = async (item: QueuedOfflineEvent) => {
        render([item]);
        await press(`local-event-${item.id}`);
        return view.root.findAll(entry => entry.props.testID === 'local-item-detail' && entry.props.onResend)[0];
      };
      const resend = async (detail: TestRenderer.ReactTestInstance, item: QueuedOfflineEvent) => {
        await act(async () => {
          await detail.props.onResend(item);
        });
      };

      it('opens the detail with the item status', async () => {
        const item = event('a', { status: 'failed', lastHttpStatus: 404 });
        const detail = await open(item);
        expect(detail.props.item).toBe(item);
        expect(detail.props.status).toBe(t('evesense.queue.failedHttp', { status: 404 }));
        expect(detail.props.cloudName).toBe('My Make');
      });

      it('names the destination when sent', async () => {
        mockResendOne.mockResolvedValue({ status: 'sent', result: { success: true, message: 'ok' } });
        const item = event('a');
        await resend(await open(item), item);
        expect(mockResendOne).toHaveBeenCalledWith(item, [task], [make]);
        expect(message()).toBe(t('evesense.queue.sent', { destination: 'My Make' }));
        expect(haptics.success).toHaveBeenCalled();
        expect(has('local-item-detail')).toBe(false);
      });

      it('passes on the failure reason', async () => {
        mockResendOne.mockResolvedValue({ status: 'failed', result: { success: false, message: 'HTTP 500' } });
        const item = event('a');
        await resend(await open(item), item);
        expect(message()).toBe(t('evesense.queue.failed', { message: 'HTTP 500' }));
      });

      it('says when no connection can take it', async () => {
        mockResendOne.mockResolvedValue({ status: 'noConnection' });
        const item = event('a');
        await resend(await open(item), item);
        expect(message()).toBe(t('evesense.queue.noConnection'));
      });

      it('says nothing when the send was skipped', async () => {
        mockResendOne.mockResolvedValue({ status: 'skipped' });
        const item = event('a');
        await resend(await open(item), item);
        expect(message()).toBeUndefined();
      });

      it('reports a storage problem', async () => {
        mockResendOne.mockRejectedValue(new Error('disk'));
        const item = event('a');
        await resend(await open(item), item);
        expect(message()).toBe(t('evesense.storageError'));
      });

      it('closes and opens the add-connection flow', async () => {
        const detail = await open(event('a'));
        act(() => {
          detail.props.onAddConnection();
        });
        expect(props.onAddConnection).toHaveBeenCalled();
        expect(has('local-item-detail')).toBe(false);
      });
    });
  });

  describe('deleting', () => {
    const askToDelete = async (item: QueuedOfflineEvent) => {
      render([item]);
      await press(`local-event-${item.id}`);
      const detail = view.root.findAll(entry => entry.props.testID === 'local-item-detail' && entry.props.onDelete)[0];
      act(() => {
        detail.props.onDelete(item);
      });
      return view.root.findAll(entry => entry.props.title === t('evesense.queue.deleteTitle') && entry.props.onConfirm)[0];
    };

    it('asks first, then removes the item and its reminder', async () => {
      mockRemove.mockResolvedValue(undefined);
      const confirm = await askToDelete(event('a'));
      expect(confirm.props.visible).toBe(true);
      await act(async () => {
        await confirm.props.onConfirm();
      });
      expect(mockRemove).toHaveBeenCalledWith('a');
      expect(mockCancelReminder).toHaveBeenCalledWith('a');
      expect(message()).toBe(t('evesense.queue.deleted'));
      expect(props.onChanged).toHaveBeenCalled();
    });

    it('keeps the item when cancelled', async () => {
      const confirm = await askToDelete(event('a'));
      act(() => {
        confirm.props.onCancel();
      });
      expect(mockRemove).not.toHaveBeenCalled();
    });

    it('reports a failed delete', async () => {
      mockRemove.mockRejectedValue(new Error('locked'));
      const confirm = await askToDelete(event('a'));
      await act(async () => {
        await confirm.props.onConfirm();
      });
      expect(message()).toBe(t('evesense.queue.deleteError'));
    });
  });

  describe('category filter', () => {
    const mixed = [
      event('e1'),
      event('e2'),
      event('c1', {}, { inferredIntent: 'calendar' }),
      event('x1', {}, { inferredIntent: undefined }),
    ];

    it('is hidden with only one kind of item', () => {
      render([event('a'), event('b')]);
      expect(has('queue-filter-all')).toBe(false);
    });

    it('lists each kind with a count', () => {
      render(mixed);
      ['all', 'expense', 'calendar', 'auto'].forEach(id => expect(has(`queue-filter-${id}`)).toBe(true));
      expect(texts()).toContain(t('evesense.queue.filterIntent', { label: t('evesense.router.intents.expense'), count: 2 }));
    });

    it('shows only the chosen kind', async () => {
      render(mixed);
      await press('queue-filter-calendar');
      expect(has('local-event-c1')).toBe(true);
      expect(has('local-event-e1')).toBe(false);
      expect(node('queue-filter-calendar').props.accessibilityState).toEqual({ selected: true });
      await press('queue-filter-all');
      expect(has('local-event-e1')).toBe(true);
    });

    it('drops a filter whose last item is gone', async () => {
      render(mixed);
      await press('queue-filter-calendar');
      rerender(mixed.filter(item => item.id !== 'c1'));
      expect(has('local-event-e1')).toBe(true);
    });
  });

  describe('search', () => {
    it('shows a way out when nothing matches', async () => {
      render([event('a')], { query: 'zzz' });
      expect(has('queue-no-results')).toBe(true);
      await press('queue-clear-search');
      expect(props.onClearQuery).toHaveBeenCalled();
    });
  });
});
