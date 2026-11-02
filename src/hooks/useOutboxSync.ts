import { useEffect } from 'react';
import { AppState } from 'react-native';
import { useAppStore } from './useAppStore';
import { syncNow } from '@/services/study/syncEngine';
export function useOutboxSync() {
  const remote = useAppStore(s => s.studyRemote);
  useEffect(() => {
    if (!remote.enabled || !remote.online) return;
    const run = () => {
      syncNow().catch(() => undefined);
    };
    run();
    const timer = setInterval(() => {
      if (useAppStore.getState().studyRemote.outbox.length) run();
    }, 15_000);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') run();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [remote.enabled, remote.online]);
  return {
    pendingCount: remote.outbox.length,
    syncing: remote.syncing,
    syncNow,
  };
}
