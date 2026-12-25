import { getNativeCrypto } from '@/services/security/nativeCrypto';
import { secureStorage } from '@/services/storage/secureStorage';

const VAULT_NAME = 'openai.routerKey';
const STORAGE_KEY = 'cloudRouter.openaiKey';

export async function saveRouterKey(key: string): Promise<void> {
  const value = key.trim();
  if (!value) return clearRouterKey();
  const vault = getNativeCrypto();
  if (vault) await vault.vaultSet(VAULT_NAME, value);
  else await secureStorage.setItem(STORAGE_KEY, value);
}

export async function readRouterKey(): Promise<string | undefined> {
  try {
    const vault = getNativeCrypto();
    const value = vault ? await vault.vaultGet(VAULT_NAME) : await secureStorage.getItem<string>(STORAGE_KEY);
    return typeof value === 'string' && value.trim() ? value : undefined;
  } catch {
    return undefined;
  }
}

export async function clearRouterKey(): Promise<void> {
  const vault = getNativeCrypto();
  if (vault) await vault.vaultDelete(VAULT_NAME);
  else await secureStorage.removeItem(STORAGE_KEY);
}

export const routerKeyHint = (key: string) => `••••${key.trim().slice(-4)}`;
