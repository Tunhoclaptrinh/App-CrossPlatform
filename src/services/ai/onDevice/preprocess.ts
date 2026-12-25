/**
 * On-device pre-routing for a capture, before anything leaves the phone:
 * rules first (keywords, receipt and photo text), the small local model only
 * when the kind is unclear or a needed value is still empty. It suggests
 * values and asks a question; it never sends, never picks the destination and
 * never changes a value the user wrote.
 */
import { detectIntentCandidates, detectLocalIntent, parseReceiptText } from '@/services/ai/localParser';
import { readPhotoText } from '@/services/evesense/captureDetection';
import { formatVnd } from '@/services/evesense/captureText';
import type { WorkflowField } from '@/services/evesense/workflowFields';
import type { InferredIntent } from '@/types/evesense';
import { findAmounts, findDates, isGroundedValue } from './extractFields';
import { cleanLocalReply, completeWithLocalModel, findInstalledModel } from './localModel';
import type { InstalledModel, LocalCompletion, LocalCompletionMessage } from './localModel';

export const PREPROCESS_TIMEOUT_MS = 15_000;
/** Models good enough to follow a JSON schema; the 135M English model is not. */
const PREPROCESS_PROFILES = new Set(['qwen3-0.6b']);
const MAX_SUGGESTIONS = 4;

export interface PreprocessTask {
  id: string;
  name: string;
  templateId: string;
}

export interface PreprocessInput {
  /** What the user wrote or dictated. */
  text: string;
  /** Text read from the attached photo on the phone, if any. */
  ocrText?: string;
  /** The kind picked on the chip; anything but 'auto' is the user's choice. */
  selectedIntent: InferredIntent;
  templateId?: string;
  /** The user opened one of their own tasks: its kind is not in question. */
  taskLocked?: boolean;
  /** The template form with its current values. */
  form: WorkflowField[];
  /** The plain amount field when there is no template form. */
  amount?: string;
  /** The user's installed tasks; the only kinds the model may pick. */
  tasks: PreprocessTask[];
  /** Amounts the user often enters, offered when the text has none. */
  recentAmounts?: string[];
}

export type PreprocessSuggestion =
  | { kind: 'field'; key: string; label: string; value: string }
  | { kind: 'task'; taskId: string; label: string }
  | { kind: 'intent'; intent: Exclude<InferredIntent, 'auto'> }
  | { kind: 'skip' };

export interface PreprocessQuestion {
  /** Translation key under evesense.preprocess.ask. */
  key: 'amount' | 'amountWhich' | 'kind';
  /** The form field the answer fills; absent for the kind question. */
  field?: string;
}

export interface PreprocessResult {
  intent: InferredIntent;
  /** The task the text looks like (a hint for the question, never applied by itself). */
  taskId?: string;
  confidence: number;
  /** Grounded values for form fields the user has not edited. */
  fields: WorkflowField[];
  /** Needed form keys that are still empty. */
  missing: string[];
  question?: PreprocessQuestion;
  suggestions?: PreprocessSuggestion[];
  source: 'rules' | 'model';
  timedOut?: boolean;
  cancelled?: boolean;
}

export interface PreprocessContext {
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Called right before the model is loaded, so the screen can show it is working. */
  onModelStart?: () => void;
  /** Off: rules only. */
  useModel?: boolean;
  /** Replaceable for tests. */
  findModel?: () => Promise<InstalledModel | undefined>;
  complete?: typeof completeWithLocalModel;
}

export const MONEY_KEYS = ['total', 'amount', 'price'];
const VENDOR_KEYS = ['merchant', 'store', 'vendor'];
const DATE_KEYS = ['date', 'purchase_date'];
export const MONEY_TEMPLATES = new Set([
  'expense', 'ai_invoice', 'expense_evidence', 'split_bill', 'utility_bill', 'debt_note', 'shared_savings', 'price_check',
]);
export const INTENT_TEMPLATES: Record<Exclude<InferredIntent, 'auto'>, string[]> = {
  expense: ['expense', 'ai_invoice', 'expense_evidence', 'split_bill', 'utility_bill', 'shared_savings'],
  inventory: ['inventory', 'stock_count', 'medicine_cabinet', 'warranty_card'],
  calendar: ['calendar', 'follow_up', 'meeting_minutes', 'todo_list'],
  incident: ['field_report', 'maintenance_request', 'incident'],
};

const sourceOf = (input: PreprocessInput) => [input.text, input.ocrText ?? ''].filter(item => item.trim()).join('\n');
const isEmpty = (field: WorkflowField) => !field.value.trim() && !field.edited;

/** The form key that holds the money, or the plain amount when there is no form. */
function moneyKey(input: PreprocessInput): string | undefined {
  return input.form.find(field => MONEY_KEYS.includes(field.key))?.key ?? (input.form.length ? undefined : 'amount');
}

function isMoneyCapture(input: PreprocessInput, intent: InferredIntent) {
  return (
    input.selectedIntent === 'expense' ||
    intent === 'expense' ||
    Boolean(input.taskLocked && input.templateId && MONEY_TEMPLATES.has(input.templateId))
  );
}

function currentValue(input: PreprocessInput, key: string) {
  const field = input.form.find(item => item.key === key);
  if (field) return field.value.trim();
  return key === 'amount' ? (input.amount ?? '').trim() : '';
}

function tasksFor(input: PreprocessInput, candidates: Exclude<InferredIntent, 'auto'>[]) {
  const matching = input.tasks.filter(task => candidates.some(intent => INTENT_TEMPLATES[intent].includes(task.templateId)));
  return (matching.length >= 2 ? matching : input.tasks).slice(0, MAX_SUGGESTIONS);
}

/** Rules only: instant, no model, no I/O. */
export function preprocessWithRules(input: PreprocessInput): PreprocessResult {
  const source = sourceOf(input);
  const locked = input.selectedIntent !== 'auto' || Boolean(input.taskLocked);
  const detected = detectLocalIntent(source);
  const intent = input.selectedIntent !== 'auto' ? input.selectedIntent : detected.intent;
  const confidence = input.selectedIntent !== 'auto' ? 1 : detected.confidence;
  const money = isMoneyCapture(input, intent);
  const receipt = money ? parseReceiptText(input.text) : undefined;
  const textAmounts = findAmounts(input.text);
  const photo = input.ocrText?.trim() ? readPhotoText(input.ocrText) : undefined;
  const amounts = [...new Set([...textAmounts, ...(photo?.amount !== undefined ? [photo.amount] : [])])];
  // One clear amount: a money word or a single figure; several figures need the user.
  const keywordAmount = receipt?.totalAmount !== undefined && textAmounts.includes(receipt.totalAmount) ? receipt.totalAmount : undefined;
  const amount = keywordAmount ?? (textAmounts.length === 1 ? textAmounts[0] : textAmounts.length ? undefined : photo?.amount);
  const dates = findDates(source);

  const fields: WorkflowField[] = [];
  // Every unedited field gets the value the text gives; prefillFields decides what may change.
  for (const field of input.form) {
    if (field.edited) continue;
    let value: string | undefined;
    if (money && MONEY_KEYS.includes(field.key) && amount !== undefined) value = String(amount);
    else if (money && VENDOR_KEYS.includes(field.key) && receipt?.vendor) value = receipt.vendor;
    else if (DATE_KEYS.includes(field.key) && dates.length === 1) value = dates[0];
    if (value !== undefined) fields.push({ ...field, value });
  }

  const missing: string[] = [];
  const key = money ? moneyKey(input) : undefined;
  if (key && !currentValue(input, key) && !(fields.some(field => field.key === key) || (key === 'amount' && amount !== undefined))) {
    missing.push(key);
  }

  const result: PreprocessResult = { intent, confidence, fields, missing, source: 'rules' };
  const candidates = locked ? [] : detectIntentCandidates(source);
  if (candidates.length >= 2) {
    const tasks = tasksFor(input, candidates);
    result.question = { key: 'kind' };
    result.suggestions = [
      ...(tasks.length
        ? tasks.map(task => ({ kind: 'task' as const, taskId: task.id, label: task.name }))
        : candidates.map(item => ({ kind: 'intent' as const, intent: item }))),
      { kind: 'skip' },
    ];
  } else if (key && missing.includes(key)) {
    const offered = amounts.length ? amounts : (input.recentAmounts ?? []).map(Number).filter(value => Number.isFinite(value) && value > 0);
    result.question = { key: amounts.length > 1 ? 'amountWhich' : 'amount', field: key };
    result.suggestions = [
      ...offered.slice(0, MAX_SUGGESTIONS).map(value => ({ kind: 'field' as const, key, label: formatVnd(value), value: String(value) })),
      { kind: 'skip' },
    ];
  }
  return result;
}

/** Reads the first JSON object in the reply; anything unreadable is ignored. */
export function parseModelJson(text: string | undefined): Record<string, unknown> | undefined {
  const cleaned = text ? cleanLocalReply(text) : undefined;
  if (!cleaned) return undefined;
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start < 0 || end <= start) return undefined;
  try {
    const value: unknown = JSON.parse(cleaned.slice(start, end + 1));
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

function modelMessages(input: PreprocessInput, keys: WorkflowField[], tasks: PreprocessTask[]): LocalCompletionMessage[] {
  const fieldList = keys.map(field => `${field.key} (${field.kind})`).join(', ') || 'none';
  const taskList = tasks.map(task => `${task.id} = ${task.name}`).join('; ') || 'none';
  return [
    {
      role: 'system',
      content:
        'Read a short note and reply with JSON only: {"task": task id or null, "fields": {key: value}}. ' +
        'Copy values exactly as written in the note. Use null when the note does not say it. Never guess.',
    },
    { role: 'user', content: 'Tasks: t1 = Chi tiêu; t2 = Đồ vật\nFields: total (number), merchant (text)\nNote: Ăn phở 45000 ở quán Bà Lan' },
    { role: 'assistant', content: '{"task":"t1","fields":{"total":45000,"merchant":"quán Bà Lan"}}' },
    { role: 'user', content: `Tasks: ${taskList}\nFields: ${fieldList}\nNote: ${sourceOf(input)}` },
  ];
}

function responseSchema(keys: WorkflowField[], tasks: PreprocessTask[]) {
  const value = (kind: WorkflowField['kind']) =>
    kind === 'number' ? { type: ['number', 'null'] } : { type: ['string', 'null'] };
  return {
    type: 'json_schema',
    json_schema: {
      strict: true,
      schema: {
        type: 'object',
        properties: {
          task: { enum: [...tasks.map(task => task.id), null] },
          fields: {
            type: 'object',
            properties: Object.fromEntries(keys.map(field => [field.key, value(field.kind)])),
            additionalProperties: false,
          },
        },
        required: ['task', 'fields'],
        additionalProperties: false,
      },
    },
  };
}

/** Applies the model's answer to the rules result, keeping only grounded values. */
export function mergeModelAnswer(
  input: PreprocessInput,
  rules: PreprocessResult,
  answer: Record<string, unknown> | undefined,
  allowedTasks: PreprocessTask[],
): PreprocessResult {
  if (!answer) return rules;
  const source = sourceOf(input);
  const result: PreprocessResult = { ...rules, fields: [...rules.fields], missing: [...rules.missing], source: 'model' };
  const taskId = typeof answer.task === 'string' ? allowedTasks.find(task => task.id === answer.task)?.id : undefined;
  if (taskId) result.taskId = taskId;
  const values = answer.fields && typeof answer.fields === 'object' && !Array.isArray(answer.fields)
    ? (answer.fields as Record<string, unknown>)
    : {};
  const formFields = input.form.length ? input.form : [{ key: 'amount', label: 'amount', kind: 'number' as const, value: input.amount ?? '' }];
  for (const field of formFields) {
    if (!isEmpty(field) || result.fields.some(item => item.key === field.key)) continue;
    const raw = values[field.key];
    if (typeof raw !== 'string' && typeof raw !== 'number') continue;
    const value = String(raw).trim();
    if (!isGroundedValue(value, field.kind, source)) continue;
    const normalized = field.kind === 'number' ? String(Number(value.replace(/[\s.,](?=\d{3}(?!\d))/g, ''))) : value;
    result.fields.push({ ...field, value: normalized });
    result.missing = result.missing.filter(key => key !== field.key);
  }
  if (rules.question?.field && !result.missing.includes(rules.question.field)) {
    delete result.question;
    delete result.suggestions;
  }
  // The model's pick goes first; the user still chooses.
  if (taskId && result.question?.key === 'kind' && result.suggestions) {
    const picked = allowedTasks.find(task => task.id === taskId)!;
    const first: PreprocessSuggestion = { kind: 'task', taskId, label: picked.name };
    result.suggestions = [
      first,
      ...result.suggestions.filter(item => !(item.kind === 'task' && item.taskId === taskId)),
    ].slice(0, MAX_SUGGESTIONS + 1);
  }
  return result;
}

/**
 * Rules, then the local model only when it can help and is installed. One
 * deadline covers loading and generation; timeout, cancel or any failure gives
 * the rules result. Never sends anything anywhere.
 */
export async function preprocessCapture(input: PreprocessInput, ctx: PreprocessContext = {}): Promise<PreprocessResult> {
  const rules = preprocessWithRules(input);
  const needsModel = rules.question !== undefined || rules.missing.length > 0;
  if (ctx.useModel === false || !needsModel || sourceOf(input).trim().length < 3 || ctx.signal?.aborted) return rules;
  const installed = await (ctx.findModel ?? findInstalledModel)().catch(() => undefined);
  if (!installed || !PREPROCESS_PROFILES.has(installed.model.profileId) || ctx.signal?.aborted) return rules;
  const keys = (input.form.length ? input.form : [{ key: 'amount', label: 'amount', kind: 'number' as const, value: input.amount ?? '' }])
    .filter(field => isEmpty(field) && field.kind !== 'json' && field.kind !== 'boolean')
    .filter(field => !rules.fields.some(item => item.key === field.key));
  const tasks = rules.question?.key === 'kind' ? tasksFor(input, detectIntentCandidates(sourceOf(input))) : [];
  if (!keys.length && !tasks.length) return rules;
  ctx.onModelStart?.();
  let completion: LocalCompletion;
  try {
    completion = await (ctx.complete ?? completeWithLocalModel)(installed.path, modelMessages(input, keys, tasks), {
      timeoutMs: ctx.timeoutMs ?? PREPROCESS_TIMEOUT_MS,
      signal: ctx.signal,
      nPredict: 160,
      responseFormat: responseSchema(keys, tasks),
    });
  } catch {
    return rules;
  }
  if (completion.timedOut) return { ...rules, timedOut: true };
  if (completion.cancelled || ctx.signal?.aborted) return { ...rules, cancelled: true };
  return mergeModelAnswer(input, rules, parseModelJson(completion.text), tasks);
}

/** Field values to merge into the capture: only empty, unedited fields or ones this step filled before. */
export function prefillFields(
  form: WorkflowField[],
  suggested: WorkflowField[],
  filledBefore: Record<string, string>,
): WorkflowField[] {
  return suggested.filter(item => {
    const field = form.find(entry => entry.key === item.key);
    if (!field || field.edited) return false;
    const current = field.value.trim();
    return (!current || current === filledBefore[item.key]) && current !== item.value;
  });
}
