/**
 * Small, rule-based readers for the values a capture form needs (amounts,
 * dates, words) and the grounding check every on-device suggestion must pass:
 * a value is only kept when it can be found in the note or the photo text.
 */
import type { WorkflowFieldKind } from '@/services/evesense/workflowFields';

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

const MIN_AMOUNT = 1000;
const MAX_AMOUNT = 1e12;

/**
 * Money written in the text: grouped (175.000), with a currency (65000 đồng),
 * short (45k), after a money word (tổng 175000) or a bare 5–9 digit number.
 * Years, phone numbers and small counts ("3 cái hộp") are not amounts.
 */
export function findAmounts(text: string): number[] {
  const flat = plain(text);
  const found: number[] = [];
  const add = (value: number) => {
    if (Number.isFinite(value) && value >= MIN_AMOUNT && value < MAX_AMOUNT && !found.includes(value)) found.push(value);
  };
  // Dates are removed first so 12/03/2026 never reads as 2026 đồng.
  const withoutDates = flat.replace(/\b\d{1,4}[/-]\d{1,2}[/-]\d{1,4}\b/g, ' ');
  const patterns: { pattern: RegExp; read: (match: RegExpMatchArray) => number }[] = [
    { pattern: /(?<![\d.,])(\d{1,3}(?:[.,]\d{3})+)(?![\d.,]*\d)/g, read: m => Number(m[1].replace(/[.,]/g, '')) },
    { pattern: /(?<![\d.,])(\d+(?:[.,]\d+)?)\s?k\b/g, read: m => Math.round(Number(m[1].replace(',', '.')) * 1000) },
    { pattern: /(?<![\d.,])(\d{4,12})\s?(?:d\b|dong\b|vnd\b)/g, read: m => Number(m[1]) },
    { pattern: /(?<![\d.,])(\d{5,9})(?![\d.,]*\d)/g, read: m => Number(m[1]) },
  ];
  for (const { pattern, read } of patterns) {
    for (const match of withoutDates.matchAll(pattern)) add(read(match));
  }
  return found;
}

/** Dates in the text as YYYY-MM-DD (day first, as written in Vietnam). */
export function findDates(text: string): string[] {
  const found: string[] = [];
  const add = (year: number, month: number, day: number) => {
    const fullYear = year < 100 ? 2000 + year : year;
    const iso = `${String(fullYear).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const parsed = new Date(`${iso}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === iso && !found.includes(iso)) found.push(iso);
  };
  for (const match of text.matchAll(/\b(\d{4})[/-](\d{1,2})[/-](\d{1,2})\b/g)) add(Number(match[1]), Number(match[2]), Number(match[3]));
  for (const match of text.matchAll(/\b(\d{1,2})[/-](\d{1,2})[/-](\d{2}|\d{4})\b/g)) add(Number(match[3]), Number(match[2]), Number(match[1]));
  return found;
}

function words(text: string): string[] {
  return plain(text)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

const MAX_TEXT_VALUE = 120;

/**
 * True when a suggested value comes from the source text: an amount or date
 * found there, or text whose every word is in it (accents ignored). Anything
 * else, including structured JSON, is treated as invented.
 */
export function isGroundedValue(value: string, kind: WorkflowFieldKind, source: string): boolean {
  const text = value.trim();
  if (!text || !source.trim()) return false;
  if (kind === 'number') {
    const amount = Number(text.replace(/[\s.,](?=\d{3}(?!\d))/g, ''));
    if (!Number.isFinite(amount)) return false;
    if (findAmounts(source).includes(amount)) return true;
    // Small counts (quantity, months) must appear as written.
    return words(source).includes(String(amount));
  }
  if (kind === 'date') return findDates(source).includes(text);
  if (kind !== 'text' || text.length > MAX_TEXT_VALUE) return false;
  const sourceWords = new Set(words(source));
  const valueWords = words(text);
  return valueWords.length > 0 && valueWords.every(word => sourceWords.has(word));
}
