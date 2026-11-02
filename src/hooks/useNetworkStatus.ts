import { useCallback, useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useAppStore } from './useAppStore';
export interface NetworkStatus {
  isConnected: boolean;
  isOnline: boolean;
  isChecking: boolean;
  checkConnection: () => Promise<boolean>;
}
export function useNetworkStatus(_pingUrl?: string): NetworkStatus {
  const isOnline = useAppStore(s => s.studyRemote.online);
  const hydrated = useAppStore(s => s.studyHydrated);
  const failed = useAppStore(s => s.studyHydrationFailed);
  const [isChecking, setChecking] = useState(false);
  const update = useCallback((connected: boolean | null) => {
    const online = connected !== false;
    const s = useAppStore.getState();
    if (!s.studyHydrated || s.studyHydrationFailed) return online;
    useAppStore.setState({ studyRemote: { ...s.studyRemote, online } });
    return online;
  }, []);
  useEffect(
    () => NetInfo.addEventListener(state => update(state.isConnected)),
    [update, hydrated, failed],
  );
  const checkConnection = useCallback(async () => {
    setChecking(true);
    try {
      return update((await NetInfo.fetch()).isConnected);
    } finally {
      setChecking(false);
    }
  }, [update]);
  // A LAN mock server does not require public Internet reachability.
  return { isConnected: isOnline, isOnline, isChecking, checkConnection };
}
