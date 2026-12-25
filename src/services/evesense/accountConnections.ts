import { z } from 'zod';
import { AUTOMATION_PROVIDERS } from '@/types/evesense';
import type { AutomationConnection } from '@/types/evesense';
import type { GatewayAccount } from './gatewayAccount';
import { gatewayAccountBase } from './gatewayAccount';
import { gatewayAdminBase } from './gatewayAdmin';
import { ACCOUNT_GATEWAY_URL } from '@/screens/Auth/accountGatewayConfig';

const canonicalDispatch = (url: string) => {
  const base = gatewayAdminBase(url);
  return Boolean(base && url === base + '/v1/tasks/dispatch');
};

export const connectionOwnerSchema = z.object({
  issuer: z.string().max(300),
  email: z.string().email().max(254),
});
export type ConnectionOwner = z.infer<typeof connectionOwnerSchema>;

const profileSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(100),
  provider: z.enum(AUTOMATION_PROVIDERS),
  dispatchUrl: z.string().max(400).refine(canonicalDispatch).optional(),
});
export type AccountConnectionProfile = z.infer<typeof profileSchema>;

const changeSchema = z.object({
  owner: connectionOwnerSchema,
  id: z.string().min(1).max(100),
  profile: profileSchema.nullable(),
});
export type AccountConnectionChange = z.infer<typeof changeSchema>;

export function ownerForAccount(account: GatewayAccount | null): ConnectionOwner | undefined {
  return account && account.expiresAt > Date.now()
    ? { issuer: account.base, email: account.user.email.toLowerCase() } : undefined;
}

export const sameConnectionOwner = (a?: ConnectionOwner, b?: ConnectionOwner) =>
  Boolean(a && b && a.issuer === b.issuer && a.email === b.email);

export function needsGatewayAccount(connection: Pick<AutomationConnection, 'provider' | 'webhookUrl'>) {
  if (connection.provider !== 'gateway') return false;
  if (connection.webhookUrl.replace(/\/$/, '') === ACCOUNT_GATEWAY_URL) return true;
  const scope = gatewayAdminBase(connection.webhookUrl);
  return Boolean(scope && (scope === ACCOUNT_GATEWAY_URL || gatewayAccountBase(scope) !== scope));
}

export function partitionAccountConnections(connections: AutomationConnection[], owner?: ConnectionOwner) {
  const visible: AutomationConnection[] = [];
  const parked: AutomationConnection[] = [];
  for (const item of connections) {
    const unowned = !item.accountOwner && !item.gatewayAccountId;
    const visibleLegacy = unowned && (!needsGatewayAccount(item) ||
      (!item.deviceId && gatewayAdminBase(item.webhookUrl) === owner?.issuer));
    (visibleLegacy || sameConnectionOwner(item.accountOwner, owner) ? visible : parked).push(item);
  }
  return { connections: visible, parkedConnections: parked };
}

export function queueAccountConnectionChange(changes: AccountConnectionChange[],
  connection: Pick<AutomationConnection, 'id' | 'name' | 'provider' | 'webhookUrl' | 'gatewayAccountId' | 'accountOwner'>,
  deleted = false) {
  const owner = connection.accountOwner;
  if (!owner) return changes;
  const profile: AccountConnectionProfile | null = deleted ? null : {
    id: connection.id,
    name: connection.name,
    provider: connection.provider,
    ...(connection.provider === 'gateway' && connection.gatewayAccountId && canonicalDispatch(connection.webhookUrl)
      ? { dispatchUrl: connection.webhookUrl } : {}),
  };
  return [...changes.filter(change => change.id !== connection.id || !sameConnectionOwner(change.owner, owner)),
    { owner, id: connection.id, profile }];
}

export function parseAccountConnectionChanges(value: unknown): AccountConnectionChange[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap(item => {
    const result = changeSchema.safeParse(item);
    return result.success ? [result.data] : [];
  });
}

export async function exchangeAccountConnections(account: GatewayAccount, changes: AccountConnectionChange[]) {
  const url = account.base + '/v1/auth/account/connections';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const response = await fetch(url, { method: 'POST', credentials: 'omit', signal: controller.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + account.token },
      body: JSON.stringify({ changes: changes.map(({ id, profile }) => ({ id, profile })) }) });
    if (!response.ok || (response.url && response.url !== url)) throw new Error('accountConnections');
    return z.object({ connections: z.array(profileSchema).max(200) }).parse(await response.json()).connections;
  } finally {
    clearTimeout(timer);
  }
}
