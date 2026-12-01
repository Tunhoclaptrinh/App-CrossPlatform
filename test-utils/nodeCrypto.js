/* eslint-env node */
/**
 * Jest stand-in for the Android `EveSenseCrypto` module, built on Node's crypto
 * with the same algorithms and encodings (AES-256-GCM, HMAC-SHA256, PBKDF2,
 * Base64). The vault is an in-memory map; `__resetVault()` clears it.
 */
const crypto = require('crypto');

const vault = new Map();

const nodeCrypto = {
  randomBytes: async count => crypto.randomBytes(count).toString('base64'),
  sha256: async text => crypto.createHash('sha256').update(text, 'utf8').digest('base64'),
  hmacSha256Hex: async (key, message) =>
    crypto.createHmac('sha256', Buffer.from(key, 'utf8')).update(message, 'utf8').digest('hex'),
  pbkdf2: async (password, salt, iterations) =>
    crypto.pbkdf2Sync(password, Buffer.from(salt, 'base64'), iterations, 32, 'sha256').toString('base64'),
  aesGcmEncrypt: async (key, plaintext, aad) => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(key, 'base64'), iv);
    cipher.setAAD(Buffer.from(aad, 'utf8'));
    const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    return {
      iv: iv.toString('base64'),
      ciphertext: ciphertext.toString('base64'),
      tag: cipher.getAuthTag().toString('base64'),
    };
  },
  aesGcmDecrypt: async (key, iv, ciphertext, tag, aad) => {
    const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(key, 'base64'), Buffer.from(iv, 'base64'));
    decipher.setAAD(Buffer.from(aad, 'utf8'));
    decipher.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64')), decipher.final()]).toString('utf8');
  },
  vaultSet: async (name, value) => {
    vault.set(name, value);
    return true;
  },
  vaultGet: async name => (vault.has(name) ? vault.get(name) : null),
  vaultDelete: async name => {
    vault.delete(name);
    return true;
  },
  __resetVault: () => vault.clear(),
  __vault: vault,
};

module.exports = { nodeCrypto };
