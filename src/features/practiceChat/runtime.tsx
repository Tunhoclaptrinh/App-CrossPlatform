import React, { createContext, useContext } from 'react';
import {
  createFirebaseClient,
  createAuthService,
  createChatService,
  createPresenceService,
} from '@/services/firebase';
import type { ChatFirebaseConfig } from './config';
import { emulatorHost } from './config';
import { goOffline, goOnline } from 'firebase/database';
export function createChatRuntime(config: ChatFirebaseConfig) {
  const client = createFirebaseClient({
    name: `practice05-${config.projectId}-${config.mode}`,
    config,
    ...(config.mode === 'emulator'
      ? { emulator: { host: emulatorHost() } }
      : {}),
  });
  const auth = createAuthService(client);
  const presence = createPresenceService(client);
  let stopPresence: (() => Promise<void>) | null = null;
  let cleanup = Promise.resolve();
  const stop = () => {
    const previous = stopPresence;
    stopPresence = null;
    if (previous) cleanup = cleanup.then(previous);
    return cleanup;
  };
  const settlePresence = async () => {
    cleanup = stop().catch(() => undefined);
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        cleanup,
        new Promise<void>(resolve => {
          timer = setTimeout(resolve, 1500);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  };
  return {
    client,
    auth: {
      ...auth,
      async signIn(email: string, password: string) {
        const result = await auth.signIn(email, password);
        goOnline(client.database);
        return result;
      },
      register(input: Parameters<typeof auth.register>[0]) {
        goOnline(client.database);
        return auth.register(input);
      },
    },
    chat: createChatService(client),
    presence,
    startPresence(onError: (error: Error) => void) {
      let cancelled = false;
      cleanup
        .then(() => {
          if (!cancelled && !stopPresence)
            stopPresence = presence.start(onError);
        })
        .catch(onError);
      return () => {
        cancelled = true;
        return stop();
      };
    },
    async signOut() {
      await settlePresence();
      goOffline(client.database);
      await auth.signOut();
    },
    async dispose() {
      try {
        await settlePresence();
      } finally {
        goOffline(client.database);
        await client.dispose();
      }
    },
  };
}
export type ChatRuntime = ReturnType<typeof createChatRuntime>;
export const ChatRuntimeContext = createContext<ChatRuntime | null>(null);
export function useChatRuntime() {
  const runtime = useContext(ChatRuntimeContext);
  if (!runtime) throw new Error('Chat runtime is not ready');
  return runtime;
}
export function ChatRuntimeProvider({
  runtime,
  children,
}: {
  runtime: ChatRuntime;
  children: React.ReactNode;
}) {
  return (
    <ChatRuntimeContext.Provider value={runtime}>
      {children}
    </ChatRuntimeContext.Provider>
  );
}
