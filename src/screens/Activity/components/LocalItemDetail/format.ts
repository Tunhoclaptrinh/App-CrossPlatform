export const formatMoment = (value: number | string | Date, language: string) =>
  new Date(value).toLocaleString(language.startsWith('vi') ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
