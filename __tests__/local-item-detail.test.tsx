import React from 'react';
import { Image, Share, Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { LocalItemDetail, type LocalItemDetailProps } from '@/screens/Activity/components/LocalItemDetail';
import type { QueuedOfflineEvent } from '@/services/evesense/offlineQueue';

const mockEdit = jest.fn();
jest.mock('@/services/evesense/offlineQueue', () => ({
  ...jest.requireActual('@/services/evesense/offlineQueue'),
  offlineQueue: { edit: (...args: unknown[]) => mockEdit(...args) },
}));
const mockCopy = jest.fn();
jest.mock('@/services/device/captureTools', () => ({
  ...jest.requireActual('@/services/device/captureTools'),
  copyText: (text: string) => mockCopy(text),
}));
const mockReminders = { supported: true, list: [] as { id: string; at: number; body: string }[] };
const mockSchedule = jest.fn(async (_reminder: unknown) => undefined);
jest.mock('@/services/device/reminders', () => ({
  remindersSupported: () => mockReminders.supported,
  getReminders: async () => mockReminders.list,
  scheduleReminder: (reminder: unknown) => mockSchedule(reminder),
  cancelReminder: async () => undefined,
}));
// Reminder controls have their own tests.
jest.mock('@/screens/Activity/components/LocalItemDetail/ReminderSection', () => ({ ReminderSection: () => null }));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
const item = (overrides: Partial<QueuedOfflineEvent> = {}, payload: Record<string, unknown> = {}): QueuedOfflineEvent => ({
  id: 'evt',
  taskId: 'task',
  taskName: 'Expenses',
  templateId: 'expense',
  queuedAt: '2026-12-20T09:00:00Z',
  retryCount: 0,
  status: 'pending',
  payload: { eventId: 'evt', note: 'Lunch 50k', transcript: 'Lunch 50k', inferredIntent: 'expense', ...payload } as never,
  ...overrides,
});

let view: TestRenderer.ReactTestRenderer;
const handlers = {
  onClose: jest.fn(),
  onResend: jest.fn(),
  onDelete: jest.fn(),
  onAddConnection: jest.fn(),
  onSaved: jest.fn(async () => undefined),
};
const render = (entry: QueuedOfflineEvent | null, props: Partial<LocalItemDetailProps> = {}) => {
  act(() => {
    view = TestRenderer.create(<LocalItemDetail item={entry} status="Saved on phone" cloudName="My Make" busy={false} {...handlers} {...props} />);
  });
};
beforeEach(async () => {
  await i18n.changeLanguage('en');
  mockReminders.supported = true;
  mockReminders.list = [];
});
afterEach(() => {
  act(() => view?.unmount());
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

const find = (testID: string) => view.root.findAll(node => node.props.testID === testID && (node.props.onPress || node.props.onChangeText))[0];
const has = (testID: string) => view.root.findAll(node => node.props.testID === testID).length > 0;
const texts = () => view.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const message = () => view.root.findAll(node => node.props.testID === 'local-item-message' && typeof node.props.children === 'string')[0]?.props.children;
const press = async (testID: string) => {
  await act(async () => {
    await find(testID).props.onPress();
  });
};
const type = (testID: string, value: string) => act(() => find(testID).props.onChangeText(value));

describe('LocalItemDetail', () => {
  it('is closed without an item', () => {
    render(null);
    expect(has('local-item-detail')).toBe(false);
  });

  describe('reading', () => {
    it('shows the text, task and status', () => {
      render(item());
      expect(texts()).toContain('Lunch 50k');
      expect(texts().some(text => text.includes('Expenses') && text.includes('Saved on phone'))).toBe(true);
    });

    it('says when there is no text', () => {
      render(item({}, { note: '', transcript: '' }));
      expect(texts()).toContain(t('evesense.localItem.noText'));
    });

    it('lists named fields and custom ones', () => {
      render(item({}, { data: { fields: { amount: '50000', vendor: 'Cafe', custom: [{ label: 'Table', value: '4' }] } } }));
      expect(texts()).toEqual(expect.arrayContaining([t('evesense.localItem.fields.amount'), '50000', t('evesense.localItem.fields.vendor'), 'Cafe', 'Table', '4']));
    });

    it.each([
      [{ imageBase64: 'QUJD', imageMimeType: 'image/png' }, 'data:image/png;base64,QUJD'],
      [{ imageBase64: 'QUJD' }, 'data:image/jpeg;base64,QUJD'],
      [{ imageBase64: 'data:image/webp;base64,QUJD' }, 'data:image/webp;base64,QUJD'],
      [{ imageUri: 'file:///photo.jpg' }, 'file:///photo.jpg'],
    ])('shows the photo from %j', (payload, uri) => {
      render(item({}, payload));
      expect(view.root.findByType(Image).props.source).toEqual({ uri });
      expect(texts()).toContain(t('evesense.localItem.textOnly'));
    });

    it('lists attached files', () => {
      render(item({}, { files: [{ id: 'f1', name: 'receipt.pdf', mimeType: 'application/pdf', size: 100 }] }));
      expect(texts()).toContain('receipt.pdf');
      expect(texts()).toContain(t('evesense.localItem.textOnly'));
    });
  });

  describe('actions', () => {
    it('resends to the named destination', () => {
      const entry = item();
      render(entry);
      expect(find('local-item-resend').props.title).toBe(t('evesense.localItem.resendTo', { destination: 'My Make' }));
      act(() => find('local-item-resend').props.onPress());
      expect(handlers.onResend).toHaveBeenCalledWith(entry);
    });

    it('offers to add a connection when there is none', () => {
      render(item(), { cloudName: undefined });
      expect(has('local-item-resend')).toBe(false);
      act(() => find('local-item-add-connection').props.onPress());
      expect(handlers.onAddConnection).toHaveBeenCalled();
    });

    it('asks the panel to delete', () => {
      const entry = item();
      render(entry);
      act(() => find('local-item-delete').props.onPress());
      expect(handlers.onDelete).toHaveBeenCalledWith(entry);
    });

    it('locks editing, deleting and resending while busy', () => {
      render(item(), { busy: true });
      ['local-item-edit', 'local-item-delete', 'local-item-resend'].forEach(id => expect(find(id).props.disabled).toBe(true));
    });

    it('explains that an item being sent cannot be edited', () => {
      render(item({ status: 'syncing' }));
      expect(texts()).toContain(t('evesense.localItem.edit.busy'));
      expect(find('local-item-edit').props.disabled).toBe(true);
      expect(find('local-item-resend').props.disabled).toBe(true);
    });

    it('copies the text with its fields', async () => {
      mockCopy.mockResolvedValue(true);
      render(item({}, { data: { fields: { amount: '50000' } } }));
      await press('local-item-copy');
      expect(mockCopy).toHaveBeenCalledWith(`Lunch 50k\n${t('evesense.localItem.fields.amount')}: 50000`);
      expect(message()).toBe(t('evesense.localItem.copied'));
    });

    it('copies the task name when there is no text', async () => {
      mockCopy.mockResolvedValue(true);
      render(item({}, { note: '', transcript: '' }));
      await press('local-item-copy');
      expect(mockCopy).toHaveBeenCalledWith('Expenses');
    });

    it('explains a failed copy', async () => {
      mockCopy.mockRejectedValue(new Error('no clipboard'));
      render(item());
      await press('local-item-copy');
      expect(message()).toBe(t('evesense.localItem.copyError'));
    });

    it('shares the same text', async () => {
      const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as never);
      render(item());
      await press('local-item-share');
      expect(share).toHaveBeenCalledWith({ message: 'Lunch 50k' });
    });

    it('explains a failed share', async () => {
      jest.spyOn(Share, 'share').mockRejectedValue(new Error('no sheet'));
      render(item());
      await press('local-item-share');
      expect(message()).toBe(t('evesense.localItem.shareError'));
    });
  });

  describe('editing', () => {
    const startEditing = async (entry = item()) => {
      render(entry);
      await press('local-item-edit');
    };

    it('starts with the current text and category', async () => {
      await startEditing();
      expect(find('local-item-input').props.value).toBe('Lunch 50k');
      expect(find('local-item-intent-expense').props.accessibilityState).toEqual({ selected: true });
      expect(has('local-item-amount')).toBe(false);
    });

    it('cancels without saving', async () => {
      await startEditing();
      await press('local-item-cancel-edit');
      expect(has('local-item-input')).toBe(false);
      expect(mockEdit).not.toHaveBeenCalled();
    });

    it('sends only what changed', async () => {
      mockEdit.mockResolvedValue('saved');
      await startEditing();
      type('local-item-input', '  Dinner 80k  ');
      await press('local-item-save');
      expect(mockEdit).toHaveBeenCalledWith('evt', { text: 'Dinner 80k', intent: undefined, amount: undefined });
      expect(message()).toBe(t('evesense.localItem.edit.saved'));
      expect(handlers.onSaved).toHaveBeenCalled();
      expect(has('local-item-input')).toBe(false);
    });

    it('changes the category', async () => {
      mockEdit.mockResolvedValue('saved');
      await startEditing();
      await press('local-item-intent-calendar');
      expect(find('local-item-intent-calendar').props.accessibilityState).toEqual({ selected: true });
      await press('local-item-save');
      expect(mockEdit).toHaveBeenCalledWith('evt', { text: undefined, intent: 'calendar', amount: undefined });
    });

    it('keeps only digits in the amount', async () => {
      mockEdit.mockResolvedValue('saved');
      await startEditing(item({}, { data: { fields: { amount: '50000' } } }));
      type('local-item-amount', '75.000 đ');
      expect(find('local-item-amount').props.value).toBe('75000');
      await press('local-item-save');
      expect(mockEdit).toHaveBeenCalledWith('evt', { text: undefined, intent: undefined, amount: '75000' });
    });

    it('warns that a tried item goes out as a new one', async () => {
      await startEditing(item({ retryCount: 1 }));
      expect(texts()).toContain(t('evesense.localItem.edit.resentAsNew'));
    });

    it.each(['busy', 'missing'])('explains a %s item and stays in edit mode', async outcome => {
      mockEdit.mockResolvedValue(outcome);
      await startEditing();
      type('local-item-input', 'x');
      await press('local-item-save');
      expect(message()).toBe(t(`evesense.localItem.edit.${outcome}`));
      expect(has('local-item-input')).toBe(true);
      expect(handlers.onSaved).not.toHaveBeenCalled();
    });

    it('explains a failed save', async () => {
      mockEdit.mockRejectedValue(new Error('disk'));
      await startEditing();
      await press('local-item-save');
      expect(message()).toBe(t('evesense.localItem.edit.error'));
    });

    it('rewrites an upcoming reminder with the new text', async () => {
      mockEdit.mockResolvedValue('saved');
      mockReminders.list = [{ id: 'evt', at: Date.now() + 60_000, body: 'Lunch 50k' }];
      await startEditing();
      type('local-item-input', 'Call mom');
      await press('local-item-save');
      expect(mockSchedule).toHaveBeenCalledWith(expect.objectContaining({ id: 'evt', body: 'Call mom' }));
    });

    it('uses the task name for a reminder whose text was cleared', async () => {
      mockEdit.mockResolvedValue('saved');
      mockReminders.list = [{ id: 'evt', at: Date.now() + 60_000, body: 'Lunch 50k' }];
      await startEditing();
      type('local-item-input', '');
      await press('local-item-save');
      expect(mockSchedule).toHaveBeenCalledWith(expect.objectContaining({ body: 'Expenses' }));
    });

    it('leaves a past reminder alone', async () => {
      mockEdit.mockResolvedValue('saved');
      mockReminders.list = [{ id: 'evt', at: Date.now() - 1, body: 'Lunch 50k' }];
      await startEditing();
      type('local-item-input', 'Call mom');
      await press('local-item-save');
      expect(mockSchedule).not.toHaveBeenCalled();
    });

    it('skips reminders when the device has none', async () => {
      mockEdit.mockResolvedValue('saved');
      mockReminders.supported = false;
      mockReminders.list = [{ id: 'evt', at: Date.now() + 60_000, body: 'Lunch 50k' }];
      await startEditing();
      type('local-item-input', 'Call mom');
      await press('local-item-save');
      expect(mockSchedule).not.toHaveBeenCalled();
    });

    it('closes the editor when sending starts', async () => {
      const entry = item();
      await startEditing(entry);
      act(() => {
        view.update(<LocalItemDetail item={{ ...entry, status: 'syncing' }} status="Sending" cloudName="My Make" busy={false} {...handlers} />);
      });
      expect(has('local-item-input')).toBe(false);
    });
  });
});
