import type { TFunction } from 'i18next';
import type { EveSenseTemplateId, InferredIntent, RoutingMode } from '@/types/evesense';
import { resolveIntent } from '@/services/evesense/intentRouter';
import { parseReceiptText } from '@/services/ai/localParser';
import { formatVnd } from '@/services/evesense/captureText';
import { nextReminderTime } from '@/services/evesense/quickReminder';
import { normalizeVoice } from './useHandsFree';

export interface SpeakerReview {
  templateId: EveSenseTemplateId;
  intent: InferredIntent;
  amount?: number;
}
export type SpeakerRequest =
  | { kind: 'review'; text: string; summary: string; review: SpeakerReview }
  | { kind: 'reminder'; text: string; summary: string; at: number; createdAt: number; quick: boolean }
  | { kind: 'activity'; text: string; summary: string }
  | { kind: 'readDraft' }
  | { kind: 'discardDraft' }
  | { kind: 'clarify'; message: string }
  | { kind: 'unknown' };

/** A prefix only: a wake word quoted in the middle of a note is ordinary content. */
export function withoutWakePrefix(text: string, wakeWord: string): string | undefined {
  const words = text.trim().split(/\s+/);
  const wake = normalizeVoice(wakeWord).split(' ');
  if (!wakeWord.trim() || normalizeVoice(words.slice(0, wake.length).join(' ')) !== wake.join(' ')) return undefined;
  return words.slice(wake.length).join(' ').trim();
}

/** Adapt the small supported command vocabulary to the existing intent/receipt parsers. */
export function speakerRequest(text: string, routing: RoutingMode, t: TFunction, now = new Date()): SpeakerRequest {
  const normalized = normalizeVoice(text);
  if (/^(doc lai ban nhap|read (?:the )?draft)$/.test(normalized)) return { kind: 'readDraft' };
  if (/^(huy ban nhap|bo ban nhap|discard (?:the )?draft)$/.test(normalized)) return { kind: 'discardDraft' };
  if (/^(xem hoat dong(?: hom nay)?|show (?:today s )?activity)$/.test(normalized)) {
    return { kind: 'activity', text, summary: t('evesense.speaker.confirmActivity') };
  }
  if (/^(nhac toi|dat nhac|remind me)\b/.test(normalized)) {
    const evening = /\b(?:8 gio toi|8h toi|20 gio|20h|20:00|8 ?pm)\b/.test(normalized);
    if (!evening && /\d/.test(normalized)) return { kind: 'unknown' };
    const next = nextReminderTime(now).at;
    const at = evening ? new Date(now.getFullYear(), now.getMonth(), now.getDate(), 20) : next;
    if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
    const time = at.toLocaleString(t('evesense.speaker.locale'), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    return { kind: 'reminder', text, at: at.getTime(), createdAt: now.getTime(), quick: at.getTime() === next.getTime(),
      summary: t('evesense.speaker.confirmReminder', { time, note: text.slice(0, 300) }) };
  }
  const canonical = text
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:nghìn|ngàn|nghin|ngan|thousand)\b/gi, '$1k')
    .replace(/(\d+(?:[.,]\d+)?)\s*(?:triệu|trieu|million)\b/gi, (_match, value: string) => `${Number(value.replace(',', '.')) * 1_000_000} đồng`);
  const expense = /^(?:ghi )?(?:chi tieu|expense)\b/.test(normalized);
  const detection = resolveIntent(routing, expense ? 'expense' : 'auto', canonical);
  const debt = /^(ghi no|cho vay|ghi cho vay|toi cho vay|debt|lend)\b/.test(normalized);
  if (expense || detection.intent === 'expense' || debt) {
    const amount = parseReceiptText(canonical).totalAmount;
    if (!amount || !Number.isSafeInteger(amount) || amount <= 0) return { kind: 'clarify', message: t('evesense.speaker.needAmount') };
    const note = canonical.replace(/^(?:ghi\s+)?(?:chi\s+ti[eê]u|chi tieu|expense)\s*/i, '')
      .replace(/\d[\d.,]*\s*(?:k|đồng|dong|vnd|đ)?/i, '').trim();
    const digits = formatVnd(amount).replace(/ đ$/, '');
    const spokenAmount = `${t('evesense.speaker.locale') === 'vi-VN' ? digits : digits.replace(/\./g, ',')} ${t('evesense.speaker.currency')}`;
    return { kind: 'review', text: canonical, review: { templateId: debt ? 'debt_note' : 'expense', intent: debt ? 'auto' : 'expense', amount },
      summary: t(debt ? 'evesense.speaker.confirmDebt' : 'evesense.speaker.confirmExpense', { amount: spokenAmount, note: note.slice(0, 300) }) };
  }
  if (/^(ghi nhanh|ghi nhat ky|nhat ky|journal|note)\b/.test(normalized)) {
    const note = text.replace(/^(ghi\s+nhanh|ghi\s+nh[aậ]t\s+k[yý]|nh[aậ]t\s+k[yý]|journal|note)\s*/i, '').trim();
    if (!note) return { kind: 'clarify', message: t('evesense.speaker.needContent') };
    return { kind: 'review', text: note, review: { templateId: 'conversation_journal', intent: 'auto' },
      summary: t('evesense.speaker.confirmJournal', { note: note.slice(0, 300) }) };
  }
  return { kind: 'unknown' };
}
