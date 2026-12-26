import { ROUTER_PROMPT } from './1-prompt';
import { routerResponseSchema } from './3-schema';
import { ROUTER_MODEL, ROUTER_URL } from '../shared/openai';
import { formatMessages } from '../shared/template';
import { clip, localToday } from '../shared/text';

export const ROUTER_MAX_TOKENS = 400;
export const ROUTER_MAX_TURNS = 6;
const MAX_TEXT = 2000;
const MAX_PHOTO_TEXT = 1500;
const MAX_TURN_TEXT = 300;
export const ROUTER_MAX_DESCRIPTION = 200;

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
  kind: string;
  description: string;
  fields: RouterFieldSpec[];
}

export interface RouterTurn {
  role: 'assistant' | 'user';
  text: string;
}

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
  /** The capture sent just before, read by the intent step to spot a correction. */
  previous?: RouterPrevious;
  /** The workflow's question waiting for an answer, and the note it is about, read by the intent step. */
  pending?: { question: string; note: string };
  history?: RouterTurn[];
  appLanguage: 'vi' | 'en';
  now?: Date;
}

export function routerUserPayload(input: RouterRequestInput, rewrittenText: string | null = null) {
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
      rewritten_text: rewrittenText ? clip(rewrittenText, MAX_TEXT) : null,
    },
    conversation: (input.conversation ?? [])
      .slice(-ROUTER_MAX_TURNS)
      .map(turn => ({ role: turn.role, text: clip(turn.text, MAX_TURN_TEXT) })),
  };
}

export type RouterUserPayload = ReturnType<typeof routerUserPayload>;

export function buildRouterRequest(input: RouterRequestInput, rewrittenText: string | null = null) {
  return routerRequestFrom(input, routerUserPayload(input, rewrittenText));
}

export function routerRequestFrom(input: Pick<RouterRequestInput, 'tasks'>, payload: RouterUserPayload) {
  return {
    url: ROUTER_URL,
    body: {
      model: ROUTER_MODEL,
      temperature: 0,
      max_tokens: ROUTER_MAX_TOKENS,
      response_format: { type: 'json_schema' as const, json_schema: routerResponseSchema(input.tasks.map(task => task.id)) },
      messages: formatMessages(ROUTER_PROMPT, payload),
    },
  };
}

export function routerCacheKey(input: RouterRequestInput): string {
  const history = (input.history ?? []).map(turn => [turn.role, clip(turn.text, MAX_TURN_TEXT)]);
  // The intent step also reads the previous capture and the waiting question, so they are part of the key.
  const text = JSON.stringify([routerUserPayload(input), history, input.previous ?? null, input.pending ?? null]);
  let hash = 7;
  for (let index = 0; index < text.length; index += 1) hash = (hash * 31 + text.charCodeAt(index)) % 4294967291;
  return `${hash.toString(36)}:${text.length}`;
}
