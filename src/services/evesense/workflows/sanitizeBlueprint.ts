/**
 * Strips what ties an exported Make / n8n workflow to one account (keys, connection ids,
 * webhooks, resource ids, e-mail addresses) so it can be kept and shared as a template.
 */
export type TemplateProvider = 'make' | 'n8n';

export interface CleanTemplate {
  provider: TemplateProvider;
  name: string;
  text: string;
  /** How many values were removed or replaced. */
  removed: number;
}

export const KEY_PLACEHOLDER = 'DAN_KHOA_VAO_DAY';
export const MAX_TEMPLATE_CHARS = 200_000;

/** Whole branches that only describe the exporting account. */
const DROP_KEYS =
  /^(__IMT\w+__|restore|setupValidation|credentials|webhookId|hook|zone|pinData|instanceId|versionId)$/;
const SECRET_KEYS =
  /(token$|^token|secret|password|passwd|api[-_]?key|authorization|private[-_]?key|^auth(Pass|User)$)/i;
const SECRET_HEADERS = /authorization|api[-_]?key|token|secret|cookie/i;
const RESOURCE_KEYS =
  /^(spreadsheetId|folderId|documentId|fileId|calendarId|channelId|chatId|driveId|teamId|accountId)$/i;

const GEMINI = 'DAN_KHOA_GEMINI_VAO_DAY';
const PRIVATE_CODE = 'DAN_MA_BI_MAT_VAO_DAY';
const WEBHOOK = 'DAN_WEBHOOK_VAO_DAY';
const WEB_APP = 'DAN_ID_UNG_DUNG_WEB';
const PLACEHOLDER = /DAN_[A-Z0-9_]+/g;

/** Gives the same private value the same placeholder, and different values different ones. */
type Holder = (base: string, value: string) => string;
type Pattern = [RegExp, (hold: Holder, match: string, first: string, second: string) => string];

const whole = (base: string, pattern: RegExp): Pattern => [pattern, (hold, match) => hold(base, match)];

const PATTERNS: Pattern[] = [
  whole(GEMINI, /AIza[0-9A-Za-z_-]{30,}/g),
  whole(GEMINI, /AQ\.[0-9A-Za-z_-]{30,}/g),
  whole(KEY_PLACEHOLDER, /\bsk-[A-Za-z0-9_-]{20,}/g),
  whole(KEY_PLACEHOLDER, /\bxox[abprs]-[A-Za-z0-9-]{10,}/g),
  whole(KEY_PLACEHOLDER, /\bgh[pousr]_[A-Za-z0-9]{30,}/g),
  whole(KEY_PLACEHOLDER, /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g),
  whole(KEY_PLACEHOLDER, /\b\d{8,10}:[A-Za-z0-9_-]{35}\b/g),
  [/\bBearer\s+(?!DAN_)([A-Za-z0-9._~+/-]{16,}=*)/g, (hold, _match, value) => `Bearer ${hold(KEY_PLACEHOLDER, value)}`],
  whole(WEBHOOK, /https:\/\/hook\.[a-z0-9]+\.make\.com\/[A-Za-z0-9_-]+/g),
  whole(WEBHOOK, /https:\/\/(?:hooks\.slack\.com|hooks\.zapier\.com|discord(?:app)?\.com\/api\/webhooks)\/[^\s"\\]+/g),
  [/(https:\/\/script\.google\.com\/macros\/s\/)(?!DAN_)([A-Za-z0-9_-]+)/g, (hold, _match, start, id) => `${start}${hold(WEB_APP, id)}`],
  [/([?&](?:key|token|apikey|api_key|access_token|secret)=)(?!DAN_)([^&"\s{\\]+)/gi, (hold, _match, start, value) => `${start}${hold(KEY_PLACEHOLDER, value)}`],
  [/("(?:token|secret|password)"\s*:\s*")(?!\{\{|DAN_)([^"]{6,})(?=")/gi, (hold, _match, start, value) => `${start}${hold(PRIVATE_CODE, value)}`],
  [/("api_?key"\s*:\s*")(?!\{\{|DAN_)([^"]{6,})(?=")/gi, (hold, _match, start, value) => `${start}${hold(KEY_PLACEHOLDER, value)}`],
  [/[A-Za-z0-9._%+-]+@(?!vidu\.com)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, () => 'email@vidu.com'],
];

/** The values a template still needs, in the order they appear. */
export const findPlaceholders = (text: string): string[] => [...new Set(text.match(PLACEHOLDER) ?? [])];

/** Puts the typed values into the JSON text; empty ones stay as placeholders. */
export const fillPlaceholders = (text: string, values: Record<string, string>): string =>
  text.replace(PLACEHOLDER, name => {
    const value = values[name]?.trim();
    return value ? JSON.stringify(value).slice(1, -1) : name;
  });

const isExpression = (value: string) => value.includes('{{') || value.startsWith('=');
const isRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** Node types that start an n8n workflow (webhook, form, schedule, manual, legacy Start...). */
const N8N_TRIGGER = /(?:trigger|\.webhook|\.start)$/i;

/** Error codes a structurally wrong file throws; each has a message in `evesense.workflowTemplates`. */
export const TEMPLATE_SHAPE_ERRORS = [
  'templateEmpty',
  'makeMissingModule',
  'n8nMissingConnections',
  'n8nMissingTrigger',
] as const;

/** Minimum shape Make or n8n needs to import the file; a wrong one throws a clear error code. */
function checkShape(provider: TemplateProvider, parsed: Record<string, unknown>) {
  const list = (provider === 'make' ? parsed.flow : parsed.nodes) as unknown[];
  if (list.length === 0) throw new Error('templateEmpty');
  if (provider === 'make') {
    if (!list.every(item => isRecord(item) && typeof item.module === 'string' && item.module))
      throw new Error('makeMissingModule');
    return;
  }
  if (!isRecord(parsed.connections)) throw new Error('n8nMissingConnections');
  const isTrigger = (node: unknown) => isRecord(node) && typeof node.type === 'string' && N8N_TRIGGER.test(node.type);
  if (!list.some(isTrigger)) throw new Error('n8nMissingTrigger');
}

export function sanitizeBlueprint(raw: string): CleanTemplate {
  if (raw.length > MAX_TEMPLATE_CHARS) throw new Error('templateTooLarge');
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim().replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('invalidTemplate');
  }
  if (!isRecord(parsed)) throw new Error('invalidTemplate');
  const provider: TemplateProvider | undefined = Array.isArray(parsed.flow)
    ? 'make'
    : Array.isArray(parsed.nodes)
    ? 'n8n'
    : undefined;
  if (!provider) throw new Error('invalidTemplate');
  checkShape(provider, parsed);

  let removed = 0;
  const replaced = (before: string, after: string) => {
    if (before !== after) removed += 1;
    return after;
  };
  const held = new Map<string, string>();
  const hold: Holder = (base, value) => {
    const known = held.get(value);
    if (known) return known;
    const taken = new Set([...held.values(), ...findPlaceholders(raw)]);
    let name = base;
    for (let index = 2; taken.has(name); index += 1) name = `${base}_${index}`;
    held.set(value, name);
    return name;
  };
  const text = (value: string) =>
    replaced(
      value,
      PATTERNS.reduce(
        (result, [pattern, to]) =>
          result.replace(pattern, (match: string, first: string, second: string) => to(hold, match, first, second)),
        value,
      ),
    );
  const secret = (value: string, label: string) => {
    if (!value || value.includes('DAN_')) return value;
    if (isExpression(value)) return text(value);
    const scheme = /^(Bearer|Basic|Token)\s+/i.exec(value)?.[0] ?? '';
    const base = /goog/i.test(label) ? GEMINI : /token|secret|pass/i.test(label) ? PRIVATE_CODE : KEY_PLACEHOLDER;
    return replaced(value, `${scheme}${hold(base, value.slice(scheme.length))}`);
  };

  const walk = (value: unknown, depth: number): unknown => {
    if (depth > 60) throw new Error('invalidTemplate');
    if (typeof value === 'string') return text(value);
    if (Array.isArray(value)) return value.map(item => walk(item, depth + 1));
    if (!isRecord(value)) return value;
    const result: Record<string, unknown> = {};
    // A header written as { name, value } hides the key name one level up.
    const secretHeader = typeof value.name === 'string' && SECRET_HEADERS.test(value.name);
    for (const [key, item] of Object.entries(value)) {
      if (DROP_KEYS.test(key)) {
        removed += 1;
      } else if (typeof item === 'string' && (SECRET_KEYS.test(key) || (key === 'value' && secretHeader))) {
        result[key] = secret(item, key === 'value' ? String(value.name) : key);
      } else if (RESOURCE_KEYS.test(key) && typeof item === 'string') {
        result[key] = !item || item === '/' ? item : isExpression(item) ? text(item) : replaced(item, '');
      } else if (RESOURCE_KEYS.test(key) && isRecord(item) && typeof item.value === 'string') {
        // n8n "resource locator": the id plus a cached title and link.
        removed += item.value && !isExpression(item.value) ? 1 : 0;
        result[key] = { __rl: true, mode: 'list', value: isExpression(item.value) ? item.value : '' };
      } else {
        result[key] = walk(item, depth + 1);
      }
    }
    return result;
  };

  const clean = walk(parsed, 0) as Record<string, unknown>;
  const name = typeof clean.name === 'string' ? clean.name.trim().slice(0, 100) : '';
  return { provider, name, text: JSON.stringify(clean, null, 2), removed };
}
