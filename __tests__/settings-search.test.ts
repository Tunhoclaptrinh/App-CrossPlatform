import { matchesSettings } from '@/screens/EveSenseSettings/settingsSearch';

test('settings search ignores accents and case, and an empty query keeps everything', () => {
  expect(matchesSettings('ngon ngu', 'Ngôn ngữ')).toBe(true);
  expect(matchesSettings('ĐỘ NỔI', 'Chế độ nổi')).toBe(true);
  expect(matchesSettings('  ', 'anything')).toBe(true);
  expect(matchesSettings('rung', 'Giao diện', 'Rung phản hồi')).toBe(true);
  expect(matchesSettings('zzz', 'Giao diện')).toBe(false);
});
