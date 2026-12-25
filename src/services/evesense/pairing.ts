import { Platform } from 'react-native';
import type { AutomationProvider } from '@/types/evesense';
import { classifyEndpoint } from '@/services/security';

/** Provided by Hermes (RN ≥ 0.74) and Node; not in the TS lib this app uses. */
declare const atob: (data: string) => string;

/** QR pairing payload (SRS §7.5): `evesense://pair?d=<base64url(JSON)>`. */
export interface PairingPayload {
  name: string;
  webhookUrl: string;
  /** Webhook signing secret; absent for a Gateway invite (the claim returns the keys). */
  secret?: string;
  /** One-time EveSense Gateway invite, traded at `claimUrl` for a device token and keys. */
  invite?: { code: string; claimUrl: string; approval?: 'email' | 'google'; direct?: true };
  provider: AutomationProvider;
  /** Plain HTTP on a private network: the user must confirm (FR-PRV-03). */
  lanHttp: boolean;
  profile?: { captureMode?: string; voice?: boolean; gps?: boolean; locale?: string };
  expiresAt?: number;
}

export type PairingError =
  | 'notPairingLink'
  | 'invalidPayload'
  | 'unsupportedVersion'
  | 'expired'
  | 'invalidUrl'
  | 'httpPublic'
  | 'invalidSecret'
  | 'invalidInvite';

export class PairingLinkError extends Error {
  constructor(public readonly code: PairingError) {
    super(code);
    this.name = 'PairingLinkError';
  }
}

/** base64url → UTF-8 text (global atob exists in Hermes and Node). */
export function decodeBase64Url(input: string): string {
  const clean = input.replace(/-/g, '+').replace(/_/g, '/').replace(/[=\s]/g, '');
  if (/[^A-Za-z0-9+/]/.test(clean) || clean.length % 4 === 1) throw new PairingLinkError('invalidPayload');
  const padded = clean + '='.repeat((4 - (clean.length % 4)) % 4);
  const binary = atob(padded);
  // Percent-encode each byte, then let decodeURIComponent assemble UTF-8.
  return decodeURIComponent(
    Array.from(binary, char => `%${char.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''),
  );
}

function inferProvider(url: string): AutomationProvider {
  const host = new URL(url).hostname.toLowerCase();
  if (host.includes('make.com')) return 'make';
  if (host.includes('zapier.com')) return 'zapier';
  if (host.includes('n8n') || new URL(url).pathname.includes('/webhook')) return 'n8n';
  return 'custom';
}

/**
 * Gateway invite fields: a short one-time code and a claim URL on the same
 * host as the webhook, under the same HTTPS / LAN-HTTP policy.
 */
function parseInvite(data: Record<string, unknown>, webhookUrl: string): PairingPayload['invite'] {
  if (data.invite_code === undefined) return undefined;
  const code = typeof data.invite_code === 'string' ? data.invite_code.trim() : '';
  const claimUrl = typeof data.claim_url === 'string' ? data.claim_url.trim() : '';
  const kind = classifyEndpoint(claimUrl);
  if (!/^[A-Za-z0-9_-]{4,64}$/.test(code) || kind === 'invalid' || kind === 'public-http') {
    throw new PairingLinkError('invalidInvite');
  }
  if (new URL(claimUrl).host !== new URL(webhookUrl).host) throw new PairingLinkError('invalidInvite');
  if (data.approval === 'email' || data.approval === 'google') {
    const route = /^(https?:\/\/(?:\[[a-f\d:.]+\]|[a-z\d._-]+)(?::\d{1,5})?(?:\/[\w-]+)*)\/v1\/tasks\/dispatch$/i.exec(webhookUrl);
    const webhookKind = classifyEndpoint(webhookUrl);
    if (!route || (webhookKind !== 'https' && webhookKind !== 'lan-http') || claimUrl !== route[1] + '/v1/pair/claim' || data.secret) {
      throw new PairingLinkError('invalidInvite');
    }
    return { code, claimUrl, approval: data.approval };
  }
  return { code, claimUrl };
}

/**
 * Validates a scanned pairing link. Rejects unknown versions, expired codes,
 * bad URLs, plain HTTP to public hosts and secrets shorter than 32 bytes;
 * nothing is saved here (FR-PAI-06).
 */
export function parsePairingLink(raw: string, now = Date.now()): PairingPayload {
  const text = raw.trim();
  const match = text.match(/^evesense:\/\/pair\?(?:.*&)?d=([^&]+)/i);
  if (!match) throw new PairingLinkError('notPairingLink');
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(decodeBase64Url(decodeURIComponent(match[1])));
  } catch (error) {
    if (error instanceof PairingLinkError) throw error;
    throw new PairingLinkError('invalidPayload');
  }
  if (!data || typeof data !== 'object') throw new PairingLinkError('invalidPayload');
  if (data.v !== 1) throw new PairingLinkError('unsupportedVersion');
  if (data.exp !== undefined) {
    // The server enforces the original expiry for new requests.
    if (typeof data.exp !== 'number' || !Number.isFinite(data.exp) ||
        (data.exp + (data.approval === 'email' ? 604800 : 0)) * 1000 <= now) throw new PairingLinkError('expired');
  }
  const webhookUrl = typeof data.webhook_url === 'string' ? data.webhook_url.trim() : '';
  const kind = classifyEndpoint(webhookUrl);
  if (kind === 'invalid') throw new PairingLinkError('invalidUrl');
  if (kind === 'public-http') throw new PairingLinkError('httpPublic');
  const invite = parseInvite(data, webhookUrl);
  const secret = typeof data.secret === 'string' ? data.secret.trim() : '';
  // ≥ 32 bytes of base64url = at least 43 characters. A Gateway invite carries no secret.
  if (!invite && (secret.length < 43 || /[^A-Za-z0-9_-]/.test(secret))) {
    throw new PairingLinkError('invalidSecret');
  }
  const name = typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 100) : new URL(webhookUrl).host;
  const profileRaw = data.profile && typeof data.profile === 'object' ? (data.profile as Record<string, unknown>) : undefined;
  return {
    name,
    webhookUrl,
    secret: secret || undefined,
    invite,
    provider: invite || data.provider === 'gateway' ? 'gateway' : inferProvider(webhookUrl),
    lanHttp: kind === 'lan-http',
    expiresAt: typeof data.exp === 'number' ? data.exp * 1000 : undefined,
    profile: profileRaw
      ? {
          captureMode: typeof profileRaw.capture_mode === 'string' ? profileRaw.capture_mode : undefined,
          voice: typeof profileRaw.voice === 'boolean' ? profileRaw.voice : undefined,
          gps: typeof profileRaw.gps === 'boolean' ? profileRaw.gps : undefined,
          locale: typeof profileRaw.locale === 'string' ? profileRaw.locale : undefined,
        }
      : undefined,
  };
}

export interface GatewayClaim {
  deviceId: string;
  deviceToken: string;
  encryptionKey?: string;
  signingSecret?: string;
}

export class GatewayClaimError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GatewayClaimError';
  }
}

const optionalText = (value: unknown) =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

/**
 * Trades a one-time Gateway invite for this device's id, token and the
 * Gateway keys. Throws GatewayClaimError with the Gateway's message on refusal.
 */
export const DEVICE_NAME_MAX = 64;
export const FALLBACK_DEVICE_NAME = 'EveSense Mobile';

/** Trims, drops control characters and caps the length; blank → the fallback name. */
export function cleanDeviceName(value: string | undefined): string {
  // eslint-disable-next-line no-control-regex
  const text = (value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return text.slice(0, DEVICE_NAME_MAX).trim() || FALLBACK_DEVICE_NAME;
}

/**
 * A readable name the Gateway admin can recognise, e.g. "Google Pixel 8 · Android 16"
 * or "iPhone · iOS 18.2". Built from the platform constants only (no extra permission).
 */
export function defaultDeviceName(): string {
  const constants = (Platform.constants ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
  if (Platform.OS === 'android') {
    const brand = text(constants.Brand) || text(constants.Manufacturer);
    const model = text(constants.Model);
    const capital = brand ? brand.charAt(0).toUpperCase() + brand.slice(1) : '';
    const label = !model
      ? capital
      : capital && !model.toLowerCase().startsWith(brand.toLowerCase())
      ? `${capital} ${model}`
      : model;
    const release = text(constants.Release) || String(Platform.Version ?? '');
    return cleanDeviceName([label || 'Android', release ? `Android ${release}` : ''].filter(Boolean).join(' · '));
  }
  if (Platform.OS === 'ios') {
    const idiom = text(constants.interfaceIdiom);
    const label = idiom === 'pad' ? 'iPad' : 'iPhone';
    const version = text(constants.osVersion) || String(Platform.Version ?? '');
    return cleanDeviceName(version ? `${label} · iOS ${version}` : label);
  }
  return FALLBACK_DEVICE_NAME;
}

export async function claimGatewayInvite(
  invite: NonNullable<PairingPayload['invite']>,
  deviceName: string = FALLBACK_DEVICE_NAME,
): Promise<GatewayClaim> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const response = await fetch(invite.claimUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inviteCode: invite.code, deviceName: cleanDeviceName(deviceName) }),
      signal: controller.signal,
    });
    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    const deviceId = optionalText(data.deviceId);
    const deviceToken = optionalText(data.deviceToken);
    if (!response.ok || !deviceId || !deviceToken) {
      throw new GatewayClaimError(optionalText(data.message) ?? `HTTP ${response.status}`);
    }
    return {
      deviceId,
      deviceToken,
      encryptionKey: optionalText(data.encryptionKey),
      signingSecret: optionalText(data.signingSecret),
    };
  } catch (error) {
    if (error instanceof GatewayClaimError) throw error;
    throw new GatewayClaimError(error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'network');
  } finally {
    clearTimeout(timer);
  }
}
