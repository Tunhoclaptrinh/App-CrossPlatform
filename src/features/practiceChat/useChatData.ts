import { useEffect } from 'react';
import { useAppStore } from '@/hooks/useAppStore';
import type { ChatRuntime } from './runtime';

export function useChatData(
  runtime: ChatRuntime,
  uid: string | undefined,
  enabled: boolean,
) {
  const retry = useAppStore(state => state.chatDataRetry);
  useEffect(() => {
    if (!uid || !enabled) return;
    let active = true;
    const stops = new Map<string, () => void>();
    const current = () => active && useAppStore.getState().user?.id === uid;
    const fail = () => {
      if (current())
        useAppStore
          .getState()
          .setChatData({
            chatDataError: true,
            chatDirectoryLoading: false,
            chatInboxLoading: false,
          });
    };
    useAppStore
      .getState()
      .setChatData({
        chatDirectoryLoading: true,
        chatInboxLoading: true,
        chatDataError: false,
      });
    const stopProfiles = runtime.chat.subscribeContacts(profiles => {
      if (!current()) return;
      useAppStore
        .getState()
        .setChatData({ chatProfiles: profiles, chatDirectoryLoading: false });
      const ids = new Set(profiles.map(profile => profile.id));
      stops.forEach((stop, id) => {
        if (!ids.has(id)) {
          stop();
          stops.delete(id);
        }
      });
      for (const profile of profiles)
        if (!stops.has(profile.id))
          stops.set(
            profile.id,
            runtime.presence.subscribe(
              profile.id,
              presence => {
                if (current())
                  useAppStore
                    .getState()
                    .setChatData({
                      chatPresence: {
                        ...useAppStore.getState().chatPresence,
                        [profile.id]: presence,
                      },
                    });
              },
              fail,
            ),
          );
    }, fail);
    const stopInbox = runtime.chat.subscribeUserChats(chatInbox => {
      if (current())
        useAppStore
          .getState()
          .setChatData({ chatInbox, chatInboxLoading: false });
    }, fail);
    return () => {
      active = false;
      stopProfiles();
      stopInbox();
      stops.forEach(stop => stop());
    };
  }, [runtime, uid, enabled, retry]);
}
