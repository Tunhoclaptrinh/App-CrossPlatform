import { useEffect, useRef } from 'react';
import { useAppStore } from './useAppStore';
import { createAuthService } from '@/services/firebase/authService';
import type { FirebaseClient } from '@/services/firebase/client';

/** Mount once in the product auth boundary with a stable client reference. */
export function useFirebaseSession(
  client: FirebaseClient | null,
  onError: (error: Error) => void,
) {
  const errorHandler = useRef(onError);
  errorHandler.current = onError;
  useEffect(() => {
    if (!client) return;
    let active = true;
    useAppStore.getState().setSessionStatus('restoring');
    const unsubscribe = createAuthService(client).subscribeSession(
      user => {
        if (!active) return;
        const store = useAppStore.getState();
        if (store.user?.id !== user?.id) store.setNotifications([]);
        store.setUser(user);
        store.setSessionStatus(user ? 'authenticated' : 'anonymous');
      },
      error => {
        if (!active) return;
        useAppStore.getState().setUser(null);
        useAppStore.getState().setNotifications([]);
        useAppStore.getState().setSessionStatus('error');
        errorHandler.current(error);
      },
    );
    return () => {
      active = false;
      unsubscribe();
      useAppStore.getState().logout();
    };
  }, [client]);
  return useAppStore(state => state.sessionStatus);
}
