import type { AutomationProvider } from '@/types/evesense';
import { classifyEndpoint } from '@/services/security';

/** Provided by Hermes (RN ≥ 0.74) and Node; not in the TS lib this app uses. */
declare const atob: (data: string) => string;

/** QR pairing payload (SRS §7.5): `evesense://pair?d=<base64url(JSON)>`. */
export interface PairingPayload {
  name: string;
  webhookUrl: string;
  secret: string;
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
  | 'invalidSecret';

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
    if (typeof data.exp !== 'number' || data.exp * 1000 <= now) throw new PairingLinkError('expired');
  }
  const webhookUrl = typeof data.webhook_url === 'string' ? data.webhook_url.trim() : '';
  const kind = classifyEndpoint(webhookUrl);
  if (kind === 'invalid') throw new PairingLinkError('invalidUrl');
  if (kind === 'public-http') throw new PairingLinkError('httpPublic');
  const secret = typeof data.secret === 'string' ? data.secret.trim() : '';
  // ≥ 32 bytes of base64url = at least 43 characters.
  if (secret.length < 43 || /[^A-Za-z0-9_-]/.test(secret)) throw new PairingLinkError('invalidSecret');
  const name = typeof data.name === 'string' && data.name.trim() ? data.name.trim().slice(0, 100) : new URL(webhookUrl).host;
  const profileRaw = data.profile && typeof data.profile === 'object' ? (data.profile as Record<string, unknown>) : undefined;
  return {
    name,
    webhookUrl,
    secret,
    provider: inferProvider(webhookUrl),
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
