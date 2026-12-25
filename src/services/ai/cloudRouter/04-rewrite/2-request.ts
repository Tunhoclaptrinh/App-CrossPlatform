/**
 * Builds the rewrite request. Only text goes out, masked like the router's:
 * the latest message, the questions asked about it, and up to 15 earlier chat
 * messages that already went to a workflow (never ones kept on the phone).
 */
import { maskSensitive } from '@/services/evesense/captureText';
import { ROUTER_MODEL } from '../05-route/1-prompt';
import { localToday, ROUTER_URL, type RouterTurn } from '../05-route/2-request';
import { formatMessages } from '../shared/template';
import { REWRITE_PROMPT } from './1-prompt';
import { rewriteResponseSchema } from './3-schema';

/** Earlier chat messages the rewrite reads. */
export const REWRITE_MAX_HISTORY = 15;
export const REWRITE_MAX_TOKENS = 200;
/** The longest rewrite kept; anything longer is cut. */
export const REWRITE_MAX_TEXT = 600;
const MAX_MESSAGE = 2000;
const MAX_HISTORY_TEXT = 300;

export interface RewriteInput {
  /** The user's latest message (the capture text). */
  text: string;
  history: RouterTurn[];
  conversation?: RouterTurn[];
  appLanguage: 'vi' | 'en';
  now?: Date;
}

const clip = (text: string, limit: number) => maskSensitive(text.trim()).slice(0, limit);
const turns = (list: RouterTurn[], limit: number) =>
  list.filter(turn => turn.text.trim()).slice(-limit).map(turn => ({ role: turn.role, text: clip(turn.text, MAX_HISTORY_TEXT) }));

/** The values for the rewrite's human template ({history}, {message}…). */
export function rewriteUserPayload(input: RewriteInput) {
  return {
    today: localToday(input.now),
    app_language: input.appLanguage,
    history: turns(input.history, REWRITE_MAX_HISTORY),
    conversation: turns(input.conversation ?? [], REWRITE_MAX_HISTORY),
    message: clip(input.text, MAX_MESSAGE),
  };
}

/**
 * Only after earlier messages in this chat: the questions about the current
 * message alone are read by the router itself. No typed message, no rewrite.
 */
export function needsRewrite(input: RewriteInput): boolean {
  const payload = rewriteUserPayload(input);
  return Boolean(payload.message) && payload.history.length > 0;
}

export function buildRewriteRequest(input: RewriteInput) {
  return {
    url: ROUTER_URL,
    body: {
      model: ROUTER_MODEL,
      temperature: 0,
      max_tokens: REWRITE_MAX_TOKENS,
      response_format: { type: 'json_schema' as const, json_schema: rewriteResponseSchema() },
      messages: formatMessages(REWRITE_PROMPT, rewriteUserPayload(input)),
    },
  };
}
