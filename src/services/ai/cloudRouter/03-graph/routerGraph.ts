import { failure, postStructured, type RouterCallOptions, type RouterFailureReason } from '../shared/http';
import { buildRewriteRequest, needsRewrite, readRewrite, type RewriteInput } from '../04-rewrite';
import { routerRequestFrom, routerUserPayload, type RouterRequestInput } from '../05-route/2-request';
import { routerContext, validateRouterResponse, type RouterDecision } from '../05-route/4-validate';
import { END, START, StateGraph, type GraphStep } from './stateGraph';

export type RewriteOutcome =
  | { ok: true; text: string; changed: boolean }
  | { ok: false; reason: RouterFailureReason };

export type RouterOutcome =
  | { ok: true; decision: RouterDecision }
  | { ok: false; reason: RouterFailureReason };

export const REWRITE_TIMEOUT_MS = 5000;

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
  rewrittenText?: string | null;
  outcome?: RouterOutcome;
}

const rewriteInputOf = ({ text, history, conversation, appLanguage, now }: RouterRequestInput): RewriteInput =>
  ({ text, history: history ?? [], conversation, appLanguage, now });

async function rewriteNode(state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> {
  const rewrite = await rewriteWithCloud(rewriteInputOf(state.request), config);
  if (!rewrite.ok && (rewrite.reason === 'cancelled' || rewrite.reason === 'invalid_key')) {
    return { outcome: rewrite };
  }
  return { rewrittenText: rewrite.ok && rewrite.changed ? rewrite.text : null };
}

async function routeNode(state: RouterGraphState, config: RouterCallOptions): Promise<Partial<RouterGraphState>> {
  return { outcome: await callRouter(state.request, config, state.rewrittenText ?? null) };
}

export const routerGraph = new StateGraph<RouterGraphState, RouterCallOptions>()
  .addNode('rewrite', rewriteNode)
  .addNode('route', routeNode)
  .addConditionalEdges(START, state => (needsRewrite(rewriteInputOf(state.request)) ? 'rewrite' : 'route'))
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
