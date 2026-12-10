import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAppStore } from '@/hooks';
import { onOutboxChanged, runDueDeliveries } from '@/services/evesense';

/**
 * Foreground-only automatic sender (SRS FR-TXN-05/07): runs when the app opens
 * or returns to the foreground, then wakes up exactly when the next queued item
 * is due. Nothing runs in the background (no capture, no listening).
 */
export function useOutboxAutoSync() {
  const hydration = useAppStore(state => state.storeHydrationStatus);
  useEffect(() => {
    if (hydration !== 'ready') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    let active = AppState.currentState === 'active';
    let cancelled = false;

    const run = async () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
      if (cancelled || !active) return;
      const { quickTasks, connections } = useAppStore.getState();
      const result = await runDueDeliveries(quickTasks, connections).catch(() => undefined);
      if (cancelled || !active || !result?.nextDueAt) return;
      timer = setTimeout(run, Math.max(1000, result.nextDueAt - Date.now()));
    };

    run();
    const appState = AppState.addEventListener('change', state => {
      active = state === 'active';
      if (active) run();
      else if (timer) clearTimeout(timer);
    });
    // New outbox entries (e.g. a send that just failed) get scheduled promptly.
    const unsubscribe = onOutboxChanged(() => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(run, 1500);
    });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      if (debounce) clearTimeout(debounce);
      appState.remove();
      unsubscribe();
    };
  }, [hydration]);
}
