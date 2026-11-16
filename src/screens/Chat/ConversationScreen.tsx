import { ChatScreenLayout } from './ChatScreenLayout';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  AppState,
  FlatList,
  Linking,
  Platform,
  View,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  AppActionSheet,
  AppChatHeaderTitle,
  AppMessageBubble,
  AppMessageComposer,
  AppTypingIndicator,
  AppText,
  AppButton,
  EmptyState,
} from '@/components';
import { useAppStore, useThemeMode, useConversationActivity } from '@/hooks';
import { useChatRuntime } from '@/features/practiceChat/runtime';
import type { ConversationScreenProps } from '@/features/practiceChat/types';
import {
  formatChatTime,
  reconcileWindow,
} from '@/features/practiceChat/helpers';
import { mergeMessages } from '@/services/messaging';
import { mediaService, MediaError } from '@/services/media';
import { MESSAGE_REACTIONS } from '@/types/messaging';
import type {
  ChatMessage,
  MessageCursor,
  MessageReaction,
} from '@/types/messaging';
import { createChatStyles } from './styles';

const maintainPosition = {
  minIndexForVisible: 0,
  autoscrollToTopThreshold: 80,
};
export function ConversationScreen({
  route,
  navigation,
}: ConversationScreenProps) {
  const { convId, peerId } = route.params;
  const runtime = useChatRuntime();
  const { t, i18n } = useTranslation();
  const { theme, reduceMotion } = useThemeMode();
  const styles = useMemo(() => createChatStyles(theme), [theme]);
  const uid = useAppStore(state => state.user?.id);
  const profiles = useAppStore(state => state.chatProfiles);
  const presence = useAppStore(state => state.chatPresence[peerId]);
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(
    AppState.currentState === 'active',
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [target, setTarget] = useState<ChatMessage | null>(null);
  const [peerTyping, setPeerTyping] = useState(false);
  const [peerReadAt, setPeerReadAt] = useState(0);
  const [cursor, setCursor] = useState<MessageCursor | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [retry, setRetry] = useState(0);
  const list = useRef<FlatList<ChatMessage>>(null);
  const nearBottom = useRef(true);
  const latestWindow = useRef(new Set<string>());
  const paging = useRef(false);
  const mounted = useRef(true);
  const busy = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state =>
      setForeground(state === 'active'),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (!focused || !foreground) return;
    let active = true;
    setLoading(true);
    const onData = (records: ChatMessage[]) => {
      if (!active) return;
      const previous = latestWindow.current;
      latestWindow.current = new Set(records.map(message => message.id));
      setMessages(current => reconcileWindow(current, records, previous));
      setLoading(false);
      if (!cursor) setHasMore(records.length === 20);
    };
    const onError = () => {
      if (active) {
        setLoading(false);
        setError(t('practiceChat.dataError'));
      }
    };
    const stop = cursor
      ? runtime.chat.subscribeLoadedRange(convId, cursor, onData, onError)
      : runtime.chat.subscribeLatest(convId, onData, onError);
    return () => {
      active = false;
      stop();
    };
  }, [runtime, convId, focused, foreground, cursor, retry, t]);
  useEffect(() => {
    if (!focused || !foreground || loading) return;
    let active = true;
    runtime.chat.markRead(convId).catch(() => {
      if (active) setError(t('practiceChat.dataError'));
    });
    return () => {
      active = false;
    };
  }, [runtime, convId, focused, foreground, loading, messages, t]);
  useEffect(() => {
    if (nearBottom.current && messages.length)
      requestAnimationFrame(() =>
        list.current?.scrollToOffset({ offset: 0, animated: !reduceMotion }),
      );
  }, [messages.length, reduceMotion]);
  const notifyTyping = useConversationActivity(
    runtime.chat,
    convId,
    focused,
    useCallback(() => setError(t('practiceChat.dataError')), [t]),
  );
  useEffect(() => {
    if (!focused || !foreground) return;
    const stopTyping = runtime.chat.subscribeTyping(
      convId,
      uids => setPeerTyping(uids.includes(peerId)),
      () => setPeerTyping(false),
    );
    const stopRead = runtime.chat.subscribeReadStatus(
      convId,
      status => setPeerReadAt(status[peerId] ?? 0),
      () => setPeerReadAt(0),
    );
    return () => {
      stopTyping();
      stopRead();
      setPeerTyping(false);
    };
  }, [runtime, convId, peerId, focused, foreground]);
  const older = useCallback(async () => {
    if (!hasMore || paging.current || !messages[0]) return;
    paging.current = true;
    setLoadingMore(true);
    try {
      const records = await runtime.chat.loadOlder(convId, {
        createdAt: messages[0].createdAt,
        id: messages[0].id,
      });
      if (mounted.current) {
        setHasMore(records.length === 20);
        if (records.length) {
          setMessages(current => mergeMessages(current, records));
          setCursor({ createdAt: records[0].createdAt, id: records[0].id });
        }
      }
    } catch {
      if (mounted.current) setError(t('practiceChat.dataError'));
    } finally {
      paging.current = false;
      if (mounted.current) setLoadingMore(false);
    }
  }, [runtime, convId, hasMore, messages, t]);
  const sendText = async (text: string) => {
    if (busy.current || !text.trim()) return;
    busy.current = true;
    setSending(true);
    setError('');
    try {
      await runtime.chat.sendMessage(convId, { type: 'text', text });
      if (mounted.current) {
        setDraft('');
        notifyTyping('');
        nearBottom.current = true;
        list.current?.scrollToOffset({ offset: 0, animated: !reduceMotion });
      }
    } catch {
      if (mounted.current) setError(t('practiceChat.sendError'));
    } finally {
      busy.current = false;
      if (mounted.current) setSending(false);
    }
  };
  const sendLocation = async () => {
    if (busy.current) return;
    busy.current = true;
    setLocating(true);
    setError('');
    try {
      const location = await mediaService.getCurrentLocation();
      if (mounted.current) {
        await runtime.chat.sendMessage(convId, {
          type: 'location',
          ...location,
        });
        nearBottom.current = true;
        list.current?.scrollToOffset({ offset: 0, animated: !reduceMotion });
      }
    } catch (failure) {
      if (mounted.current)
        setError(
          t(
            failure instanceof MediaError &&
              failure.code === 'permission-denied'
              ? 'practiceChat.locationDenied'
              : 'practiceChat.locationError',
          ),
        );
    } finally {
      busy.current = false;
      if (mounted.current) setLocating(false);
    }
  };
  const react = async (message: ChatMessage, reaction: MessageReaction) => {
    setTarget(null);
    try {
      await runtime.chat.react(
        convId,
        message.id,
        message.reactions?.[uid ?? ''] === reaction ? null : reaction,
      );
    } catch {
      if (mounted.current) setError(t('practiceChat.dataError'));
    }
  };
  const recall = async (message: ChatMessage) => {
    setTarget(null);
    try {
      await runtime.chat.recall(convId, message.id);
    } catch {
      if (mounted.current) setError(t('practiceChat.dataError'));
    }
  };
  const sheetActions = target
    ? [
        ...MESSAGE_REACTIONS.map(reaction => ({
          id: reaction,
          label: `${reaction}  ${t(`messaging.reactionLabels.${reaction}`)}`,
          onPress: () => react(target, reaction),
        })),
        ...(target.senderId === uid
          ? [
              {
                id: 'recall',
                label: t('messaging.recall'),
                description: t('messaging.recallConfirm'),
                destructive: true,
                onPress: () => recall(target),
              },
            ]
          : []),
      ]
    : [];
  const ordered = useMemo(() => [...messages].reverse(), [messages]);
  const peer = profiles.find(profile => profile.id === peerId);
  const name = peer?.name ?? route.params.name;
  const online = presence?.online ?? false;
  return (
    <ChatScreenLayout
      header={{
        centerContent: (
          <AppChatHeaderTitle
            name={name}
            avatarUrl={peer?.avatarUrl}
            online={online}
            typing={peerTyping}
            onlineLabel={t('practiceChat.online')}
            offlineLabel={t('practiceChat.offline')}
            typingLabel={t('messaging.typing')}
          />
        ),
        titleAlign: 'left',
        showBack: true,
        onBack: () => navigation.goBack(),
      }}
      scrollable={false}
      footerVariant="floating"
      disableKeyboardDismiss
      contentContainerStyle={styles.chatArea}
      footer={
        <View style={styles.stack}>
          {locating && <AppText>{t('practiceChat.locating')}</AppText>}
          <AppMessageComposer
            compact
            inputVariant="outline"
            value={draft}
            onChangeText={text => {
              setDraft(text);
              notifyTyping(text);
            }}
            onSend={sendText}
            onLocationPress={sendLocation}
            busy={sending || locating}
            error={error || undefined}
          />
        </View>
      }
    >
      {loading && !messages.length ? (
        <ActivityIndicator color={theme.primary} />
      ) : !messages.length ? (
        <EmptyState
          title={t('practiceChat.startConversation')}
          description={t('practiceChat.emptyChatBody')}
        />
      ) : (
        <FlatList
          ref={list}
          data={ordered}
          inverted
          style={styles.chatList}
          contentContainerStyle={styles.messageList}
          keyExtractor={item => item.id}
          maintainVisibleContentPosition={maintainPosition}
          keyboardShouldPersistTaps="handled"
          onScroll={event => {
            nearBottom.current = event.nativeEvent.contentOffset.y < 80;
          }}
          scrollEventThrottle={16}
          ListHeaderComponent={peerTyping ? <AppTypingIndicator /> : undefined}
          ListFooterComponent={
            loadingMore ? (
              <ActivityIndicator color={theme.primary} />
            ) : hasMore ? (
              <AppButton
                title={t('practiceChat.older')}
                variant="ghost"
                onPress={older}
              />
            ) : undefined
          }
          renderItem={({ item }) => (
            <AppMessageBubble
              message={item}
              onLongPress={() => setTarget(item)}
              onReactionPress={reaction => react(item, reaction)}
              own={item.senderId === uid}
              timeLabel={formatChatTime(item.createdAt, i18n.language)}
              status={
                item.senderId === uid
                  ? peerReadAt >= item.createdAt
                    ? 'seen'
                    : 'sent'
                  : undefined
              }
              statusLabel={
                peerReadAt >= item.createdAt
                  ? t('messaging.seen')
                  : t('messaging.sent')
              }
              onLocationPress={async (lat, lng) => {
                const web = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
                try {
                  const native =
                    Platform.OS === 'android'
                      ? `geo:${lat},${lng}?q=${lat},${lng}`
                      : web;
                  await Linking.openURL(native);
                } catch {
                  try {
                    await Linking.openURL(web);
                  } catch {
                    setError(t('practiceChat.mapError'));
                  }
                }
              }}
            />
          )}
        />
      )}
      {!!error && (
        <AppButton
          title={t('common.retry')}
          variant="ghost"
          onPress={() => {
            setError('');
            setRetry(value => value + 1);
          }}
        />
      )}
      <AppActionSheet
        visible={!!target}
        onClose={() => setTarget(null)}
        title={t('messaging.actions')}
        cancelLabel={t('common.cancel')}
        actions={sheetActions}
      />
    </ChatScreenLayout>
  );
}
