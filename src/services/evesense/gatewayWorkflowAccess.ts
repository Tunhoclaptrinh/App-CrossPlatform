import type { AutomationConnection } from '@/types/evesense';
import { gatewayAdminBase } from './gatewayAdmin';
import { gatewayAccountBase } from './gatewayAccount';

type GatewayDestination = Pick<AutomationConnection, 'provider' | 'webhookUrl'>;

export function isGatewayAccountDestination(connection: GatewayDestination, base: string) {
  const scoped = connection.provider === 'gateway' && gatewayAdminBase(connection.webhookUrl);
  return Boolean(scoped && gatewayAccountBase(scoped) === base);
}

/** Remove an unused Gateway root together with its last account workflow. */
export function includeUnusedGatewayRoots(
  connections: AutomationConnection[],
  removed: Set<string>,
  bases: Set<string>,
) {
  for (const connection of connections) {
    if (removed.has(connection.id) || connection.provider !== 'gateway' ||
      (!connection.deviceId && !connection.gatewayAccountId)) continue;
    const scope = gatewayAdminBase(connection.webhookUrl);
    if (scope) bases.delete(gatewayAccountBase(scope));
  }
  for (const connection of connections) {
    if (connection.provider !== 'gateway' || connection.deviceId || connection.gatewayAccountId ||
      connection.authHeaderValue || connection.lastTestStatus === 'success') continue;
    const scope = gatewayAdminBase(connection.webhookUrl) ?? connection.webhookUrl.trim().replace(/\/$/, '');
    if (bases.has(scope)) removed.add(connection.id);
  }
}

// Read the current store at send time so a queued dispatch cannot use a stale connection after sign-out.
let signedOutInStore: (id: string) => boolean = () => false;

export function setGatewayWorkflowAccessReader(read: typeof signedOutInStore) {
  signedOutInStore = read;
}

export function isGatewayWorkflowSignedOut(connection?: Pick<AutomationConnection, 'provider' | 'gatewaySignedOut'> & { id?: string }) {
  return Boolean(connection && (
    (connection.provider === 'gateway' && connection.gatewaySignedOut === true) ||
    (connection.id && signedOutInStore(connection.id))
  ));
}
