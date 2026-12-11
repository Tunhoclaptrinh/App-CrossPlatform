import vi from '@/i18n/locales/vi.json';
import en from '@/i18n/locales/en.json';
import { nextReminderTime, scheduleQuickReminder } from '@/services/evesense/quickReminder';
import { scheduleReminder } from '@/services/device/reminders';

jest.mock('@/services/device/reminders', () => ({ scheduleReminder: jest.fn() }));
const schedule = scheduleReminder as jest.Mock;

beforeEach(() => schedule.mockReset());

test('before 20:00 the reminder is tonight, after it is 08:00 tomorrow', () => {
  const early = nextReminderTime(new Date(2026, 11, 12, 15, 30));
  expect(early.label).toBe('20:00');
  expect(early.at.getHours()).toBe(20);
  expect(early.at.getDate()).toBe(12);
  const late = nextReminderTime(new Date(2026, 11, 12, 21, 5));
  expect(late.label).toBe('08:00');
  expect(late.at.getDate()).toBe(13);
  expect(late.at.getHours()).toBe(8);
});

test('one call schedules through the Activity reminder service', async () => {
  schedule.mockResolvedValue('scheduled');
  const out = await scheduleQuickReminder('T', 'Chia tiền', new Date(2026, 11, 12, 10, 0));
  expect(out).toEqual({ result: 'scheduled', label: '20:00' });
  expect(schedule).toHaveBeenCalledWith(
    expect.objectContaining({ title: 'T', body: 'Chia tiền', at: new Date(2026, 11, 12, 20, 0).getTime() }),
  );
});

test('a failure is reported, not thrown, so the caller can fall back to the calendar', async () => {
  schedule.mockRejectedValue(new Error('x'));
  expect((await scheduleQuickReminder('T', 'b')).result).toBe('unsupported');
  schedule.mockResolvedValue('denied');
  expect((await scheduleQuickReminder('T', 'b')).result).toBe('denied');
});

test('confirmation text exists in both languages', () => {
  expect(vi.evesense.chat.reminderSet).toContain('{{time}}');
  expect(en.evesense.chat.reminderSet).toContain('{{time}}');
});
