export const ROUTER_TIMEOUT_MS = 8000;

export type RouterFailureReason =
  | 'no_key'
  | 'invalid_key'
  | 'rate_limited'
  | 'network'
  | 'timeout'
  | 'cancelled'
  | 'bad_response';

export interface RouterCallOptions {
  apiKey?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export function statusReason(status: number): RouterFailureReason {
  if (status === 401 || status === 403) return 'invalid_key';
  if (status === 429) return 'rate_limited';
  return status >= 500 ? 'network' : 'bad_response';
}

export async function timedFetch(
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

export async function readStructuredContent(
  response: Response,
  signal?: AbortSignal,
): Promise<{ content?: unknown; reason?: RouterFailureReason }> {
  try {
    const json = (await response.json()) as { choices?: { finish_reason?: string; message?: { content?: unknown; refusal?: unknown } }[] };
    const choice = json.choices?.[0];
    if (!choice || choice.finish_reason === 'length' || choice.message?.refusal) return { reason: 'bad_response' };
    const content = typeof choice.message?.content === 'string' ? JSON.parse(choice.message.content) : undefined;
    return signal?.aborted ? { reason: 'cancelled' } : { content };
  } catch {
    return { reason: signal?.aborted ? 'cancelled' : 'bad_response' };
  }
}

export type CallFailure = { ok: false; reason: RouterFailureReason };
export const failure = (reason: RouterFailureReason): CallFailure => ({ ok: false, reason });

export const bearer = (apiKey: string) => ({ Authorization: `Bearer ${apiKey}` });

export async function postStructured(
  url: string,
  body: unknown,
  options: RouterCallOptions,
): Promise<{ ok: true; content: unknown } | CallFailure> {
  const apiKey = options.apiKey?.trim();
  if (!apiKey) return failure('no_key');
  const { response, reason } = await timedFetch(
    url,
    { method: 'POST', headers: { 'Content-Type': 'application/json', ...bearer(apiKey) }, body: JSON.stringify(body) },
    options,
  );
  if (!response) return failure(reason ?? 'network');
  if (options.signal?.aborted) return failure('cancelled');
  if (!response.ok) return failure(statusReason(response.status));
  const read = await readStructuredContent(response, options.signal);
  return read.reason ? failure(read.reason) : { ok: true, content: read.content };
}
