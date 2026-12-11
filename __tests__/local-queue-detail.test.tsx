import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { LocalQueuePanel } from '@/screens/Activity/components/LocalQueuePanel';
import * as reminders from '@/services/device/reminders';
import { parseDueDate } from '@/services/evesense/dueDate';
import { offlineQueue } from '@/services/evesense/offlineQueue';
import type { QueuedOfflineEvent } from '@/services/evesense/offlineQueue';
import { runDueDeliveries } from '@/services/evesense/queueSync';
import { matchesQueued } from '@/services/evesense/queueSearch';
import type { QuickTask } from '@/types/evesense';

const task = { id: 't1', name: 'Ghi nhớ đồ', templateId: 'inventory' } as QuickTask;
const add = (
  eventId: string,
  note: string,
  extra: Record<string, unknown> = {},
  localResult: Record<string, unknown> = { localOnly: true },
) => offlineQueue.enqueue(task, { eventId, note, transcript: note, ...extra }, localResult);

beforeEach(async () => {
  await offlineQueue.clearAll();
  await i18n.changeLanguage('vi');
});

describe('search', () => {
  it('ignores accents and also looks at named fields', async () => {
    await add('a', 'Chìa khóa ở ngăn kéo', { data: { fields: { location: 'Phòng ngủ' } } });
    const [item] = await offlineQueue.getQueue();
    expect(matchesQueued(item, 'chia khoa')).toBe(true);
    expect(matchesQueued(item, 'phong ngu')).toBe(true);
    expect(matchesQueued(item, 'Ví tiền')).toBe(false);
  });
});

describe('due date in a note', () => {
  const now = new Date(2026, 11, 11, 10, 0); // Friday
  it.each([
    ['Mai 7h tối gọi cho mẹ', new Date(2026, 11, 12, 19, 0)],
    ['Nộp báo cáo ngày 20/12', new Date(2026, 11, 20, 9, 0)],
    ['Họp thứ hai lúc 8:30', new Date(2026, 11, 14, 8, 30)],
    ['Tối nay đổ rác', new Date(2026, 11, 11, 20, 0)],
    ['Uống thuốc 9 giờ', new Date(2026, 11, 12, 9, 0)],
  ])('%s', (text, expected) => {
    expect(parseDueDate(text, now)).toEqual(expected);
  });
  it('finds nothing in plain or past text', () => {
    expect(parseDueDate('Mua 2 cái bút giá 15.000', now)).toBeUndefined();
    expect(parseDueDate('Hóa đơn ngày 1/12', now)).toBeUndefined();
  });
});

describe('editing a saved item', () => {
  it('rewrites the text and keeps the id for an item never sent', async () => {
    await add('a', 'cũ');
    expect(await offlineQueue.edit('a', { text: 'mới', intent: 'inventory' })).toBe('saved');
    const [item] = await offlineQueue.getQueue();
    expect(item.payload).toMatchObject({ note: 'mới', transcript: 'mới', eventId: 'a', inferredIntent: 'inventory' });
    expect(item.localResult).toEqual({ localOnly: true, inferredIntent: 'inventory' });
  });

  it('gives an already attempted item a new event id', async () => {
    await add('a', 'cũ', {}, { fallbackOffline: true });
    await offlineQueue.edit('a', { text: 'mới' });
    const [item] = await offlineQueue.getQueue();
    expect(item.id).toBe('a');
    expect(item.payload.eventId).not.toBe('a');
  });

  it('refuses while the item is being sent, and a claim cannot be taken twice', async () => {
    await add('a', 'cũ');
    expect(await offlineQueue.claim('a')).toBeDefined();
    expect(await offlineQueue.claim('a')).toBeUndefined();
    expect(await offlineQueue.edit('a', { text: 'mới' })).toBe('busy');
    offlineQueue.release('a');
    expect(await offlineQueue.edit('missing', { text: 'x' })).toBe('missing');
  });

  it('does not send an item deleted after the list was read', async () => {
    await add('a', 'x', {}, { fallbackOffline: true });
    const fetchMock = jest.fn();
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const read = offlineQueue.getQueue.bind(offlineQueue);
    const spy = jest.spyOn(offlineQueue, 'getQueue').mockImplementationOnce(async () => {
      const queue = await read();
      await offlineQueue.remove('a');
      return queue;
    });
    await runDueDeliveries(
      [task],
      [{ id: 'c', name: 'Make', provider: 'make', webhookUrl: 'https://example.test', createdAt: '', updatedAt: '' }],
    );
    expect(fetchMock).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('detail view', () => {
  let view: TestRenderer.ReactTestRenderer;
  let events: QueuedOfflineEvent[];
  const render = async (query = '') => {
    events = await offlineQueue.getQueue();
    await act(async () => {
      view = TestRenderer.create(
        <LocalQueuePanel events={events} query={query} onChanged={jest.fn()} onAddConnection={jest.fn()} />,
      );
    });
  };
  const press = async (testID: string) => {
    await act(async () => {
      view.root.findAll(node => node.props.testID === testID && node.props.onPress)[0].props.onPress();
    });
  };
  const has = (testID: string) => view.root.findAll(node => node.props.testID === testID).length > 0;
  afterEach(async () => {
    await act(async () => view.unmount());
    jest.restoreAllMocks();
  });

  it('filters the list by the header search', async () => {
    await add('a', 'Chìa khóa ở ngăn kéo');
    await add('b', 'Mua sữa');
    await render('chia khoa');
    expect(has('local-event-a')).toBe(true);
    expect(has('local-event-b')).toBe(false);
  });

  it('opens the full text and saves an edit', async () => {
    await add('a', 'Chìa khóa ở ngăn kéo');
    await render();
    await press('local-event-a');
    expect(has('local-item-text')).toBe(true);
    expect(has('local-item-delete')).toBe(true);
    // Reminders are hidden where the phone cannot remind.
    expect(has('reminder-section')).toBe(false);
    await press('local-item-edit');
    const input = view.root.findAll(
      node => node.props.testID === 'local-item-input' && node.props.onChangeText,
    )[0];
    await act(async () => input.props.onChangeText('Chìa khóa trên kệ'));
    await press('local-item-save');
    expect((await offlineQueue.getQueue())[0].payload.note).toBe('Chìa khóa trên kệ');
  });

  it('offers a reminder with the date written in the note preselected', async () => {
    jest.spyOn(reminders, 'remindersSupported').mockReturnValue(true);
    const schedule = jest.spyOn(reminders, 'scheduleReminder').mockResolvedValue('denied');
    await add('a', 'Mai gọi cho mẹ');
    await render();
    await press('local-event-a');
    await press('reminder-open');
    expect(
      view.root.findAll(node => node.props.testID === 'reminder-choice-suggested')[0].props
        .accessibilityState,
    ).toEqual({ selected: true });
    await press('reminder-save');
    expect(schedule).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
    expect(has('reminder-message')).toBe(true);
  });

  it('cancels the reminder when the item is deleted', async () => {
    const cancel = jest.spyOn(reminders, 'cancelReminder').mockResolvedValue();
    await add('a', 'x');
    await render();
    await press('local-event-a');
    await press('local-item-delete');
    const confirm = view.root.findAll(node => typeof node.props.onConfirm === 'function')[0];
    await act(async () => confirm.props.onConfirm());
    expect(cancel).toHaveBeenCalledWith('a');
    expect(await offlineQueue.getQueue()).toHaveLength(0);
  });

  it('lists upcoming reminders of items that already left the phone and cancels them', async () => {
    jest.spyOn(reminders, 'remindersSupported').mockReturnValue(true);
    jest.spyOn(reminders, 'getReminders').mockResolvedValue([
      { id: 'gone', title: 'EveSense', body: 'Gọi cho mẹ', at: Date.now() + 3_600_000 },
      { id: 'past', title: 'EveSense', body: 'Cũ', at: Date.now() - 1000 },
    ]);
    const cancel = jest.spyOn(reminders, 'cancelReminder').mockResolvedValue();
    await render();
    expect(has('device-empty')).toBe(true);
    expect(has('reminder-row-gone')).toBe(true);
    expect(has('reminder-row-past')).toBe(false);
    await press('reminder-row-cancel-gone');
    expect(cancel).toHaveBeenCalledWith('gone');
    expect(has('upcoming-reminders')).toBe(false);
  });
});
