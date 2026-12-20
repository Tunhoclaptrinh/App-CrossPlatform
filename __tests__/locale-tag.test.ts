import { localeTag } from '@/utils';

describe('localeTag', () => {
  it.each([
    ['vi', 'vi-VN'],
    ['vi-VN', 'vi-VN'],
    ['en', 'en-US'],
    ['en-GB', 'en-US'],
    ['fr', 'en-US'],
    ['', 'en-US'],
    [undefined, 'en-US'],
  ])('formats %p as %s', (language, tag) => {
    expect(localeTag(language)).toBe(tag);
  });

  it('only matches Vietnamese at the start', () => {
    expect(localeTag('xvi')).toBe('en-US');
  });

  it('gives a locale Intl accepts', () => {
    const at = new Date(2026, 11, 20, 20, 5);
    expect(at.toLocaleTimeString(localeTag('vi'), { hour: '2-digit', minute: '2-digit' })).toContain('20:05');
    expect(() => at.toLocaleString(localeTag('en'))).not.toThrow();
  });
});
