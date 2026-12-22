import type { AutomationConnection } from '@/types/evesense';

/**
 * A Gateway answers 401/403 to a device it no longer accepts (revoked by an
 * admin, or keys that no longer match: FRS FR-28 E1). Only a paired device
 * (one with a device id) can be revoked; a hand-made connection with a wrong
 * admin token is an ordinary error.
 */
export function isGatewayRefusal(
  connection: Pick<AutomationConnection, 'provider' | 'deviceId'>,
  status?: number,
): boolean {
  return (
    connection.provider === 'gateway' &&
    Boolean(connection.deviceId) &&
    (status === 401 || status === 403)
  );
}

type RevokedListener = (connectionId: string) => void;
const listeners = new Set<RevokedListener>();

/** The store listens here so a refused send marks the connection, without the dispatcher importing the store. */
export function onGatewayRevoked(listener: RevokedListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function reportGatewayRevoked(connectionId: string) {
  listeners.forEach(listener => {
    try {
      listener(connectionId);
    } catch {
      /* A failing listener never breaks the send result. */
    }
  });
}
