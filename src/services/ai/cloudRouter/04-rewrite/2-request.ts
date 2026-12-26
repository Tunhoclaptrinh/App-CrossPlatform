import type { RouterTurn } from '../08-route/2-request';
import { ROUTER_MODEL, ROUTER_URL } from '../shared/openai';
import { formatMessages } from '../shared/template';
import { clip, localToday } from '../shared/text';
import { REWRITE_PROMPT } from './1-prompt';
import { REWRITE_RESPONSE_SCHEMA } from './3-schema';

export const REWRITE_MAX_HISTORY = 15;
export const REWRITE_MAX_TOKENS = 200;
export const REWRITE_MAX_TEXT = 600;
const MAX_MESSAGE = 2000;
const MAX_HISTORY_TEXT = 300;

export interface RewriteInput {
  text: string;
  history: RouterTurn[];
  conversation?: RouterTurn[];
  appLanguage: 'vi' | 'en';
  now?: Date;
}

const turns = (list: RouterTurn[], limit: number) =>
  list.filter(turn => turn.text.trim()).slice(-limit).map(turn => ({ role: turn.role, text: clip(turn.text, MAX_HISTORY_TEXT) }));

export const rewriteMessage = (input: Pick<RewriteInput, 'text'>) => clip(input.text, MAX_MESSAGE);

export function rewriteUserPayload(input: RewriteInput) {
  return {
    today: localToday(input.now),
    app_language: input.appLanguage,
    history: turns(input.history, REWRITE_MAX_HISTORY),
    conversation: turns(input.conversation ?? [], REWRITE_MAX_HISTORY),
    message: rewriteMessage(input),
  };
}

export function needsRewrite(input: RewriteInput): boolean {
  return Boolean(rewriteMessage(input)) && input.history.some(turn => turn.text.trim());
}

export function buildRewriteRequest(input: RewriteInput) {
  return {
    url: ROUTER_URL,
    body: {
      model: ROUTER_MODEL,
      temperature: 0,
      max_tokens: REWRITE_MAX_TOKENS,
      response_format: { type: 'json_schema' as const, json_schema: REWRITE_RESPONSE_SCHEMA },
      messages: formatMessages(REWRITE_PROMPT, rewriteUserPayload(input)),
    },
  };
}
