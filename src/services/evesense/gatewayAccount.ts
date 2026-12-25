import { classifyEndpoint } from '@/services/security/endpoint';
import type { PairingPayload } from './pairing';

export interface GatewayAccount {
  base: string;
  token: string;
  expiresAt: number;
  user: { id: string; email: string; name: string; owner: boolean };
  peerAccounts?: GatewayAccount[];
  directoryIncomplete?: boolean;
}

const workflowSuffix = /\/workflows\/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/;
export const gatewayAccountBase = (base: string) => base.replace(workflowSuffix, '');

export const gatewayAccountSessions = (account: GatewayAccount) => [account, ...(account.peerAccounts ?? [])];

export function accountForGateway(account: GatewayAccount | null, base?: string) {
  if (!account || !base || account.expiresAt <= Date.now()) return null;
  const root = gatewayAccountBase(base);
  return gatewayAccountSessions(account).find(session => session.base === root && session.expiresAt > Date.now()) ?? null;
}

export interface GatewayWorkflow {
  id: string;
  name: string;
  dispatchUrl: string;
  alternateDispatchUrls?: string[];
  access: 'owner' | 'active' | 'invited' | 'pending';
}

export function matchesGatewayWorkflow(workflow: GatewayWorkflow, dispatchUrl: string) {
  return workflow.dispatchUrl === dispatchUrl || workflow.alternateDispatchUrls?.includes(dispatchUrl) === true;
}

export function gatewayWorkflowPairing(workflow: Pick<GatewayWorkflow, 'name' | 'dispatchUrl'>): PairingPayload {
  return {
    name: workflow.name,
    provider: 'gateway',
    webhookUrl: workflow.dispatchUrl,
    lanHttp: false,
    invite: { approval: 'google', code: '', direct: true,
      claimUrl: workflow.dispatchUrl.replace(/\/v1\/tasks\/dispatch$/, '/v1/pair/claim') },
  };
}

export async function listGatewayWorkflows(account: GatewayAccount, signal: AbortSignal): Promise<GatewayWorkflow[]> {
  const url = account.base + '/v1/workflows';
  const response = await fetch(url, { signal, credentials: 'omit', headers: { Authorization: 'Bearer ' + account.token } });
  if (!response.ok || (response.url && response.url !== url)) throw new Error('gatewayWorkflows');
  const data = await response.json();
  if (!Array.isArray(data?.workflows)) throw new Error('gatewayWorkflows');
  return data.workflows.map((row: GatewayWorkflow) => {
    const prefix = row?.id === 'default' ? '' : `/workflows/${row?.id}`;
    if ((!workflowSuffix.test(prefix) && prefix !== '') || row?.dispatchUrl !== account.base + prefix + '/v1/tasks/dispatch' ||
        typeof row.name !== 'string' || !['owner', 'active', 'invited', 'pending'].includes(row.access)) throw new Error('gatewayWorkflows');
    if (row.alternateDispatchUrls !== undefined && (!Array.isArray(row.alternateDispatchUrls) ||
      row.alternateDispatchUrls.some(alternate => typeof alternate !== 'string' || !alternate.startsWith(account.base + '/') ||
        !alternate.endsWith('/v1/tasks/dispatch') || (alternate !== account.base + '/v1/tasks/dispatch' &&
          !workflowSuffix.test(alternate.slice(account.base.length, -'/v1/tasks/dispatch'.length)))))) throw new Error('gatewayWorkflows');
    return row;
  });
}

export class GatewayAuthError extends Error {
  constructor(public readonly detail: string) {
    super('gatewayAuth');
    this.name = 'GatewayAuthError';
  }
}

async function request(base: string, path: string, body?: object, token?: string) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const url = base + '/v1/auth/' + path;
    const response = await fetch(url, {
      method: body ? 'POST' : 'GET', signal: controller.signal, credentials: 'omit',
      headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) throw new GatewayAuthError(`HTTP ${response.status}`);
    if (response.url && response.url !== url) throw new GatewayAuthError('redirected');
    return await response.json();
  } catch (error) {
    if (error instanceof GatewayAuthError) throw error;
    if (error instanceof Error && error.name === 'AbortError') throw new GatewayAuthError('timeout');
    throw new GatewayAuthError(error instanceof SyntaxError ? 'invalid_json' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export async function startGatewayGoogleLogin(base: string) {
  const data = await request(base, 'google/start', {});
  const googleEndpoint = 'https://accounts.google.com/o/oauth2/v2/auth?';
  if (typeof data?.handle !== 'string' || !/^[\w-]{43}$/.test(data.handle) ||
      typeof data.authorizationUrl !== 'string' ||
      !data.authorizationUrl.startsWith(googleEndpoint)) {
    throw new GatewayAuthError('invalid_response');
  }
  const query = new URLSearchParams(data.authorizationUrl.slice(googleEndpoint.length));
  const clientId = query.get('client_id');
  const state = query.get('state');
  const challenge = query.get('code_challenge');
  const callback = base + '/v1/auth/google/callback';
  if (!clientId || !state || !challenge) throw new GatewayAuthError('invalid_oauth_params');
  if (query.get('redirect_uri') !== callback) throw new GatewayAuthError('redirect_uri_mismatch');
  const authorization = new URLSearchParams({ client_id: clientId, redirect_uri: callback,
    response_type: 'code', scope: 'openid email profile', state, code_challenge: challenge,
    code_challenge_method: 'S256', prompt: 'select_account' });
  return { handle: data.handle as string, authorizationUrl: googleEndpoint + authorization.toString() };
}

export async function finishGatewayGoogleLogin(base: string, handle: string): Promise<GatewayAccount | 'pending' | 'expired' | 'failed'> {
  const data = await request(base, 'google/finish', { handle });
  if (data?.status === 'pending' || data?.status === 'expired' || data?.status === 'failed') return data.status;
  return completedGatewayAccount(base, data);
}

function completedGatewayAccount(base: string, data: { status?: string; token?: string; expiresAt: number; user?: GatewayAccount['user'] }): GatewayAccount {
  const user = data?.user;
  if (data?.status !== 'complete' || typeof data.token !== 'string' || !/^[\w-]{43}$/.test(data.token) ||
      !Number.isFinite(data.expiresAt) || data.expiresAt <= Date.now() || typeof user?.id !== 'string' ||
      typeof user.email !== 'string' || typeof user.name !== 'string' || typeof user.owner !== 'boolean') {
    throw new Error('gatewayAuth');
  }
  return { base, token: data.token, expiresAt: data.expiresAt,
    user: { id: user.id, email: user.email, name: user.name, owner: user.owner } };
}

async function postAuthCredentials(base: string, action: 'register' | 'login', body: object): Promise<GatewayAccount | string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const url = base + '/v1/auth/' + action;
    const response = await fetch(url, {
      method: 'POST', signal: controller.signal, credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.url && response.url !== url) throw new GatewayAuthError('redirected');
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const code = typeof data?.message === 'string' ? data.message : '';
      if (['gmailRequired', 'passwordRequired', 'weakPassword', 'emailExists', 'invalidCredentials', 'rateLimited'].includes(code)) {
        return code;
      }
      throw new GatewayAuthError(`HTTP ${response.status}`);
    }
    return completedGatewayAccount(base, data);
  } catch (error) {
    if (error instanceof GatewayAuthError) throw error;
    if (error instanceof Error && error.name === 'AbortError') throw new GatewayAuthError('timeout');
    throw new GatewayAuthError(error instanceof SyntaxError ? 'invalid_json' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export function registerGatewayAccount(base: string, email: string, password: string, name?: string) {
  return postAuthCredentials(base, 'register', { email, password, ...(name && { name }) });
}

export function loginGatewayAccount(base: string, email: string, password: string) {
  return postAuthCredentials(base, 'login', { email, password });
}

export async function loadAccountGateways(account: GatewayAccount): Promise<GatewayAccount> {
  try {
    const data = await request(account.base, 'account/gateways', {}, account.token);
    if (!Array.isArray(data?.sessions) || data.sessions.length > 12) throw new Error('gatewayAuth');
    const known = new Map(account.peerAccounts?.map(session => [session.base, session]));
    const seen = new Set([account.base]);
    for (const entry of data.sessions) {
      if (typeof entry?.base !== 'string') throw new Error('gatewayAuth');
      const url = new URL(entry.base);
      const kind = classifyEndpoint(entry.base);
      if ((kind !== 'https' && kind !== 'lan-http') || url.username || url.password || url.search || url.hash ||
          !/^(?:\/[\w-]+)*\/?$/.test(url.pathname) ||
          url.origin + url.pathname.replace(/\/$/, '') !== entry.base || seen.has(entry.base)) throw new Error('gatewayAuth');
      const session = completedGatewayAccount(entry.base, entry);
      if (session.user.id !== account.user.id || session.user.email !== account.user.email) throw new Error('gatewayAuth');
      seen.add(entry.base);
      known.set(session.base, session);
    }
    return { ...account, directoryIncomplete: data.pending === true,
      peerAccounts: [...known.values()].filter(session => session.expiresAt > Date.now() && (data.pending === true || seen.has(session.base))) };
  } catch {
    return { ...account, directoryIncomplete: true };
  }
}

export async function gatewayEmailKey(base: string): Promise<string> {
  const data = await request(base, 'email/config');
  return typeof data?.apiKey === 'string' && /^AIza[\w-]{20,}$/.test(data.apiKey) ? data.apiKey : '';
}

export async function finishGatewayEmailLogin(base: string, idToken: string): Promise<GatewayAccount | 'verifyEmail' | 'failed'> {
  const data = await request(base, 'email/finish', { idToken });
  if (data?.status === 'verifyEmail' || data?.status === 'failed') return data.status;
  return completedGatewayAccount(base, data);
}

export async function logoutGatewayAccount(account: GatewayAccount) {
  await request(account.base, 'logout', {}, account.token);
}

export async function gatewayDashboardUrl(url: string, account?: GatewayAccount | null): Promise<string> {
  if (!account || !url.endsWith('/dashboard')) return url;
  const scopedBase = url.slice(0, -'/dashboard'.length);
  const base = gatewayAccountBase(scopedBase);
  const kind = classifyEndpoint(base);
  if ((kind !== 'https' && kind !== 'lan-http') || !accountForGateway(account, base)) return url;
  const data = await request(base, 'dashboard/start', {}, account.token);
  if (data?.status !== 'ready' || typeof data.code !== 'string' || !/^[\w-]{43}$/.test(data.code)) {
    throw new Error('gatewayAuth');
  }
  const workflow = scopedBase === base ? '' : `?workflow=${scopedBase.slice(base.length + '/workflows/'.length)}`;
  return `${base}/dashboard${workflow}#handoff=${data.code}`;
}

export interface GatewayAccountDevice {
  deviceId: string;
  dispatchUrl: string;
}

export async function listGatewayAccountDevices(account: GatewayAccount): Promise<GatewayAccountDevice[]> {
  const data = await request(account.base, 'devices', undefined, account.token);
  if (!Array.isArray(data?.devices)) throw new Error('gatewayAuth');
  return data.devices.map((entry: GatewayAccountDevice) => {
    if (typeof entry?.deviceId !== 'string' || typeof entry.dispatchUrl !== 'string' ||
        !entry.dispatchUrl.startsWith(account.base + '/') || !entry.dispatchUrl.endsWith('/v1/tasks/dispatch')) {
      throw new Error('gatewayAuth');
    }
    return { deviceId: entry.deviceId, dispatchUrl: entry.dispatchUrl };
  });
}
