import { failure, postStructured, type RouterCallOptions, type RouterFailureReason } from '../shared/http';
import { buildIntentRequest, INTENT_TIMEOUT_MS, readIntent, type IntentInput, type IntentResult } from '../05-intent';
import { buildGreetingRequest, readGreeting, type GreetingInput } from '../06-greeting';
import { buildOffTopicRequest, readOffTopic, type OffTopicInput } from '../07-off-topic';
import type { ReplyResult } from '../shared/replyStep';
import { buildRewriteRequest, needsRewrite, readRewrite, type RewriteInput } from '../04-rewrite';
import { routerRequestFrom, routerUserPayload, type RouterRequestInput } from '../08-route/2-request';
import { routerContext, validateRouterResponse, type RouterDecision } from '../08-route/4-validate';
import { END, START, StateGraph, type GraphStep } from './stateGraph';

export type RewriteOutcome =
  | { ok: true; text: string; changed: boolean }
  | { ok: false; reason: RouterFailureReason };

export type RouterOutcome =
  | { ok: true; decision: RouterDecision }
  | { ok: false; reason: RouterFailureReason };

export type IntentOutcome =
  | { ok: true; result: IntentResult }
  | { ok: false; reason: RouterFailureReason };

export type ReplyOutcome =
  | { ok: true; result: ReplyResult }
  | { ok: false; reason: RouterFailureReason };

export const REWRITE_TIMEOUT_MS = 5000;

/** Step 05: greeting, off-topic or action. */
export async function intentWithCloud(input: IntentInput, options: RouterCallOptions): Promise<IntentOutcome> {
  const { url, body } = buildIntentRequest(input);
  const reply = await postStructured(url, body, { ...options, timeoutMs: options.timeoutMs ?? INTENT_TIMEOUT_MS });
  if (!reply.ok) return reply;
  const result = readIntent(reply.content);
  return result ? { ok: true, result } : failure('bad_response');
}

/** Step 06: the greeting step answers a greeting and asks what the user wants to note. */
export async function greetWithCloud(input: GreetingInput, options: RouterCallOptions): Promise<ReplyOutcome> {
  const { url, body } = buildGreetingRequest(input);
  const reply = await postStructured(url, body, options);
  if (!reply.ok) return reply;
  const result = readGreeting(reply.content, input);
  return result ? { ok: true, result } : failure('bad_response');
}

/** Step 07: the off-topic step answers a question that is not a note. */
export async function answerOffTopicWithCloud(input: OffTopicInput, options: RouterCallOptions): Promise<ReplyOutcome> {
  const { url, body } = buildOffTopicRequest(input);
  const reply = await postStructured(url, body, options);
  if (!reply.ok) return reply;
  const result = readOffTopic(reply.content);
  return result ? { ok: true, result } : failure('bad_response');
}

/** Steps 06 and 07 by intent: what the app says back to a greeting or an off-topic question. */
export const replyWithCloud = (intent: 'greeting' | 'off_topic', input: GreetingInput & OffTopicInput, options: RouterCallOptions) =>
  (intent === 'greeting' ? greetWithCloud(input, options) : answerOffTopicWithCloud(input, options));

/** Step 04: the message rewritten as a standalone note from the chat history. */
export async function rewriteWithCloud(input: RewriteInput, options: RouterCallOptions): Promise<RewriteOutcome> {
  const { url, body } = buildRewriteRequest(input);
  const reply = await postStructured(url, body, { ...options, timeoutMs: options.timeoutMs ?? REWRITE_TIMEOUT_MS });
  if (!reply.ok) return reply;
  const rewrite = readRewrite(reply.content, input);
  return rewrite ? { ok: true, ...rewrite } : failure('bad_response');
}

/** Step 08: picks one of the user's workflows (or the previous capture's, for a correction) and fills fields. */
export async function callRouter(input: RouterRequestInput, options: RouterCallOptions, rewrittenText: string | null = null): Promise<RouterOutcome> {
  const sent = routerUserPayload(input, rewrittenText);
  const { url, body } = routerRequestFrom(input, sent);
  const reply = await postStructured(url, body, options);
  if (!reply.ok) return reply;
  const decision = validateRouterResponse(reply.content, routerContext(input, sent));
  if (!decision) return failure('bad_response');
  return { ok: true, decision: rewrittenText ? { ...decision, rewrittenText } : decision };
}

export interface RouterGraphState {
  request: RouterRequestInput;
  /** Set by the intent step; missing when that step failed, and the route step then decides alone. */
  intent?: IntentResult;
  rewrittenText?: string | null;
  outcome?: RouterOutcome;
}

/** A failure the next steps cannot fix: stop instead of trying them. */
const fatal = (reason: RouterFailureReason) => reason === 'cancelled' || reason === 'invalid_key';

const rewriteInputOf = ({ text, history, conversation, appLanguage, now }: RouterRequestInput): RewriteInput =>
  ({ text, history: history ?? [], conversation, appLanguage, now });

/** The message as the steps after the rewrite read it: the standalone version when there is one. */
const readText = (state: RouterGraphState) => state.rewrittenText ?? state.request.text;

async function intentNode(state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> {
  const read = await intentWithCloud({ ...state.request, text: readText(state) }, config);
  if (!read.ok) return fatal(read.reason) ? { outcome: read } : {};
  return { intent: read.result };
}

/** A reply step's answer as the decision the app shows: a chat bubble, with task chips for a greeting. */
function replyNode(intent: 'greeting' | 'off_topic') {
  return async (state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> => {
    const reply = await replyWithCloud(intent, { ...state.request, text: readText(state) }, config);
    if (!reply.ok) return { outcome: reply };
    const selected = state.request.selectedTaskId && state.request.tasks.some(task => task.id === state.request.selectedTaskId) ? state.request.selectedTaskId : null;
    const { reply: text, options, language } = reply.result;
    return {
      outcome: {
        ok: true,
        decision: {
          action: 'chat', taskId: selected, confidence: 0, fields: [], missing: [], question: null, askField: null,
          options, reply: text, language, intent,
        },
      },
    };
  };
}

async function rewriteNode(state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> {
  const rewrite = await rewriteWithCloud(rewriteInputOf(state.request), config);
  if (!rewrite.ok && fatal(rewrite.reason)) return { outcome: rewrite };
  return { rewrittenText: rewrite.ok && rewrite.changed ? rewrite.text : null };
}

async function routeNode(state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> {
  return { outcome: await callRouter(state.request, config, state.rewrittenText ?? null) };
}

/**
 * START -> (rewrite 04 if there is chat history) -> intent (05) -> greeting  -> greeting step (06) -> END
 *                                                             -> off_topic -> off-topic step (07) -> END
 *                                                             -> action    -> route (08) -> END
 * Intent and the reply steps read the rewritten message; the route step reads both and takes evidence only
 * from the user's own words. It loads the user's workflows and picks one (or the previous capture's, for a
 * correction). If the intent step cannot answer, the route step decides alone.
 */
export const routerGraph = new StateGraph<RouterGraphState, RouterCallOptions>()
  .addNode('rewrite', rewriteNode)
  .addNode('intent', intentNode)
  .addNode('greeting', replyNode('greeting'))
  .addNode('off_topic', replyNode('off_topic'))
  .addNode('route', routeNode)
  .addConditionalEdges(START, state => (needsRewrite(rewriteInputOf(state.request)) ? 'rewrite' : 'intent'))
  .addConditionalEdges('rewrite', state => (state.outcome ? END : 'intent'))
  .addConditionalEdges('intent', state => {
    if (state.outcome) return END;
    const intent = state.intent?.intent;
    return intent === 'greeting' || intent === 'off_topic' ? intent : 'route';
  })
  .addEdge('greeting', END)
  .addEdge('off_topic', END)
  .addEdge('route', END)
  .compile();

export async function runRouterGraph(request: RouterRequestInput, options: RouterCallOptions): Promise<{ outcome: RouterOutcome; steps: GraphStep<RouterGraphState>[] }> {
  if (!options.apiKey?.trim()) return { outcome: { ok: false, reason: 'no_key' }, steps: [] };
  const { state, steps } = await routerGraph.run({ request }, options);
  return { outcome: state.outcome ?? { ok: false, reason: 'bad_response' }, steps };
}

export async function routeWithCloud(request: RouterRequestInput, options: RouterCallOptions): Promise<RouterOutcome> {
  return (await runRouterGraph(request, options)).outcome;
}
