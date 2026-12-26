import type { RouterRequestInput } from '../08-route/2-request';
import { ROUTER_MODEL, ROUTER_URL } from '../shared/openai';
import { formatMessages } from '../shared/template';
import { clip, localToday } from '../shared/text';
import { INTENT_PROMPT } from './1-prompt';
import { INTENT_RESPONSE_SCHEMA } from './3-schema';

export const INTENT_MAX_TOKENS = 60;
export const INTENT_TIMEOUT_MS = 5000;
const MAX_TEXT = 2000;
const MAX_PHOTO_TEXT = 1500;
const MAX_TURN_TEXT = 300;
const MAX_TURNS = 6;
const MAX_DESCRIPTION = 200;

/** The intent step reads the same request as the route step; it only needs these parts. */
export type IntentInput = Pick<
  RouterRequestInput,
  'tasks' | 'text' | 'photoText' | 'hasPhoto' | 'hasAudio' | 'pending' | 'conversation' | 'previous' | 'appLanguage' | 'now'
>;

export function intentUserPayload(input: IntentInput) {
  const previousTask = input.previous && input.tasks.find(task => task.id === input.previous!.taskId);
  return {
    today: localToday(input.now),
    app_language: input.appLanguage,
    tasks: input.tasks.map(task => ({ name: task.name, description: clip(task.description ?? '', MAX_DESCRIPTION) })),
    message: {
      text: clip(input.text, MAX_TEXT),
      photo_text: clip(input.photoText ?? '', MAX_PHOTO_TEXT),
      has_photo: Boolean(input.hasPhoto),
      has_audio: Boolean(input.hasAudio),
    },
    pending: input.pending?.question.trim()
      ? { question: clip(input.pending.question, MAX_TURN_TEXT), note: clip(input.pending.note, MAX_TURN_TEXT) }
      : null,
    conversation: (input.conversation ?? [])
      .slice(-MAX_TURNS)
      .map(turn => ({ role: turn.role, text: clip(turn.text, MAX_TURN_TEXT) })),
    previous_capture: input.previous && previousTask
      ? { task_name: previousTask.name, text: clip(input.previous.text, MAX_TURN_TEXT), result: clip(input.previous.result ?? '', MAX_TURN_TEXT) }
      : null,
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
