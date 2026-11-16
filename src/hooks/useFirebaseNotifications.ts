import { useEffect, useRef } from 'react';
import { useAppStore } from './useAppStore';
import { createChatService } from '@/services/firebase/chatService';
import type { FirebaseClient } from '@/services/firebase/client';

/** Opt-in feed binding to the existing store; account changes discard stale callbacks. */
export function useFirebaseNotifications(
  client: FirebaseClient | null,
  onError: (error: Error) => void,
) {
  const uid = useAppStore(state =>
    state.sessionStatus === 'authenticated' ? state.user?.id : undefined,
  );
  const errorHandler = useRef(onError);
  errorHandler.current = onError;
  useEffect(() => {
    if (!client || !uid) return;
    let active = true;
    const unsubscribe = createChatService(client).subscribeNotifications(
      records => {
        if (active && useAppStore.getState().user?.id === uid)
          useAppStore.getState().setNotifications(records);
      },
      error => {
        if (active) errorHandler.current(error);
      },
    );
    return () => {
      active = false;
      unsubscribe();
      useAppStore.getState().setNotifications([]);
    };
  }, [client, uid]);
  return useAppStore(
    state =>
      state.notifications.filter(notification => !notification.read).length,
  );
}
