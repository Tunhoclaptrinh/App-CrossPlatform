import { localeTag } from '@/utils/localeTag';
export const formatMoment = (value: number | string | Date, language: string) =>
  new Date(value).toLocaleString(localeTag(language), {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
