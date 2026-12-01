import { requireCrypto } from './nativeCrypto';

/** Password-protected configuration backup (SRS FR-ERR-03). */
export const ENCRYPTED_BACKUP_FORMAT = 'evesense.configuration.encrypted';
export const BACKUP_KDF_ITERATIONS = 210_000;
export const MIN_BACKUP_PASSWORD_LENGTH = 8;

interface EncryptedBackup {
  format: typeof ENCRYPTED_BACKUP_FORMAT;
  version: 1;
  kdf: 'pbkdf2-sha256';
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
  tag: string;
}

const aad = (file: Pick<EncryptedBackup, 'format' | 'version' | 'kdf' | 'iterations' | 'salt'>) =>
  `${file.format}|${file.version}|${file.kdf}|${file.iterations}|${file.salt}`;

export function isEncryptedBackup(text: string): boolean {
  try {
    return (JSON.parse(text) as { format?: string }).format === ENCRYPTED_BACKUP_FORMAT;
  } catch {
    return false;
  }
}

/** PBKDF2-SHA256 (210k) → AES-256-GCM; the header fields are authenticated. */
export async function encryptBackup(plain: string, password: string): Promise<string> {
  if (password.length < MIN_BACKUP_PASSWORD_LENGTH) throw new Error('weakPassword');
  const crypto = requireCrypto();
  const head = {
    format: ENCRYPTED_BACKUP_FORMAT,
    version: 1,
    kdf: 'pbkdf2-sha256',
    iterations: BACKUP_KDF_ITERATIONS,
    salt: await crypto.randomBytes(16),
  } as const;
  const key = await crypto.pbkdf2(password, head.salt, head.iterations);
  const sealed = await crypto.aesGcmEncrypt(key, plain, aad(head));
  return JSON.stringify({ ...head, ...sealed } satisfies EncryptedBackup, null, 2);
}

/** Throws `wrongPassword` for a bad password or any altered field. */
export async function decryptBackup(text: string, password: string): Promise<string> {
  const file = JSON.parse(text) as EncryptedBackup;
  if (file.format !== ENCRYPTED_BACKUP_FORMAT || file.version !== 1 || file.kdf !== 'pbkdf2-sha256') {
    throw new Error('unsupportedBackup');
  }
  if (!Number.isInteger(file.iterations) || file.iterations < 100_000 || file.iterations > 2_000_000) {
    throw new Error('unsupportedBackup');
  }
  const crypto = requireCrypto();
  try {
    const key = await crypto.pbkdf2(password, file.salt, file.iterations);
    return await crypto.aesGcmDecrypt(key, file.iv, file.ciphertext, file.tag, aad(file));
  } catch {
    throw new Error('wrongPassword');
  }
}
