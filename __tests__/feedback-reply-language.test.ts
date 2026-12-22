import { repliesEnabled, speechLanguageOf } from '@/screens/EveSenseHome/replyFeedback';

test('a reply with Vietnamese letters is read in Vietnamese whatever the app language', () => {
  expect(speechLanguageOf('Đã lưu khoản chi 50.000 đ.', 'en')).toBe('vi-VN');
});

test('a clearly English reply is read in English in a Vietnamese app', () => {
  expect(speechLanguageOf('Saved your expense, thank you for the note.', 'vi')).toBe('en-US');
});

test('an unclear reply follows the app language', () => {
  expect(speechLanguageOf('OK 50.000', 'en')).toBe('en-US');
  expect(speechLanguageOf('OK 50.000', 'vi')).toBe('vi-VN');
  expect(speechLanguageOf('OK', undefined)).toBe('vi-VN');
});

test('replies stay on unless the task turned them off', () => {
  expect(repliesEnabled({ feedbackEnabled: true })).toBe(true);
  expect(repliesEnabled({ feedbackEnabled: false })).toBe(false);
  expect(repliesEnabled(undefined)).toBe(true);
  expect(repliesEnabled({} as { feedbackEnabled: boolean })).toBe(true);
});
