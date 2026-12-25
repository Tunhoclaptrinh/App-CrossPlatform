/**
 * "Check key": a read-only request for the model. The routing calls themselves
 * (rewrite and route) live with the graph in graph/routerGraph.ts.
 */
import { statusReason, timedFetch, type RouterCallOptions } from '../shared/http';
import { ROUTER_MODEL_URL } from '../05-route/2-request';

export { ROUTER_TIMEOUT_MS, type RouterCallOptions, type RouterFailureReason } from '../shared/http';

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
