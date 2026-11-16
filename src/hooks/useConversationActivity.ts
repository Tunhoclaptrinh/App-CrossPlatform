import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { ChatService } from '@/services/firebase/chatService';

/** Focus and foreground jointly control active-chat/typing state. */
export function useConversationActivity(
  service: ChatService | null,
  convId: string | null,
  focused: boolean,
  onError: (error: Error) => void,
) {
  const [foreground, setForeground] = useState(
    AppState.currentState === 'active',
  );
  const errorHandler = useRef(onError);
  errorHandler.current = onError;
  const activity = useRef<ReturnType<ChatService['startActivity']> | null>(
    null,
  );
  const cleanup = useRef<Promise<void>>(Promise.resolve());
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setForeground(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!service || !convId || !focused || !foreground) return;
    let cancelled = false;
    cleanup.current
      .then(() => {
        if (!cancelled)
          activity.current = service.startActivity(convId, error =>
            errorHandler.current(error),
          );
      })
      .catch(error => errorHandler.current(error));
    return () => {
      cancelled = true;
      const previous = activity.current;
      activity.current = null;
      if (previous)
        cleanup.current = previous
          .stop()
          .catch(error => errorHandler.current(error));
    };
  }, [service, convId, focused, foreground]);
  return useCallback((text: string) => {
    activity.current?.changed(text).catch(error => errorHandler.current(error));
  }, []);
}
