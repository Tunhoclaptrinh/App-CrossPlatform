import React from 'react';
import { Text } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { ReminderSection } from '@/screens/Activity/components/LocalItemDetail/ReminderSection';
import { formatMoment } from '@/screens/Activity/components/LocalItemDetail/format';

const mockState = { supported: true, list: [] as { id: string; at: number; title: string; body: string }[] };
const mockGet = jest.fn();
const mockSchedule = jest.fn();
const mockCancel = jest.fn();
jest.mock('@/services/device/reminders', () => ({
  remindersSupported: () => mockState.supported,
  getReminders: () => mockGet(),
  scheduleReminder: (reminder: unknown) => mockSchedule(reminder),
  cancelReminder: (id: string) => mockCancel(id),
}));
const mockParse = jest.fn();
jest.mock('@/services/evesense/dueDate', () => ({
  parseDueDate: (text: string) => mockParse(text),
}));

const t = (key: string, options?: Record<string, unknown>) => i18n.t(key, options);
// 10:00 on 20 Dec 2026, local time.
const NOW = new Date(2026, 11, 20, 10, 0, 0, 0);
const TONIGHT = new Date(2026, 11, 20, 20, 0, 0, 0);
const TOMORROW = new Date(2026, 11, 21, 8, 0, 0, 0);
const SUGGESTED = new Date(2026, 11, 22, 19, 0, 0, 0);

let view: TestRenderer.ReactTestRenderer | undefined;
beforeAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
  useAppStore.setState({ themeMode: 'light', themeStyle: 'default', globalContrast: 'normal', reduceMotion: true, hapticsEnabled: false } as never);
  mockState.supported = true;
  mockState.list = [];
  mockGet.mockImplementation(async () => mockState.list);
  mockSchedule.mockResolvedValue('scheduled');
  mockCancel.mockResolvedValue(undefined);
  mockParse.mockReturnValue(undefined);
});
afterEach(() => {
  act(() => view?.unmount());
  view = undefined;
  jest.clearAllMocks();
  jest.useRealTimers();
});

const render = async (props: Partial<React.ComponentProps<typeof ReminderSection>> = {}) => {
  await act(async () => {
    view = TestRenderer.create(<ReminderSection itemId="evt" text="Pay rent" {...props} />);
  });
};
const find = (testID: string) => view!.root.findAll(node => node.props.testID === testID && node.props.onPress)[0];
const has = (testID: string) => view!.root.findAll(node => node.props.testID === testID).length > 0;
const texts = () => view!.root.findAllByType(Text).map(node => ([] as unknown[]).concat(node.props.children).join(''));
const press = async (testID: string) => {
  await act(async () => {
    await find(testID).props.onPress();
  });
};
const choiceIds = () => [...new Set(view!.root.findAll(node => typeof node.props.testID === 'string' && node.props.testID.startsWith('reminder-choice-')).map(node => node.props.testID as string))];
const message = () => view!.root.findAll(node => node.props.testID === 'reminder-message' && typeof node.props.children === 'string')[0]?.props.children;
const pickers = () => view!.root.findAll(node => node.props.onChange && node.props.value instanceof Date && node.props.label);

describe('ReminderSection', () => {
  it('renders nothing where the phone cannot remind', async () => {
    mockState.supported = false;
    await render();
    expect(view!.toJSON()).toBeNull();
    expect(mockGet).not.toHaveBeenCalled();
  });

  it('offers "Remind me" when nothing is scheduled', async () => {
    await render();
    expect(find('reminder-open').props.title).toBe(t('evesense.localItem.reminder.add'));
    expect(has('reminder-save')).toBe(false);
    expect(has('reminder-message')).toBe(false);
  });

  it('shows an upcoming reminder for this item with a cancel action', async () => {
    const at = NOW.getTime() + 60_000;
    mockState.list = [{ id: 'evt', at, title: 'x', body: 'y' }];
    await render();
    expect(texts()).toContain(t('evesense.localItem.reminder.scheduledFor', { time: formatMoment(at, 'en') }));
    expect(find('reminder-cancel').props.title).toBe(t('evesense.localItem.reminder.cancel'));
    expect(has('reminder-open')).toBe(false);
  });

  it('ignores reminders that already fired', async () => {
    mockState.list = [{ id: 'evt', at: NOW.getTime() - 1, title: 'x', body: 'y' }];
    await render();
    expect(has('reminder-cancel')).toBe(false);
    expect(has('reminder-open')).toBe(true);
  });

  it('ignores reminders for other items', async () => {
    mockState.list = [{ id: 'other', at: NOW.getTime() + 60_000, title: 'x', body: 'y' }];
    await render();
    expect(has('reminder-cancel')).toBe(false);
  });

  it('still works when reading reminders fails', async () => {
    mockGet.mockRejectedValue(new Error('no store'));
    await render();
    expect(has('reminder-open')).toBe(true);
  });

  it('ignores a reminder list that arrives after unmount', async () => {
    let answer: (value: typeof mockState.list) => void = () => undefined;
    mockGet.mockReturnValue(new Promise(resolve => {
      answer = resolve;
    }));
    const errors = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    await render();
    act(() => view!.unmount());
    view = undefined;
    await act(async () => {
      answer([{ id: 'evt', at: NOW.getTime() + 60_000, title: 'x', body: 'y' }]);
    });
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('reads reminders again for another item', async () => {
    await render();
    mockState.list = [{ id: 'evt2', at: NOW.getTime() + 60_000, title: 'x', body: 'y' }];
    await act(async () => {
      view!.update(<ReminderSection itemId="evt2" text="Pay rent" />);
    });
    expect(mockGet).toHaveBeenCalledTimes(2);
    expect(has('reminder-cancel')).toBe(true);
  });

  it('toggles the choices open and closed', async () => {
    await render();
    await press('reminder-open');
    expect(has('reminder-save')).toBe(true);
    await press('reminder-open');
    expect(has('reminder-save')).toBe(false);
  });

  it('offers tonight, tomorrow and custom in the morning, with tomorrow selected', async () => {
    await render();
    await press('reminder-open');
    expect(choiceIds()).toEqual(['reminder-choice-tonight', 'reminder-choice-tomorrow', 'reminder-choice-custom']);
    expect(find('reminder-choice-tomorrow').props).toMatchObject({ variant: 'tonal', accessibilityState: { selected: true } });
    expect(find('reminder-choice-tonight').props).toMatchObject({ variant: 'outline', accessibilityState: { selected: false } });
    expect(find('reminder-choice-tonight').props.title).toBe(t('evesense.localItem.reminder.choices.tonight'));
  });

  it('drops "tonight" once 20:00 has passed', async () => {
    jest.setSystemTime(new Date(2026, 11, 20, 20, 0, 0, 0));
    await render();
    await press('reminder-open');
    expect(choiceIds()).toEqual(['reminder-choice-tomorrow', 'reminder-choice-custom']);
  });

  it('offers and preselects the date found in the text', async () => {
    mockParse.mockReturnValue(SUGGESTED);
    await render({ text: 'Pay rent Tuesday 7pm' });
    expect(mockParse).toHaveBeenCalledWith('Pay rent Tuesday 7pm');
    await press('reminder-open');
    expect(choiceIds()[0]).toBe('reminder-choice-suggested');
    expect(find('reminder-choice-suggested').props.accessibilityState).toEqual({ selected: true });
    expect(find('reminder-choice-suggested').props.title).toBe(
      t('evesense.localItem.reminder.choices.suggested', { time: formatMoment(SUGGESTED, 'en') }),
    );
  });

  it('schedules tomorrow 8 AM by default with the item text', async () => {
    await render();
    await press('reminder-open');
    await press('reminder-save');
    expect(mockSchedule).toHaveBeenCalledWith({
      id: 'evt',
      title: t('evesense.localItem.reminder.title'),
      body: 'Pay rent',
      at: TOMORROW.getTime(),
    });
  });

  it('cuts the reminder body to 160 characters', async () => {
    await render({ text: 'x'.repeat(300) });
    await press('reminder-open');
    await press('reminder-save');
    expect(mockSchedule.mock.calls[0][0].body).toHaveLength(160);
  });

  it('schedules tonight at 20:00 when chosen', async () => {
    await render();
    await press('reminder-open');
    await press('reminder-choice-tonight');
    expect(find('reminder-choice-tonight').props.variant).toBe('tonal');
    await press('reminder-save');
    expect(mockSchedule.mock.calls[0][0].at).toBe(TONIGHT.getTime());
  });

  it('asks for another time when the chosen "tonight" passed while open', async () => {
    jest.setSystemTime(new Date(2026, 11, 20, 19, 59, 0, 0));
    await render();
    await press('reminder-open');
    await press('reminder-choice-tonight');
    jest.setSystemTime(new Date(2026, 11, 20, 20, 1, 0, 0));
    await act(async () => {
      view!.update(<ReminderSection itemId="evt" text="Pay rent" />);
    });
    expect(choiceIds()).not.toContain('reminder-choice-tonight');
    await press('reminder-save');
    expect(mockSchedule).not.toHaveBeenCalled();
    expect(message()).toBe(t('evesense.localItem.reminder.past'));
  });

  it('schedules the suggested date', async () => {
    mockParse.mockReturnValue(SUGGESTED);
    await render();
    await press('reminder-open');
    await press('reminder-save');
    expect(mockSchedule.mock.calls[0][0].at).toBe(SUGGESTED.getTime());
  });

  it('shows date and time pickers for a custom time, starting tomorrow 8 AM', async () => {
    await render();
    await press('reminder-open');
    expect(pickers()).toHaveLength(0);
    await press('reminder-choice-custom');
    const [date, time] = pickers();
    expect(date.props).toMatchObject({ label: t('evesense.localItem.reminder.date') });
    expect(date.props.value.getTime()).toBe(TOMORROW.getTime());
    expect(date.props.minimumDate.getTime()).toBe(NOW.getTime());
    expect(time.props).toMatchObject({ label: t('evesense.localItem.reminder.time'), mode: 'time' });
  });

  it('starts the custom pickers at the suggested date', async () => {
    mockParse.mockReturnValue(SUGGESTED);
    await render();
    await press('reminder-open');
    await press('reminder-choice-custom');
    expect(pickers()[0].props.value.getTime()).toBe(SUGGESTED.getTime());
  });

  it('schedules the custom date picked', async () => {
    const picked = new Date(2026, 11, 25, 9, 30);
    await render();
    await press('reminder-open');
    await press('reminder-choice-custom');
    act(() => {
      pickers()[1].props.onChange(picked);
    });
    expect(pickers()[0].props.value).toBe(picked);
    await press('reminder-save');
    expect(mockSchedule.mock.calls[0][0].at).toBe(picked.getTime());
  });

  it('shows the new reminder and closes the choices once scheduled', async () => {
    await render();
    await press('reminder-open');
    await press('reminder-save');
    expect(texts()).toContain(t('evesense.localItem.reminder.scheduledFor', { time: formatMoment(TOMORROW, 'en') }));
    expect(has('reminder-save')).toBe(false);
    expect(has('reminder-cancel')).toBe(true);
    expect(message()).toBeUndefined();
  });

  it.each(['denied', 'past', 'unsupported'] as const)('explains a "%s" result and keeps the choices open', async result => {
    mockSchedule.mockResolvedValue(result);
    await render();
    await press('reminder-open');
    await press('reminder-save');
    expect(message()).toBe(t(`evesense.localItem.reminder.${result}`));
    expect(has('reminder-save')).toBe(true);
    expect(has('reminder-cancel')).toBe(false);
  });

  it('shows a generic error when scheduling throws', async () => {
    mockSchedule.mockRejectedValue(new Error('native'));
    await render();
    await press('reminder-open');
    await press('reminder-save');
    expect(message()).toBe(t('evesense.localItem.reminder.error'));
  });

  it('clears an earlier message after a successful schedule', async () => {
    mockSchedule.mockResolvedValueOnce('denied');
    await render();
    await press('reminder-open');
    await press('reminder-save');
    expect(message()).toBe(t('evesense.localItem.reminder.denied'));
    await press('reminder-save');
    expect(message()).toBeUndefined();
  });

  it('announces messages politely', async () => {
    mockSchedule.mockResolvedValue('past');
    await render();
    await press('reminder-open');
    await press('reminder-save');
    const node = view!.root.findAll(entry => entry.props.testID === 'reminder-message' && entry.props.accessibilityLiveRegion)[0];
    expect(node.props.accessibilityLiveRegion).toBe('polite');
  });

  it('cancels an upcoming reminder and says so', async () => {
    mockState.list = [{ id: 'evt', at: NOW.getTime() + 60_000, title: 'x', body: 'y' }];
    await render();
    await press('reminder-cancel');
    expect(mockCancel).toHaveBeenCalledWith('evt');
    expect(has('reminder-cancel')).toBe(false);
    expect(has('reminder-open')).toBe(true);
    expect(message()).toBe(t('evesense.localItem.reminder.cancelled'));
  });

  it('keeps the reminder and shows an error when cancelling fails', async () => {
    mockState.list = [{ id: 'evt', at: NOW.getTime() + 60_000, title: 'x', body: 'y' }];
    mockCancel.mockRejectedValue(new Error('native'));
    await render();
    await press('reminder-cancel');
    expect(has('reminder-cancel')).toBe(true);
    expect(message()).toBe(t('evesense.localItem.reminder.error'));
  });

  it('can schedule again after cancelling', async () => {
    mockState.list = [{ id: 'evt', at: NOW.getTime() + 60_000, title: 'x', body: 'y' }];
    await render();
    await press('reminder-cancel');
    await press('reminder-open');
    await press('reminder-save');
    expect(mockSchedule).toHaveBeenCalledTimes(1);
    expect(has('reminder-cancel')).toBe(true);
    expect(message()).toBeUndefined();
  });

  it('formats times for Vietnamese', async () => {
    await i18n.changeLanguage('vi');
    try {
      const at = NOW.getTime() + 60_000;
      mockState.list = [{ id: 'evt', at, title: 'x', body: 'y' }];
      await render();
      expect(texts()).toContain(t('evesense.localItem.reminder.scheduledFor', { time: formatMoment(at, 'vi') }));
    } finally {
      await act(async () => {
        await i18n.changeLanguage('en');
      });
    }
  });
});
