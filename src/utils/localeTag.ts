/** Locales the app formats dates, times and speech in. */
export type LocaleTag = 'vi-VN' | 'en-US';

/** The formatting locale for an app language: Vietnamese, otherwise English. */
export const localeTag = (language?: string): LocaleTag =>
  language?.startsWith('vi') ? 'vi-VN' : 'en-US';
