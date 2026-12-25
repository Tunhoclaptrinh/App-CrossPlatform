import { findAmounts } from '@/services/ai/onDevice/extractFields';
import { MONEY_KEYS } from '@/services/ai/onDevice/preprocess';
import { formatVnd, maskSensitive } from '@/services/evesense/captureText';
import type { RouterFieldSpec, RouterRequestInput, RouterTaskSpec, RouterUserPayload } from './2-request';
import { parseRouterResponse, type ROUTER_ACTIONS } from './3-schema';
import { plainText } from '../shared/text';

export type RouterAction = (typeof ROUTER_ACTIONS)[number];

export interface RouterFieldValue {
  key: string;
  value: string;
  evidence: string;
}

export type RouterOption =
  | { kind: 'task'; taskId: string; label: string }
  | { kind: 'field'; key: string; value: string; label: string };

export interface RouterDecision {
  action: RouterAction;
  taskId: string | null;
  confidence: number;
  fields: RouterFieldValue[];
  missing: string[];
  question: string | null;
  askField: string | null;
  options: RouterOption[];
  reply: string | null;
  language: 'vi' | 'en';
  correctsPrevious?: boolean;
  rewrittenText?: string;
}

export interface ValidationContext {
  tasks: RouterTaskSpec[];
  selectedTaskId?: string | null;
  offerSwitch?: boolean;
  sources: string[];
  appLanguage: 'vi' | 'en';
  previousTaskId?: string | null;
}

export function routerContext(input: RouterRequestInput, sent: RouterUserPayload): ValidationContext {
  return {
    tasks: input.tasks,
    selectedTaskId: input.selectedTaskId,
    offerSwitch: input.offerSwitch,
    sources: [sent.capture.text, sent.capture.photo_text, ...sent.conversation.filter(turn => turn.role === 'user').map(turn => turn.text)],
    appLanguage: input.appLanguage,
    previousTaskId: sent.previous_capture?.task_id ?? null,
  };
}

export const MIN_ROUTE_CONFIDENCE = 0.6;
export const MAX_QUESTION = 120;
export const MAX_REPLY = 240;
export const MAX_OPTIONS = 4;
const MAX_CHAT_OPTIONS = 3;
const MAX_EVIDENCE = 200;

export function cleanText(text: unknown, limit: number): string | null {
  if (typeof text !== 'string') return null;
  const cleaned = maskSensitive(
    text
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/[*_`~#>|]/g, '')
      .replace(/^\s*[-•]\s+/gm, '')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^["“'](.*)["”']$/, '$1')
      .trim(),
  );
  if (!cleaned) return null;
  return cleaned.length > limit ? `${cleaned.slice(0, limit - 1).trimEnd()}…` : cleaned;
}

export function readAmounts(text: string): number[] {
  const found = new Set(findAmounts(text));
  const flat = plainText(text);
  for (const match of flat.matchAll(/(?<![\d.,])(\d{1,4})(?:[.,](\d{1,3}))?\s?(?:tr|trieu)(?![a-z])\s?(\d{1,3})?(?!\d)/g)) {
    const whole = Number(match[1]);
    const fraction = match[2] ?? match[3];
    const part = fraction ? Number(fraction) * 10 ** (6 - fraction.length) : 0;
    const value = whole * 1_000_000 + part;
    if (Number.isFinite(value) && value > 0) found.add(value);
  }
  return [...found];
}

function amountOf(value: string): number | undefined {
  const compact = value.replace(/\s/g, '');
  if (/^\d+$/.test(compact)) return Number(compact);
  const amounts = readAmounts(value);
  return amounts.length === 1 ? amounts[0] : undefined;
}

const isDate = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const isDateTime = (value: string) => {
  const [date, time, ...rest] = value.split(' ');
  return !rest.length && isDate(date) && (time === undefined || isTime(time));
};

const isMoneyField = (field: RouterFieldSpec) => field.kind === 'number' && MONEY_KEYS.includes(field.key);

function groundedIn(sources: string[], text: string): boolean {
  const needle = plainText(text);
  return Boolean(needle) && needle.length <= MAX_EVIDENCE && sources.some(source => plainText(source).includes(needle));
}

function valueMatchesEvidence(field: RouterFieldSpec, value: string, evidence: string): boolean {
  if (field.kind === 'number') {
    const amount = amountOf(value);
    if (amount === undefined) return false;
    if (readAmounts(evidence).includes(amount)) return true;
    return plainText(evidence).split(/[^a-z0-9]+/).includes(String(amount));
  }
  if (field.kind === 'date') return isDate(value);
  if (field.kind === 'time') return isTime(value);
  return plainText(evidence).includes(plainText(value)) || isDateTime(value) || isTime(value);
}

function groundedAmounts(sources: string[]): Set<number> {
  const amounts = [...new Set(sources.flatMap(readAmounts))];
  const allowed = new Set(amounts);
  for (let i = 0; i < amounts.length; i += 1) {
    for (let j = i + 1; j < amounts.length; j += 1) allowed.add(amounts[i] + amounts[j]);
  }
  if (amounts.length > 2) allowed.add(amounts.reduce((sum, value) => sum + value, 0));
  return allowed;
}

function taskOptions(raw: unknown[], tasks: RouterTaskSpec[], limit: number): RouterOption[] {
  const picked: RouterOption[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const name = plainText(item);
    const task = tasks.find(entry => plainText(entry.name) === name || entry.id === item);
    if (task && !picked.some(option => option.kind === 'task' && option.taskId === task.id)) {
      picked.push({ kind: 'task', taskId: task.id, label: task.name });
    }
  }
  return picked.slice(0, limit);
}

function fieldOptions(raw: unknown[], field: RouterFieldSpec, sources: string[]): RouterOption[] {
  const picked: RouterOption[] = [];
  const amounts = field.kind === 'number' ? groundedAmounts(sources) : undefined;
  for (const item of raw) {
    if (typeof item !== 'string' || !item.trim()) continue;
    let option: RouterOption | undefined;
    if (amounts) {
      const amount = amountOf(item);
      if (amount !== undefined && amounts.has(amount)) {
        option = { kind: 'field', key: field.key, value: String(amount), label: isMoneyField(field) ? formatVnd(amount) : String(amount) };
      }
    } else if (groundedIn(sources, item)) {
      const value = cleanText(item, MAX_QUESTION);
      if (value) option = { kind: 'field', key: field.key, value, label: value };
    }
    const value = option?.kind === 'field' ? option.value : undefined;
    if (option && !picked.some(entry => entry.kind === 'field' && entry.value === value)) picked.push(option);
  }
  return picked.slice(0, MAX_OPTIONS);
}

function taskChoice(tasks: RouterTaskSpec[], first: string | null): RouterOption[] {
  const ordered = first ? [...tasks.filter(task => task.id === first), ...tasks.filter(task => task.id !== first)] : tasks;
  return ordered.slice(0, MAX_OPTIONS).map(task => ({ kind: 'task' as const, taskId: task.id, label: task.name }));
}

export function validateRouterResponse(raw: unknown, ctx: ValidationContext): RouterDecision | undefined {
  const answer = parseRouterResponse(raw, { taskIds: ctx.tasks.map(task => task.id), appLanguage: ctx.appLanguage });
  if (!answer) return undefined;
  const installed = (id: string | null | undefined) => (id && ctx.tasks.some(task => task.id === id) ? id : null);
  const selected = installed(ctx.selectedTaskId);
  let action: RouterAction = answer.action;
  let taskId = selected ?? installed(answer.task_id);
  let confidence = selected ? 1 : Math.min(1, Math.max(0, answer.confidence));
  const previous = installed(ctx.previousTaskId);
  if (answer.corrects_previous && previous && !selected && answer.action !== 'chat' && answer.action !== 'none') {
    return {
      action: 'route', taskId: previous, confidence: 1, fields: [], missing: [], question: null, askField: null,
      options: [], reply: null, language: answer.language, correctsPrevious: true,
    };
  }
  // With offerSwitch, a clear route to another task while one is selected becomes an offer to switch, as the prompt asks.
  const elsewhere = installed(answer.task_id);
  if (selected && ctx.offerSwitch && answer.action === 'route' && elsewhere && elsewhere !== selected && answer.confidence >= MIN_ROUTE_CONFIDENCE) {
    return {
      action: 'ask', taskId: selected, confidence: 1, fields: [], missing: [], question: null, askField: null,
      options: taskChoice(ctx.tasks, elsewhere), reply: null, language: answer.language,
    };
  }
  const task = ctx.tasks.find(entry => entry.id === taskId);

  const fields: RouterFieldValue[] = [];
  if (task && (action === 'route' || action === 'ask')) {
    for (const { key, value, evidence } of answer.fields) {
      const spec = task.fields.find(field => field.key === key);
      const text = value.trim();
      if (!spec || !text || fields.some(field => field.key === key)) continue;
      if (!groundedIn(ctx.sources, evidence) || !valueMatchesEvidence(spec, text, evidence)) continue;
      const normalized = spec.kind === 'number' ? String(amountOf(text)) : text.slice(0, MAX_QUESTION);
      fields.push({ key, value: normalized, evidence: evidence.trim() });
    }
  }
  const missing = task
    ? [...new Set(answer.missing.filter(key => task.fields.some(field => field.key === key) && !fields.some(field => field.key === key)))]
    : [];

  let question: string | null = null;
  let askField: string | null = null;
  let options: RouterOption[] = [];
  let reply: string | null = null;

  const guess = taskId;
  if (action === 'route' && (!taskId || confidence < MIN_ROUTE_CONFIDENCE)) {
    action = 'ask';
    taskId = null;
    confidence = Math.min(confidence, MIN_ROUTE_CONFIDENCE);
    fields.length = 0;
    missing.length = 0;
  }
  if (action === 'ask') {
    const fieldSpec = task && answer.ask_field ? task.fields.find(field => field.key === answer.ask_field) : undefined;
    question = cleanText(answer.question, MAX_QUESTION);
    const amounts = fieldSpec && isMoneyField(fieldSpec) && !fields.some(field => field.key === fieldSpec.key)
      ? [...new Set(ctx.sources.flatMap(readAmounts))]
      : [];
    if (fieldSpec && amounts.length === 1) {
      const evidence = ctx.sources.find(source => readAmounts(source).includes(amounts[0])) ?? '';
      fields.push({ key: fieldSpec.key, value: String(amounts[0]), evidence: evidence.trim().slice(0, MAX_EVIDENCE) });
    }
    if (fieldSpec && fields.some(field => field.key === fieldSpec.key)) {
      const index = missing.indexOf(fieldSpec.key);
      if (index >= 0) missing.splice(index, 1);
      question = null;
      if (taskId && (selected || confidence >= MIN_ROUTE_CONFIDENCE)) action = 'route';
      else options = taskChoice(ctx.tasks, taskId);
    } else if (fieldSpec) {
      askField = fieldSpec.key;
      options = fieldOptions(answer.options, fieldSpec, ctx.sources);
    } else if (selected) {
      // The prompt asks this way when the content clearly belongs to another task: keep that offer.
      const named = taskOptions(answer.options, ctx.tasks, MAX_OPTIONS);
      if (ctx.offerSwitch && named[0]?.kind === 'task' && named[0].taskId !== selected) options = named;
      else {
        action = 'route';
        question = null;
      }
    } else {
      const named = taskOptions(answer.options, ctx.tasks, MAX_OPTIONS);
      options = named.length >= 2 ? named : taskChoice(ctx.tasks, guess ?? (named[0]?.kind === 'task' ? named[0].taskId : null));
      if (answer.action === 'route') question = null;
    }
  }
  if (action === 'chat') {
    reply = cleanText(answer.reply, MAX_REPLY);
    options = taskOptions(answer.options, ctx.tasks, MAX_CHAT_OPTIONS);
    if (!reply) action = 'none';
  }
  if (action === 'chat' || action === 'none') {
    taskId = selected;
    fields.length = 0;
    missing.length = 0;
    if (action === 'none') options = [];
  }
  return { action, taskId, confidence, fields, missing, question, askField, options, reply, language: answer.language };
}
