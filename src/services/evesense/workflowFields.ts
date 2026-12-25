import { maskSensitive } from './captureText';

/** Bounded, declarative form data. Workflow responses never supply executable UI. */
export type WorkflowFieldKind = 'text' | 'number' | 'date' | 'boolean' | 'json';
export interface WorkflowField {
  key: string;
  label: string;
  kind: WorkflowFieldKind;
  value: string;
  required?: boolean;
  choices?: string[];
  /** An explicit user correction wins over later AI suggestions. */
  edited?: boolean;
}
export const MAX_CAPTURE_FIELDS = 64;
export const MAX_FIELD_VALUE = 4000;
const KINDS: WorkflowFieldKind[] = ['text', 'number', 'date', 'boolean', 'json'];
const BLOCKED = new Set(['__proto__', 'prototype', 'constructor', 'custom', 'workflow']);
export const safeFieldKey = (key: string) => /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(key) && !BLOCKED.has(key) &&
  !/(?:^|_)(?:token|secret|password|authorization|api_key|webhook)(?:_|$)/i.test(key.replace(/([a-z])([A-Z])/g, '$1_$2'));
const object = (value: unknown): Record<string, unknown> | undefined =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined;

function safeValue(value: unknown, depth = 0, budget = { left: 512 }): boolean {
  if (depth > 5 || --budget.left < 0) return false;
  if (value === null || typeof value === 'boolean') return true;
  if (typeof value === 'number') return Number.isFinite(value);
  if (typeof value === 'string') return value.length <= MAX_FIELD_VALUE;
  if (Array.isArray(value)) return value.length <= MAX_CAPTURE_FIELDS && value.every(item => safeValue(item, depth + 1, budget));
  const record = object(value);
  return Boolean(record && Object.keys(record).length <= MAX_CAPTURE_FIELDS &&
    Object.entries(record).every(([key, item]) => safeFieldKey(key) && safeValue(item, depth + 1, budget)));
}
export function fieldValue(field: WorkflowField): unknown {
  const text = field.value.trim();
  if (!text) return null;
  if (field.kind === 'number') return Number(text);
  if (field.kind === 'boolean') return text === 'true';
  if (field.kind === 'json') return JSON.parse(text);
  return field.value;
}
export function fieldError(field: WorkflowField): 'required' | 'number' | 'date' | 'json' | 'choice' | undefined {
  const text = field.value.trim();
  if (!text) return field.required ? 'required' : undefined;
  if (field.choices?.length && !field.choices.includes(text)) return 'choice';
  if (field.kind === 'number' && (!/^-?\d+(?:\.\d+)?$/.test(text) || !Number.isFinite(Number(text)))) return 'number';
  if (field.kind === 'date' && (!/^\d{4}-\d{2}-\d{2}$/.test(text) ||
    Number.isNaN(Date.parse(text)) || new Date(text).toISOString().slice(0, 10) !== text)) return 'date';
  if (field.kind === 'boolean' && text !== 'true' && text !== 'false') return 'choice';
  if (field.kind === 'json') {
    try { if (!safeValue(JSON.parse(text))) return 'json'; } catch { return 'json'; }
  }
  return undefined;
}

/** Accept `fields` or the existing n8n `data` map, with an optional `fieldSchema`. */
export function parseWorkflowFields(response: unknown): WorkflowField[] {
  const reply = object(response);
  if (!reply) return [];
  const values = object(reply.fields) ?? object(reply.data) ?? {};
  const schemas = Array.isArray(reply.fieldSchema) ? reply.fieldSchema.slice(0, MAX_CAPTURE_FIELDS) : [];
  const definitions = new Map<string, Record<string, unknown>>();
  for (const value of schemas) {
    const spec = object(value);
    const key = spec?.key;
    if (typeof key === 'string' && safeFieldKey(key)) definitions.set(key, spec!);
  }
  const missing = Array.isArray(reply.missing) ? reply.missing.filter((key): key is string => typeof key === 'string' && safeFieldKey(key)) : [];
  const keys = [...new Set([...definitions.keys(), ...Object.keys(values), ...missing])].filter(safeFieldKey).slice(0, MAX_CAPTURE_FIELDS);
  return keys.flatMap(key => {
    const spec = definitions.get(key) ?? {};
    const raw = Object.hasOwn(values, key) ? values[key] : null;
    if (!safeValue(raw)) return [];
    const inferred = raw !== null && typeof raw === 'object' ? 'json' : typeof raw === 'number' ? 'number' : typeof raw === 'boolean' ? 'boolean' : 'text';
    const kind = KINDS.includes(spec.type as WorkflowFieldKind) ? spec.type as WorkflowFieldKind : inferred;
    const value = raw == null ? '' : typeof raw === 'object' ? JSON.stringify(raw, null, 2) : String(raw);
    if (value.length > MAX_FIELD_VALUE) return [];
    const label = typeof spec.label === 'string' && spec.label.trim() ? spec.label.trim().slice(0, 80) : key.replace(/_/g, ' ');
    const choices = Array.isArray(spec.options)
      ? [...new Set(spec.options.filter((item): item is string => typeof item === 'string' && item.length <= 200))].slice(0, 20)
      : undefined;
    return [{ key, label, kind, value, required: spec.required === true || missing.includes(key), ...(choices?.length ? { choices } : {}) }];
  });
}

export function mergeWorkflowFields(current: WorkflowField[], incoming: WorkflowField[]): WorkflowField[] {
  const next = new Map(current.map(field => [field.key, field]));
  for (const field of incoming) {
    const previous = next.get(field.key);
    next.set(field.key, {
      ...previous, ...field,
      label: previous && field.label === field.key.replace(/_/g, ' ') ? previous.label : field.label,
      kind: previous && field.kind === 'text' ? previous.kind : field.kind,
      ...((field.choices ?? previous?.choices) ? { choices: field.choices ?? previous?.choices } : {}),
      ...(previous?.edited ? { value: previous.value, edited: true } : {}),
    });
  }
  return [...next.values()].slice(0, MAX_CAPTURE_FIELDS);
}

export const standardFieldKey = (key: string): 'amount' | 'vendor' | 'category' | 'location' | undefined =>
  key === 'total' || key === 'amount' ? 'amount' : key === 'merchant' || key === 'vendor' ? 'vendor'
    : key === 'category' || key === 'location' ? key : undefined;

/** Preserve old custom fields and metadata for queues while exposing typed workflow keys. */
export function captureFieldValues(fields: import('./captureDrafts').CaptureFields): Record<string, unknown> {
  const values: Record<string, unknown> = { ...fields };
  for (const field of fields.workflow ?? []) {
    if (!safeFieldKey(field.key)) continue;
    const standard = standardFieldKey(field.key);
    const value = standard && fields[standard] !== undefined ? { ...field, value: fields[standard]! } : field;
    // An empty field is not an answer: sending it as "" would read as "confirmed empty".
    if (!value.value.trim()) continue;
    if (!fieldError(value)) values[field.key] = fieldValue(value);
  }
  return values;
}

export function hasCaptureFieldContent(fields: import('./captureDrafts').CaptureFields | undefined): boolean {
  return Boolean(fields && (fields.amount || fields.vendor || fields.category || fields.location ||
    fields.custom?.some(field => field.value.trim()) || fields.workflow?.some(field => field.value.trim())));
}
export function captureFieldsError(fields: import('./captureDrafts').CaptureFields): string | undefined {
  for (const field of fields.workflow ?? []) {
    const standard = standardFieldKey(field.key);
    const value = standard && fields[standard] !== undefined ? { ...field, value: fields[standard]! } : field;
    if (fieldError(value)) return field.label;
  }
  return undefined;
}

export function mergeCaptureFields(
  current: import('./captureDrafts').CaptureFields,
  incoming: WorkflowField[],
  authoritative = false,
): import('./captureDrafts').CaptureFields {
  const previousFields = authoritative ? current.workflow?.map(field => ({ ...field, edited: false })) : current.workflow;
  const next = { ...current, workflow: mergeWorkflowFields(previousFields ?? [], incoming) };
  for (const field of incoming) {
    const key = standardFieldKey(field.key);
    const previous = previousFields?.find(item => standardFieldKey(item.key) === key);
    if (key && (authoritative || (!previous?.edited && !(previous === undefined && current[key] !== undefined))) && !fieldError(field)) next[key] = field.value;
  }
  return next;
}

/** Mask string values without breaking the syntax or number types of structured data. */
export function maskWorkflowField(field: WorkflowField): WorkflowField {
  const mask = (value: unknown): unknown => {
    if (typeof value === 'string') return maskSensitive(value);
    if (Array.isArray(value)) return value.map(mask);
    const entry = object(value);
    return entry ? Object.fromEntries(Object.entries(entry).map(([key, item]) => [key, mask(item)])) : value;
  };
  if (field.kind === 'json' && field.value && !fieldError(field)) {
    return { ...field, value: JSON.stringify(mask(fieldValue(field))) };
  }
  return field.kind === 'text' ? { ...field, value: maskSensitive(field.value) } : field;
}
