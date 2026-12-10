import { useEffect } from 'react';
import { useAppStore } from '@/hooks';
import { migrateConnectionSecrets } from '@/services/security';

/**
 * Once the store is hydrated, moves any plain connection secrets into the
 * Keystore vault and gives older connections a signing secret. Idempotent.
 */
export function useConnectionSecretMigration() {
  const hydration = useAppStore(state => state.storeHydrationStatus);
  useEffect(() => {
    if (hydration !== 'ready') return;
    let cancelled = false;
    migrateConnectionSecrets(useAppStore.getState().connections)
      .then(result => {
        if (!cancelled && result.changed) useAppStore.setState({ connections: result.connections });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [hydration]);
}
