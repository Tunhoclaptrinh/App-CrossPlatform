import type { RouterTaskSpec } from '../08-route/2-request';
import { ROUTER_MODEL, ROUTER_URL } from '../shared/openai';
import { formatMessages } from '../shared/template';
import { clip } from '../shared/text';
import { INTENT_PROMPT } from './1-prompt';
import { INTENT_RESPONSE_SCHEMA } from './3-schema';

export const INTENT_MAX_TOKENS = 40;
export const INTENT_TIMEOUT_MS = 5000;
const MAX_TEXT = 2000;
const MAX_PHOTO_TEXT = 1500;
const MAX_DESCRIPTION = 200;

/** The intent step reads only the message itself, and the task list to know what the user notes. */
export interface IntentInput {
  tasks: RouterTaskSpec[];
  text: string;
  photoText?: string;
  hasPhoto?: boolean;
  hasAudio?: boolean;
  appLanguage: 'vi' | 'en';
}

export function intentUserPayload(input: IntentInput) {
  return {
    app_language: input.appLanguage,
    tasks: input.tasks.map(task => ({ name: task.name, description: clip(task.description ?? '', MAX_DESCRIPTION) })),
    message: {
      text: clip(input.text, MAX_TEXT),
      photo_text: clip(input.photoText ?? '', MAX_PHOTO_TEXT),
      has_photo: Boolean(input.hasPhoto),
      has_audio: Boolean(input.hasAudio),
    },
  };
}

export function buildIntentRequest(input: IntentInput) {
  return {
    url: ROUTER_URL,
    body: {
      model: ROUTER_MODEL,
      temperature: 0,
      max_tokens: INTENT_MAX_TOKENS,
      response_format: { type: 'json_schema' as const, json_schema: INTENT_RESPONSE_SCHEMA },
      messages: formatMessages(INTENT_PROMPT, intentUserPayload(input)),
    },
  };
}
