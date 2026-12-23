import { Platform } from 'react-native';
import { cleanDeviceName, GatewayClaimError } from './pairing';
import type { PairingPayload } from './pairing';

type Invite = NonNullable<PairingPayload['invite']>;
export interface ApprovalRequest {
  deviceId: string;
  requestToken: string;
}

async function post(invite: Invite, body: Record<string, unknown>) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(invite.claimUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteCode: invite.code, ...body }),
      signal: controller.signal,
    });
    if (response.url && response.url !== invite.claimUrl) throw new GatewayClaimError('network');
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const fallback = body.action === 'sendCode' && [502, 503, 504].includes(response.status)
        ? 'emailUnavailable'
        : 'network';
      throw new GatewayClaimError(typeof data?.message === 'string' ? data.message : fallback);
    }
    return data;
  } catch (error) {
    if (error instanceof GatewayClaimError) throw error;
    throw new GatewayClaimError(error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}

export async function sendApprovalCode(invite: Invite) {
  const data = await post(invite, { action: 'sendCode' });
  if (data?.status !== 'codeSent') throw new GatewayClaimError('network');
}

export async function verifyApprovalCode(invite: Invite, code: string, name?: string): Promise<ApprovalRequest> {
  const platform = Platform.OS as string;
  const constants = Platform.constants as { interfaceIdiom?: string } | undefined;
  const deviceKind = platform === 'ios' && constants?.interfaceIdiom === 'pad'
    ? 'tablet'
    : ['android', 'ios'].includes(platform) ? 'phone'
    : ['macos', 'windows'].includes(platform) ? 'computer' : undefined;
  const data = await post(invite, { action: 'verify', code, deviceName: cleanDeviceName(name), deviceKind });
  if (typeof data?.deviceId !== 'string' || typeof data?.requestToken !== 'string') throw new GatewayClaimError('network');
  return { deviceId: data.deviceId, requestToken: data.requestToken };
}

export async function checkApproval(invite: Invite, request: ApprovalRequest) {
  const data = await post(invite, { action: 'status', ...request });
  if (data?.status === 'pending') return null;
  if (data?.status === 'denied') throw new GatewayClaimError('membershipDenied');
  if (data?.status !== 'approved' || data.deviceId !== request.deviceId || typeof data.deviceToken !== 'string') {
    throw new GatewayClaimError('network');
  }
  return { deviceId: request.deviceId, deviceToken: data.deviceToken };
}
