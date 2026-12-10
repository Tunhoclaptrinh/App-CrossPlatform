const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();

/** Accent-insensitive: "ngon ngu" finds "Ngôn ngữ". An empty query matches everything. */
export function matchesSettings(query: string, ...texts: string[]): boolean {
  const needle = fold(query.trim());
  return !needle || texts.some(text => fold(text).includes(needle));
}
