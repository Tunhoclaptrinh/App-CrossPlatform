import { NativeModules, Platform } from 'react-native';

/**
 * Bridge to the in-app Android module `EveSenseCrypto` (javax.crypto + Android
 * Keystore). Binary values are standard Base64. There is deliberately no JS
 * fallback: without the module, signing/encryption fails closed instead of
 * silently degrading to an insecure scheme.
 */
export interface NativeCrypto {
  randomBytes(count: number): Promise<string>;
  /** SHA-256 of UTF-8 text, Base64. */
  sha256(text: string): Promise<string>;
  hmacSha256Hex(key: string, message: string): Promise<string>;
  pbkdf2(password: string, salt: string, iterations: number): Promise<string>;
  aesGcmEncrypt(
    key: string,
    plaintext: string,
    aad: string,
  ): Promise<{ iv: string; ciphertext: string; tag: string }>;
  aesGcmDecrypt(key: string, iv: string, ciphertext: string, tag: string, aad: string): Promise<string>;
  vaultSet(name: string, value: string): Promise<boolean>;
  vaultGet(name: string): Promise<string | null>;
  vaultDelete(name: string): Promise<boolean>;
}

export class CryptoUnavailableError extends Error {
  constructor() {
    super('cryptoUnavailable');
    this.name = 'CryptoUnavailableError';
  }
}

export function getNativeCrypto(): NativeCrypto | undefined {
  return Platform.OS === 'android' ? NativeModules.EveSenseCrypto : undefined;
}

export function requireCrypto(): NativeCrypto {
  const crypto = getNativeCrypto();
  if (!crypto) throw new CryptoUnavailableError();
  return crypto;
}
