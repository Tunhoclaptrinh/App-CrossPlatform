/**
 * Builds the request the cloud intake router sends to OpenAI. Only text goes
 * out: what the user wrote, the text read from a photo on the phone (both with
 * long digit runs masked), the task names, their "when to use" descriptions
 * (masked the same way) and their field names. Never the
 * photo, the audio or any connection detail.
 */
import { maskSensitive } from '@/services/evesense/captureText';
import { ROUTER_MODEL, ROUTER_PROMPT } from './1-prompt';
import { routerResponseSchema } from './3-schema';
import { formatMessages } from '../shared/template';

export const ROUTER_URL = 'https://api.openai.com/v1/chat/completions';
export const ROUTER_MODEL_URL = `https://api.openai.com/v1/models/${ROUTER_MODEL}`;
export const ROUTER_MAX_TOKENS = 400;
/** Earlier questions and answers kept for the next call. */
export const ROUTER_MAX_TURNS = 6;
const MAX_TEXT = 2000;
const MAX_PHOTO_TEXT = 1500;
const MAX_TURN_TEXT = 300;
/** Same limit as the task editor's "When to use" field. */
export const ROUTER_MAX_DESCRIPTION = 200;
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** `time` is a field the router may fill even when the form has no such kind (a calendar without a form). */
export type RouterFieldKind = 'text' | 'number' | 'date' | 'time';

export interface RouterFieldSpec {
  key: string;
  label: string;
  required: boolean;
  kind: RouterFieldKind;
}

export interface RouterTaskSpec {
  id: string;
  name: string;
  /** A short family name (expense, calendar, inventory, incident) or the template id. */
  kind: string;
  /** When to use this task: the user's own words, else the template summary or the profile hint. */
  description: string;
  fields: RouterFieldSpec[];
}

export interface RouterTurn {
  role: 'assistant' | 'user';
  text: string;
}

/** The capture sent just before: its task, what the user wrote and what the workflow answered. */
export interface RouterPrevious {
  taskId: string;
  text: string;
  result?: string;
}

export interface RouterRequestInput {
  tasks: RouterTaskSpec[];
  selectedTaskId?: string | null;
  text: string;
  photoText?: string;
  hasPhoto?: boolean;
  hasAudio?: boolean;
  conversation?: RouterTurn[];
  /** What was sent just before in this chat, so a correction of it can be recognised. */
  previous?: RouterPrevious;
  /** Earlier messages of this chat (already sent to a workflow), read by the rewrite step only. */
  history?: RouterTurn[];
  /** The rewrite step's standalone version of `text`; filled by routeWithCloud, null when there is none. */
  rewrittenText?: string | null;
  appLanguage: 'vi' | 'en';
  /** Replaceable for tests; the phone's clock and time zone are the user's. */
  now?: Date;
}

const pad = (value: number) => String(value).padStart(2, '0');

/** The user's local date and weekday (the phone's time zone). */
export function localToday(now: Date = new Date()) {
  return {
    date: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    weekday: WEEKDAYS[now.getDay()],
  };
}

const clip = (text: string, limit: number) => maskSensitive(text.trim()).slice(0, limit);

/** The values for the router's human template ({today}, {tasks}, {capture}…). */
export function routerUserPayload(input: RouterRequestInput) {
  const ids = new Set(input.tasks.map(task => task.id));
  return {
    today: localToday(input.now),
    app_language: input.appLanguage,
    tasks: input.tasks.map(task => ({
      id: task.id,
      name: task.name,
      kind: task.kind,
      description: clip(task.description ?? '', ROUTER_MAX_DESCRIPTION),
      fields: task.fields.map(field => ({ key: field.key, label: field.label, required: field.required })),
    })),
    selected_task_id: input.selectedTaskId && ids.has(input.selectedTaskId) ? input.selectedTaskId : null,
    capture: {
      text: clip(input.text, MAX_TEXT),
      photo_text: clip(input.photoText ?? '', MAX_PHOTO_TEXT),
      has_photo: Boolean(input.hasPhoto),
      has_audio: Boolean(input.hasAudio),
      rewritten_text: input.rewrittenText ? clip(input.rewrittenText, MAX_TEXT) : null,
    },
    conversation: (input.conversation ?? [])
      .slice(-ROUTER_MAX_TURNS)
      .map(turn => ({ role: turn.role, text: clip(turn.text, MAX_TURN_TEXT) })),
    previous_capture: input.previous && ids.has(input.previous.taskId)
      ? {
        task_id: input.previous.taskId,
        text: clip(input.previous.text, MAX_TURN_TEXT),
        result: clip(input.previous.result ?? '', MAX_TURN_TEXT),
      }
      : null,
  };
}

/** The chat completions body: fixed model, temperature 0, strict schema closed to the installed task ids. */
export function buildRouterRequest(input: RouterRequestInput) {
  return {
    url: ROUTER_URL,
    body: {
      model: ROUTER_MODEL,
      temperature: 0,
      max_tokens: ROUTER_MAX_TOKENS,
      response_format: { type: 'json_schema' as const, json_schema: routerResponseSchema(input.tasks.map(task => task.id)) },
      messages: formatMessages(ROUTER_PROMPT, routerUserPayload(input)),
    },
  };
}

/** A short, stable hash of the request content, for the per-capture cache. */
export function routerCacheKey(input: RouterRequestInput): string {
  // The date is part of it: "mai" means another day tomorrow.
  // The history is part of it too: the same words can be rewritten differently after another send.
  const history = (input.history ?? []).map(turn => [turn.role, clip(turn.text, MAX_TURN_TEXT)]);
  const text = JSON.stringify([routerUserPayload({ ...input, rewrittenText: null }), history]);
  let hash = 7;
  for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) % 4294967291;
  return `${hash.toString(36)}:${text.length}`;
}
