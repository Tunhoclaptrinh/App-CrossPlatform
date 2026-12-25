/**
 * The router as a graph, with the two GPT-4o mini calls it makes:
 *
 *   START ─(chat has earlier messages?)─ yes ─> rewrite ─(stopped?)─ no ──> route ─> END
 *                                       └ no ──────────────────────────────┘    yes ─> END
 *
 * 1. rewrite: rewriteWithCloud turns the latest message into a standalone
 *    note from the chat history. A hint for the router, never a source of
 *    field values.
 * 2. route: callRouter reads the original and the rewrite and picks the next
 *    step; its answer is validated against the original only.
 *
 * State flows from node to node: `rewrite` adds `rewrittenText` (or a final
 * `outcome` when the key is refused or the user cancels); `route` sets
 * `outcome`. Every request goes out through timedFetch (http.ts).
 */
import { maskSensitive } from '@/services/evesense/captureText';
import { readStructuredContent, statusReason, timedFetch, type RouterCallOptions, type RouterFailureReason } from '../shared/http';
import { buildRouterRequest, routerUserPayload, type RouterRequestInput } from '../05-route/2-request';
import { buildRewriteRequest, needsRewrite, parseRewriteResponse, REWRITE_MAX_TEXT, rewriteUserPayload, type RewriteInput } from '../04-rewrite';
import { plainText, validateRouterResponse, type RouterDecision } from '../05-route/4-validate';
import { END, START, StateGraph, type GraphStep } from './stateGraph';

export type RouterOutcome =
  | { ok: true; decision: RouterDecision }
  | { ok: false; reason: RouterFailureReason };

export type RewriteOutcome =
  | { ok: true; text: string; changed: boolean }
  | { ok: false; reason: RouterFailureReason };

/** The rewrite has its own, shorter deadline so the router keeps most of the wait. */
export const REWRITE_TIMEOUT_MS = 5000;

const failure = (reason: RouterFailureReason): { ok: false; reason: RouterFailureReason } => ({ ok: false, reason });

// ── LLM call 1: rewrite ──────────────────────────────────────────────────────

/** GPT-4o mini rewrites the latest message as a standalone note. */
export async function rewriteWithCloud(input: RewriteInput, options: RouterCallOptions): Promise<RewriteOutcome> {
  const apiKey = options.apiKey?.trim();
  if (!apiKey) return failure('no_key');
  const { url, body } = buildRewriteRequest(input);
  const { response, reason } = await timedFetch(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    },
    { ...options, timeoutMs: options.timeoutMs ?? REWRITE_TIMEOUT_MS },
  );
  if (!response) return failure(reason ?? 'network');
  if (options.signal?.aborted) return failure('cancelled');
  if (!response.ok) return failure(statusReason(response.status));
  const read = await readStructuredContent(response, options.signal);
  if (read.reason) return failure(read.reason);
  const answer = parseRewriteResponse(read.content);
  if (!answer) return failure('bad_response');
  const original = rewriteUserPayload(input).message;
  const text = maskSensitive(answer.standalone_text.replace(/\s+/g, ' ').trim()).slice(0, REWRITE_MAX_TEXT);
  // An empty rewrite, or one that only reformats the message, adds nothing.
  if (!text || plainText(text) === plainText(original)) return { ok: true, text: original, changed: false };
  return { ok: true, text, changed: true };
}

// ── LLM call 2: route ────────────────────────────────────────────────────────

/**
 * One router call (the graph's "route" node): GPT-4o mini reads the capture,
 * and the rewrite when there is one, and its answer is validated against the
 * original only. The full two-step run is routeWithCloud in graph/.
 */
export async function callRouter(input: RouterRequestInput, options: RouterCallOptions): Promise<RouterOutcome> {
  const apiKey = options.apiKey?.trim();
  if (!apiKey) return failure('no_key');
  const { url, body } = buildRouterRequest(input);
  const { response, reason } = await timedFetch(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    },
    options,
  );
  if (!response) return failure(reason ?? 'network');
  if (options.signal?.aborted) return failure('cancelled');
  if (!response.ok) return failure(statusReason(response.status));
  const read = await readStructuredContent(response, options.signal);
  if (read.reason) return failure(read.reason);
  const content = read.content;
  // Exactly what the model was shown (masked and clipped), so evidence can be found in it.
  const sent = routerUserPayload(input);
  const sources = [sent.capture.text, sent.capture.photo_text, ...sent.conversation.filter(turn => turn.role === 'user').map(turn => turn.text)];
  const decision = validateRouterResponse(content, {
    tasks: input.tasks,
    selectedTaskId: input.selectedTaskId,
    sources,
    appLanguage: input.appLanguage,
    previousTaskId: sent.previous_capture?.task_id ?? null,
  });
  if (!decision) return failure('bad_response');
  return { ok: true, decision: input.rewrittenText ? { ...decision, rewrittenText: input.rewrittenText } : decision };
}

// ── The graph ────────────────────────────────────────────────────────────────

export interface RouterGraphState {
  request: RouterRequestInput;
  /** Standalone version of request.text; null when the rewrite added nothing or failed. */
  rewrittenText?: string | null;
  /** Set by the last node that ran: the router's decision or why there is none. */
  outcome?: RouterOutcome;
}

export type RouterGraphConfig = RouterCallOptions;

const rewriteInputOf = ({ text, history, conversation, appLanguage, now }: RouterRequestInput): RewriteInput =>
  ({ text, history: history ?? [], conversation, appLanguage, now });

/** Node "rewrite": the latest message as a standalone note, from the chat history. */
async function rewriteNode(state: RouterGraphState, config: RouterGraphConfig): Promise<Partial<RouterGraphState>> {
  const rewrite = await rewriteWithCloud(rewriteInputOf(state.request), config);
  // A cancel or a refused key ends the run; any other failure routes the original text alone.
  if (!rewrite.ok && (rewrite.reason === 'cancelled' || rewrite.reason === 'invalid_key')) {
    return { outcome: { ok: false, reason: rewrite.reason } };
  }
  return { rewrittenText: rewrite.ok && rewrite.changed ? rewrite.text : null };
}

/** Node "route": GPT-4o mini picks the next step from the original and the rewrite. */
async function routeNode(state: RouterGraphState, config: RouterGraphConfig): Promise<Partial<RouterGraphState>> {
  return { outcome: await callRouter({ ...state.request, rewrittenText: state.rewrittenText ?? null }, config) };
}

export const routerGraph = new StateGraph<RouterGraphState, RouterGraphConfig>()
  .addNode('rewrite', rewriteNode)
  .addNode('route', routeNode)
  .addConditionalEdges(START, state =>
    state.rewrittenText === undefined && needsRewrite(rewriteInputOf(state.request)) ? 'rewrite' : 'route')
  .addConditionalEdges('rewrite', state => (state.outcome ? END : 'route'))
  .addEdge('route', END)
  .compile();

/** Runs the graph and also returns the path it took. */
export async function runRouterGraph(request: RouterRequestInput, options: RouterCallOptions): Promise<{ outcome: RouterOutcome; steps: GraphStep<RouterGraphState>[] }> {
  if (!options.apiKey?.trim()) return { outcome: { ok: false, reason: 'no_key' }, steps: [] };
  const initial: RouterGraphState = request.rewrittenText === undefined ? { request } : { request, rewrittenText: request.rewrittenText };
  const { state, steps } = await routerGraph.run(initial, options);
  return { outcome: state.outcome ?? { ok: false, reason: 'bad_response' }, steps };
}

/** Sends a capture through the graph: rewrite when the chat has history, then route. */
export async function routeWithCloud(request: RouterRequestInput, options: RouterCallOptions): Promise<RouterOutcome> {
  return (await runRouterGraph(request, options)).outcome;
}
