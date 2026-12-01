import { requireCrypto } from './nativeCrypto';

/** Header names from SRS §7.1/§7.3. */
export const SIGNATURE_HEADER = 'X-EveSense-Signature';
export const TIMESTAMP_HEADER = 'X-EveSense-Timestamp';
export const EVENT_ID_HEADER = 'X-EveSense-Event-Id';
/** Receivers reject requests whose timestamp is further off than this (SRS §7.3). */
export const MAX_CLOCK_SKEW_SECONDS = 5 * 60;

export const nowSeconds = () => Math.floor(Date.now() / 1000);

const toBase64Url = (value: string) =>
  value.replace(/\+/g, '-').replace(/\//g, '_').replace(/[=]+$/, '');

/** A fresh shared secret: 32 random bytes, base64url (SRS §7.5). */
export async function generateSecret(): Promise<string> {
  return toBase64Url(await requireCrypto().randomBytes(32));
}

/** Random nonce for replay protection (16 bytes, base64url). */
export async function generateNonce(): Promise<string> {
  return toBase64Url(await requireCrypto().randomBytes(16));
}

/** `v1=<hex>` over `timestamp + "." + rawBody` (SRS §7.3). */
export async function signBody(secret: string, timestamp: number, rawBody: string): Promise<string> {
  const hex = await requireCrypto().hmacSha256Hex(secret, `${timestamp}.${rawBody}`);
  return `v1=${hex}`;
}

/** Headers for a signed request whose body is exactly `rawBody`. */
export async function signedHeaders(
  secret: string,
  eventId: string,
  rawBody: string,
  timestamp = nowSeconds(),
): Promise<Record<string, string>> {
  return {
    [TIMESTAMP_HEADER]: String(timestamp),
    [SIGNATURE_HEADER]: await signBody(secret, timestamp, rawBody),
    [EVENT_ID_HEADER]: eventId,
  };
}

export const GATEWAY_PROTOCOL = 'evesense-aead-v1';

export interface SealedEnvelope {
  protocol: typeof GATEWAY_PROTOCOL;
  deviceId: string;
  eventId: string;
  timestamp: number;
  nonce: string;
  iv: string;
  ciphertext: string;
  tag: string;
}

/** Additional authenticated data: binds the clear fields to the ciphertext. */
export const envelopeAad = (envelope: Pick<SealedEnvelope, 'protocol' | 'eventId' | 'timestamp' | 'nonce'>) =>
  `${envelope.protocol}|${envelope.eventId}|${envelope.timestamp}|${envelope.nonce}`;

/** AES-256-GCM with key = SHA-256(secret); the Gateway opens it with the same secret. */
export async function sealForGateway(
  secret: string,
  plaintext: string,
  meta: { deviceId: string; eventId: string; timestamp: number },
): Promise<SealedEnvelope> {
  const crypto = requireCrypto();
  const nonce = await generateNonce();
  const head = { protocol: GATEWAY_PROTOCOL, eventId: meta.eventId, timestamp: meta.timestamp, nonce } as const;
  const key = await crypto.sha256(secret);
  const sealed = await crypto.aesGcmEncrypt(key, plaintext, envelopeAad(head));
  return { ...head, deviceId: meta.deviceId, ...sealed };
}

/** Opens an envelope sealed with `sealForGateway` (used by tests and future replies). */
export async function openEnvelope(secret: string, envelope: SealedEnvelope): Promise<string> {
  const crypto = requireCrypto();
  const key = await crypto.sha256(secret);
  return crypto.aesGcmDecrypt(key, envelope.iv, envelope.ciphertext, envelope.tag, envelopeAad(envelope));
}
