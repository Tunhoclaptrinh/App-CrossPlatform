import type { AutomationConnection } from '@/types/evesense';
import { generateSecret } from './signing';
import { getNativeCrypto } from './nativeCrypto';

/**
 * Connection secrets live in the Android Keystore-backed vault. The persisted
 * store only keeps this marker, so AsyncStorage/backups never hold raw secrets.
 */
export const VAULT_MARKER = '__vault__';

export const SECRET_FIELDS = ['authHeaderValue', 'encryptionKey', 'signingSecret'] as const;
export type SecretField = (typeof SECRET_FIELDS)[number];
export type ConnectionSecrets = Partial<Record<SecretField, string>>;

const vaultName = (id: string, field: SecretField) => `conn.${id}.${field}`;

export const isVaultRef = (value: string | undefined) => value === VAULT_MARKER;

/**
 * Saves the given secrets for a connection and returns the store-safe values
 * (marker for saved, undefined for cleared). `undefined` input leaves a field
 * untouched (returns the marker when one is already stored).
 */
export async function saveConnectionSecrets(
  id: string,
  secrets: ConnectionSecrets,
  previous?: Pick<AutomationConnection, SecretField>,
): Promise<ConnectionSecrets> {
  const vault = getNativeCrypto();
  const result: ConnectionSecrets = {};
  for (const field of SECRET_FIELDS) {
    const value = secrets[field];
    if (value === undefined) {
      result[field] = previous?.[field];
      continue;
    }
    const trimmed = value.trim();
    if (!vault) {
      // No vault on this platform (e.g. iOS build not done): keep the value as is.
      result[field] = trimmed || undefined;
      continue;
    }
    if (trimmed) {
      await vault.vaultSet(vaultName(id, field), trimmed);
      result[field] = VAULT_MARKER;
    } else {
      await vault.vaultDelete(vaultName(id, field));
      result[field] = undefined;
    }
  }
  return result;
}

/** Returns a copy with vault markers replaced by the real secrets. */
export async function resolveConnection<T extends AutomationConnection | undefined>(
  connection: T,
): Promise<T> {
  if (!connection) return connection;
  const vault = getNativeCrypto();
  const resolved: AutomationConnection = { ...connection };
  for (const field of SECRET_FIELDS) {
    if (isVaultRef(resolved[field])) {
      resolved[field] = (vault ? await vault.vaultGet(vaultName(connection.id, field)) : null) ?? undefined;
    }
  }
  return resolved as T;
}

export async function deleteConnectionSecrets(id: string) {
  const vault = getNativeCrypto();
  if (!vault) return;
  await Promise.all(SECRET_FIELDS.map(field => vault.vaultDelete(vaultName(id, field))));
}

/**
 * One-time move of plain secrets from the store into the vault, and a fresh
 * signing secret for connections created before request signing existed.
 * Returns the store-safe connection list and whether anything changed.
 */
export async function migrateConnectionSecrets(
  connections: AutomationConnection[],
): Promise<{ connections: AutomationConnection[]; changed: boolean }> {
  if (!getNativeCrypto()) return { connections, changed: false };
  let changed = false;
  const next: AutomationConnection[] = [];
  for (const connection of connections) {
    if (connection.provider === 'device') {
      next.push(connection);
      continue;
    }
    const pending: ConnectionSecrets = {};
    for (const field of SECRET_FIELDS) {
      const value = connection[field];
      if (value && !isVaultRef(value)) pending[field] = value;
    }
    if (!connection.signingSecret) pending.signingSecret = await generateSecret();
    if (Object.keys(pending).length === 0) {
      next.push(connection);
      continue;
    }
    changed = true;
    const stored = await saveConnectionSecrets(connection.id, pending, connection);
    next.push({ ...connection, ...stored });
  }
  return { connections: next, changed };
}
