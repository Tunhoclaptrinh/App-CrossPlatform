import { bearer, statusReason, timedFetch, type RouterCallOptions } from '../shared/http';
import { ROUTER_MODEL_URL } from '../shared/openai';

export type KeyCheck = 'ok' | 'invalid_key' | 'rate_limited' | 'network' | 'error';

export async function checkRouterKey(apiKey: string, options: Omit<RouterCallOptions, 'apiKey'> = {}): Promise<KeyCheck> {
  const key = apiKey.trim();
  if (!key) return 'invalid_key';
  const { response, reason } = await timedFetch(ROUTER_MODEL_URL, { method: 'GET', headers: bearer(key) }, options);
  if (!response) return reason === 'timeout' || reason === 'network' ? 'network' : 'error';
  if (response.ok) return 'ok';
  const status = statusReason(response.status);
  return status === 'invalid_key' || status === 'rate_limited' || status === 'network' ? status : 'error';
}
