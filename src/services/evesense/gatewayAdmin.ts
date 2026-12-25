import { classifyEndpoint } from '@/services/security/endpoint';
import { parsePairingLink } from './pairing';

export interface RegisteredDevice {
  id: string;
  name?: string;
  revoked: boolean;
  email?: string;
  status?: 'pending' | 'approved' | 'denied' | 'legacy';
  kind?: 'phone' | 'tablet' | 'computer';
}

/** Only the documented dispatch route (optionally mounted below a proxy prefix)
 * or a bare origin on HTTPS or a private LAN HTTP host can establish the base. */
export function gatewayAdminBase(webhook: string): string | undefined {
  const match = /^(https?:\/\/(?:\[[a-f\d:.]+\]|[a-z\d._-]+)(?::\d{1,5})?)(?:((?:\/[\w-]+)*)\/v1\/tasks\/dispatch\/?|\/?)(?:[?#].*)?$/i.exec(webhook.trim());
  if (!match) return undefined;
  const origin = match[1].toLowerCase();
  const kind = classifyEndpoint(origin);
  if (kind !== 'https' && kind !== 'lan-http') return undefined;
  const normalized = kind === 'https' ? origin.replace(/:443$/, '') : origin.replace(/:80$/, '');
  return normalized + (match[2] ?? '');
}

export class AdminAccessDenied extends Error {}
export class GatewayAdminError extends Error {}

async function request(base: string, token: string, path: string, signal: AbortSignal, body?: object) {
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'omit',
    signal,
  });
  if (response.status === 401 || response.status === 403) throw new AdminAccessDenied();
  if (response.url && response.url !== base + path) throw new GatewayAdminError('gatewayAdminRequest');
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new GatewayAdminError(typeof result?.message === 'string' ? result.message : 'gatewayAdminRequest');
  }
  return response;
}

export async function listGatewayDevices(base: string, token: string, signal: AbortSignal): Promise<RegisteredDevice[]> {
  const data = await (await request(base, token, '/v1/admin/devices', signal)).json();
  const rows: unknown = Array.isArray(data) ? data : data?.devices;
  if (!Array.isArray(rows)) throw new Error('invalidDevices');
  const seen = new Set<string>();
  return rows.filter(row => row?.memberBlocked !== true).map(row => {
    const id = row?.deviceId ?? row?.id;
    if (typeof id !== 'string' || !id.trim() || seen.has(id)) throw new Error('invalidDeviceId');
    seen.add(id);
    const name = row.deviceName ?? row.name;
    return { id, name: typeof name === 'string' ? name : undefined,
      ...(typeof row.email === 'string' && { email: row.email }),
      ...(['pending', 'approved', 'denied', 'legacy'].includes(row.status) && { status: row.status }),
      ...(['phone', 'tablet', 'computer'].includes(row.deviceKind) && { kind: row.deviceKind }),
      revoked: Boolean(row.revokedAt || row.revoked === true || row.status === 'revoked') };
  });
}

export async function createGatewayInvite(base: string, token: string, signal: AbortSignal, email: string) {
  const response = await request(base, token, '/v1/pair/invite', signal, { ttlSeconds: 900, email });
  const { pairingUrl, qrDataUrl } = await response.json();
  const payload = parsePairingLink(pairingUrl);
  if (!payload.invite?.approval || payload.secret || gatewayAdminBase(payload.webhookUrl) !== base ||
      payload.invite.claimUrl !== base + '/v1/pair/claim') throw new Error('invalidInvite');
  return {
    pairingUrl: pairingUrl as string,
    qrDataUrl: typeof qrDataUrl === 'string' && qrDataUrl.length < 100_000 &&
      /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(qrDataUrl) ? qrDataUrl : undefined,
  };
}

export async function decideGatewayRequest(base: string, token: string, signal: AbortSignal, deviceId: string, action: 'approve' | 'deny') {
  await request(base, token, '/v1/admin/devices/decision', signal, { deviceId, action });
}

export async function expelGatewayMember(base: string, token: string, signal: AbortSignal, email: string) {
  await request(base, token, '/v1/admin/members/remove-devices', signal, { email });
}

export async function revokeGatewayDevice(base: string, token: string, id: string, signal: AbortSignal) {
  await request(base, token, '/v1/admin/devices/revoke', signal, { deviceId: id });
}
