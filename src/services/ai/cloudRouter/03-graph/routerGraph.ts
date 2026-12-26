import { failure, postStructured, type RouterCallOptions, type RouterFailureReason } from '../shared/http';
import { buildIntentRequest, intentDecision, INTENT_TIMEOUT_MS, nextAfterIntent, readIntent, type IntentInput, type IntentResult } from '../04-intent';
import { buildGreetingRequest, readGreeting, type GreetingInput } from '../05-greeting';
import { buildOffTopicRequest, readOffTopic, type OffTopicInput } from '../06-off-topic';
import type { ReplyResult } from '../shared/replyStep';
import { buildRewriteRequest, needsRewrite, readRewrite, type RewriteInput } from '../07-rewrite';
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

/** Step 04: greeting, off-topic, an action (new capture, answer, correction) or nothing. */
export async function intentWithCloud(input: IntentInput, options: RouterCallOptions): Promise<IntentOutcome> {
  const { url, body } = buildIntentRequest(input);
  const reply = await postStructured(url, body, { ...options, timeoutMs: options.timeoutMs ?? INTENT_TIMEOUT_MS });
  if (!reply.ok) return reply;
  const result = readIntent(reply.content, input);
  return result ? { ok: true, result } : failure('bad_response');
}

/** Step 05: the greeting step answers a greeting and asks what the user wants to note. */
export async function greetWithCloud(input: GreetingInput, options: RouterCallOptions): Promise<ReplyOutcome> {
  const { url, body } = buildGreetingRequest(input);
  const reply = await postStructured(url, body, options);
  if (!reply.ok) return reply;
  const result = readGreeting(reply.content, input);
  return result ? { ok: true, result } : failure('bad_response');
}

/** Step 06: the off-topic step answers a question that is not a note. */
export async function answerOffTopicWithCloud(input: OffTopicInput, options: RouterCallOptions): Promise<ReplyOutcome> {
  const { url, body } = buildOffTopicRequest(input);
  const reply = await postStructured(url, body, options);
  if (!reply.ok) return reply;
  const result = readOffTopic(reply.content);
  return result ? { ok: true, result } : failure('bad_response');
}

/** Steps 05 and 06 by intent: what the app says back to a greeting or an off-topic question. */
export const replyWithCloud = (intent: 'greeting' | 'off_topic', input: GreetingInput & OffTopicInput, options: RouterCallOptions) =>
  (intent === 'greeting' ? greetWithCloud(input, options) : answerOffTopicWithCloud(input, options));

export async function rewriteWithCloud(input: RewriteInput, options: RouterCallOptions): Promise<RewriteOutcome> {
  const { url, body } = buildRewriteRequest(input);
  const reply = await postStructured(url, body, { ...options, timeoutMs: options.timeoutMs ?? REWRITE_TIMEOUT_MS });
  if (!reply.ok) return reply;
  const rewrite = readRewrite(reply.content, input);
  return rewrite ? { ok: true, ...rewrite } : failure('bad_response');
}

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

async function intentNode(state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> {
  const read = await intentWithCloud(state.request, config);
  if (!read.ok) return fatal(read.reason) ? { outcome: read } : {};
  const decision = intentDecision(read.result, state.request);
  return decision ? { intent: read.result, outcome: { ok: true, decision } } : { intent: read.result };
}

/** A reply step's answer as the decision the app shows: a chat bubble, with task chips for a greeting. */
function replyNode(intent: 'greeting' | 'off_topic') {
  return async (state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> => {
    const reply = await replyWithCloud(intent, state.request, config);
    if (!reply.ok) return { outcome: reply };
    const selected = state.request.selectedTaskId && state.request.tasks.some(task => task.id === state.request.selectedTaskId) ? state.request.selectedTaskId : null;
    const { reply: text, options, language } = reply.result;
    return {
      outcome: {
        ok: true,
        decision: {
          action: 'chat', taskId: selected, confidence: 0, fields: [], missing: [], question: null, askField: null,
          options, reply: text, language, intent, actionType: null,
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

const rewriteOrRoute = (state: RouterGraphState) => (needsRewrite(rewriteInputOf(state.request)) ? 'rewrite' : 'route');

/**
 * START -> intent -> greeting  -> greeting step (05) -> END
 *                 -> off_topic -> off-topic step (06) -> END
 *                 -> action: answer / correction -> END (the intent step already knows the workflow)
 *                 -> action: new_capture -> (rewrite 07 if there is chat history) -> route 08 -> END
 * If the intent step cannot answer, the route step decides alone.
 */
export const routerGraph = new StateGraph<RouterGraphState, RouterCallOptions>()
  .addNode('intent', intentNode)
  .addNode('greeting', replyNode('greeting'))
  .addNode('off_topic', replyNode('off_topic'))
  .addNode('rewrite', rewriteNode)
  .addNode('route', routeNode)
  .addEdge(START, 'intent')
  .addConditionalEdges('intent', state => {
    if (state.outcome) return END;
    const next = state.intent ? nextAfterIntent(state.intent) : 'route';
    return next === 'greeting' || next === 'off_topic' ? next : rewriteOrRoute(state);
  })
  .addEdge('greeting', END)
  .addEdge('off_topic', END)
  .addConditionalEdges('rewrite', state => (state.outcome ? END : 'route'))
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
