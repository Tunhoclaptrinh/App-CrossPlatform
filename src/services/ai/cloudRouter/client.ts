/**
 * Calls GPT-4o mini for one routing decision. Every outcome is typed: a
 * validated decision, or a reason the caller can fall back on (the on-device
 * reading). It never sends a capture anywhere and never retries by itself.
 */
import { buildRouterRequest, ROUTER_MODEL_URL, routerUserPayload, type RouterRequestInput } from './request';
import { validateRouterResponse, type RouterDecision } from './validate';

export const ROUTER_TIMEOUT_MS = 8000;

export type RouterFailureReason =
  | 'no_key'
  | 'invalid_key'
  | 'rate_limited'
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'bad_response';

export type RouterOutcome =
  | { ok: true; decision: RouterDecision }
  | { ok: false; reason: RouterFailureReason };

export interface RouterCallOptions {
  apiKey?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const failure = (reason: RouterFailureReason): RouterOutcome => ({ ok: false, reason });

function statusReason(status: number): RouterFailureReason {
  if (status === 401 || status === 403) return 'invalid_key';
  if (status === 429) return 'rate_limited';
  return status >= 500 ? 'network' : 'bad_response';
}

/** One deadline for the whole call, also stopped by the caller's signal. */
async function timedFetch(
  url: string,
  init: RequestInit,
  { signal, timeoutMs = ROUTER_TIMEOUT_MS, fetchImpl = fetch }: RouterCallOptions,
): Promise<{ response?: Response; reason?: RouterFailureReason }> {
  if (signal?.aborted) return { reason: 'cancelled' };
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const stop = () => controller.abort();
  signal?.addEventListener('abort', stop);
  try {
    return { response: await fetchImpl(url, { ...init, signal: controller.signal }) };
  } catch {
    return { reason: timedOut ? 'timeout' : signal?.aborted ? 'cancelled' : 'network' };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/** Sends the capture text to the router and validates the answer. */
export async function routeWithCloud(input: RouterRequestInput, options: RouterCallOptions): Promise<RouterOutcome> {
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
  let content: unknown;
  try {
    const json = (await response.json()) as { choices?: { finish_reason?: string; message?: { content?: unknown; refusal?: unknown } }[] };
    const choice = json.choices?.[0];
    if (!choice || choice.finish_reason === 'length' || choice.message?.refusal) return failure('bad_response');
    content = typeof choice.message?.content === 'string' ? JSON.parse(choice.message.content) : undefined;
  } catch {
    return failure(options.signal?.aborted ? 'cancelled' : 'bad_response');
  }
  if (options.signal?.aborted) return failure('cancelled');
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
  return decision ? { ok: true, decision } : failure('bad_response');
}

export type KeyCheck = 'ok' | 'invalid_key' | 'rate_limited' | 'network' | 'error';

/** "Check key": a read-only request for the model, nothing about the user is sent. */
export async function checkRouterKey(apiKey: string, options: Omit<RouterCallOptions, 'apiKey'> = {}): Promise<KeyCheck> {
  const key = apiKey.trim();
  if (!key) return 'invalid_key';
  const { response, reason } = await timedFetch(ROUTER_MODEL_URL, { method: 'GET', headers: { Authorization: `Bearer ${key}` } }, options);
  if (!response) return reason === 'timeout' || reason === 'network' ? 'network' : 'error';
  if (response.ok) return 'ok';
  const status = statusReason(response.status);
  return status === 'invalid_key' || status === 'rate_limited' || status === 'network' ? status : 'error';
}
