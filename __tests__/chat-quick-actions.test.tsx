import React from 'react';
import { Share } from 'react-native';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import * as captureTools from '@/services/device/captureTools';
import * as quickReminder from '@/services/evesense/quickReminder';
import {
  EVENT_TITLE_LENGTH,
  eventTitle,
  useQuickActions,
} from '@/screens/EveSenseHome/components/MultimodalDialogueSheet/useQuickActions';

type Actions = ReturnType<typeof useQuickActions>;
let actions: Actions;
let view: TestRenderer.ReactTestRenderer;
const setNotice = jest.fn();
const onLocation = jest.fn();
const Probe = () => {
  actions = useQuickActions({ setNotice, onLocation });
  return null;
};

beforeAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  setNotice.mockClear();
  onLocation.mockClear();
  act(() => {
    view = TestRenderer.create(<Probe />);
  });
});
afterEach(() => {
  act(() => view.unmount());
  jest.restoreAllMocks();
});

const run = async (action: () => Promise<void>) => {
  await act(async () => {
    await action();
  });
};

describe('eventTitle', () => {
  it('takes the first line', () => {
    expect(eventTitle('Pay rent\nBefore Friday')).toBe('Pay rent');
  });

  it('cuts a long line', () => {
    expect(eventTitle('x'.repeat(200))).toHaveLength(EVENT_TITLE_LENGTH);
  });

  it('keeps an empty message empty', () => {
    expect(eventTitle('')).toBe('');
  });
});

describe('addLocation', () => {
  it('says it is locating, then fills the place and clears the notice', async () => {
    jest.spyOn(captureTools, 'currentLocationText').mockResolvedValue('12 Hang Bac, Hanoi');
    await run(actions.addLocation);
    expect(setNotice.mock.calls).toEqual([[i18n.t('evesense.chat.locating')], ['']]);
    expect(onLocation).toHaveBeenCalledWith('12 Hang Bac, Hanoi');
  });

  it('says the place is unavailable when nothing is found', async () => {
    jest.spyOn(captureTools, 'currentLocationText').mockResolvedValue(undefined as never);
    await run(actions.addLocation);
    expect(setNotice).toHaveBeenLastCalledWith(i18n.t('evesense.chat.locationUnavailable'));
    expect(onLocation).not.toHaveBeenCalled();
  });

  it('says the place is unavailable when locating fails', async () => {
    jest.spyOn(captureTools, 'currentLocationText').mockRejectedValue(new Error('denied'));
    await run(actions.addLocation);
    expect(setNotice).toHaveBeenLastCalledWith(i18n.t('evesense.chat.locationUnavailable'));
  });
});

describe('remind', () => {
  it('opens a calendar event titled with the first line', async () => {
    const open = jest.spyOn(captureTools, 'openCalendarEvent').mockResolvedValue(true);
    await run(() => actions.remind('Pay rent\nBefore Friday'));
    expect(open).toHaveBeenCalledWith('Pay rent', 'Pay rent\nBefore Friday');
    expect(setNotice).not.toHaveBeenCalled();
  });

  it('says when no calendar app opened', async () => {
    jest.spyOn(captureTools, 'openCalendarEvent').mockResolvedValue(false);
    await run(() => actions.remind('Pay rent'));
    expect(setNotice).toHaveBeenCalledWith(i18n.t('evesense.chat.calendarUnavailable'));
  });

  it('says so when the calendar throws', async () => {
    jest.spyOn(captureTools, 'openCalendarEvent').mockRejectedValue(new Error('no app'));
    await run(() => actions.remind('Pay rent'));
    expect(setNotice).toHaveBeenCalledWith(i18n.t('evesense.chat.calendarUnavailable'));
  });
});

describe('remindTonight', () => {
  it('schedules an in-app reminder and names the time', async () => {
    const schedule = jest
      .spyOn(quickReminder, 'scheduleQuickReminder')
      .mockResolvedValue({ result: 'scheduled', label: '20:00' } as never);
    const open = jest.spyOn(captureTools, 'openCalendarEvent');
    await run(() => actions.remindTonight('Call mum'));
    expect(schedule).toHaveBeenCalledWith(i18n.t('evesense.localItem.reminder.title'), 'Call mum');
    expect(setNotice).toHaveBeenCalledWith(i18n.t('evesense.chat.reminderSet', { time: '20:00' }));
    expect(open).not.toHaveBeenCalled();
  });

  it('falls back to the calendar app', async () => {
    jest.spyOn(quickReminder, 'scheduleQuickReminder').mockResolvedValue({ result: 'unavailable', label: '' } as never);
    const open = jest.spyOn(captureTools, 'openCalendarEvent').mockResolvedValue(true);
    await run(() => actions.remindTonight('Call mum'));
    expect(open).toHaveBeenCalledWith('Call mum', 'Call mum');
    expect(setNotice).not.toHaveBeenCalled();
  });
});

describe('copy', () => {
  it('copies and confirms', async () => {
    const copyText = jest.spyOn(captureTools, 'copyText').mockResolvedValue(true);
    const share = jest.spyOn(Share, 'share');
    await run(() => actions.copy('Total 50k'));
    expect(copyText).toHaveBeenCalledWith('Total 50k');
    expect(setNotice).toHaveBeenCalledWith(i18n.t('evesense.chat.copied'));
    expect(share).not.toHaveBeenCalled();
  });

  it.each([
    ['refuses', () => Promise.resolve(false)],
    ['fails', () => Promise.reject(new Error('no clipboard'))],
  ])('opens the share sheet when copying %s', async (_name, result) => {
    jest.spyOn(captureTools, 'copyText').mockImplementation(result as never);
    const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as never);
    await run(() => actions.copy('Total 50k'));
    expect(share).toHaveBeenCalledWith({ message: 'Total 50k' });
    expect(setNotice).not.toHaveBeenCalled();
  });

  it('ignores a share sheet that fails to open', async () => {
    jest.spyOn(captureTools, 'copyText').mockResolvedValue(false);
    jest.spyOn(Share, 'share').mockRejectedValue(new Error('busy'));
    await run(() => actions.copy('Total 50k'));
    expect(setNotice).not.toHaveBeenCalled();
  });
});
