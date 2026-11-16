import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  AppScreenLayout,
  AppInboxItem,
  AppText,
  AppButton,
  EmptyState,
} from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { useChatRuntime } from '@/features/practiceChat/runtime';
import type { ChatRootParams } from '@/features/practiceChat/types';
import type { Conversation, ChatMessage, UserChat } from '@/types/messaging';
import { messagePreview } from '@/services/messaging';
import { formatChatTime } from '@/features/practiceChat/helpers';
import { createChatStyles } from './styles';

function ConversationRow({ item }: { item: UserChat }) {
  const runtime = useChatRuntime();
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<ChatRootParams>>();
  const uid = useAppStore(state => state.user?.id);
  const profiles = useAppStore(state => state.chatProfiles);
  const presence = useAppStore(state => state.chatPresence);
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [message, setMessage] = useState<ChatMessage | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    runtime.chat
      .getConversation(item.id)
      .then(value => {
        if (active) setConversation(value);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [runtime, item.id]);
  useEffect(() => {
    let active = true;
    setMessage(null);
    if (!item.lastMessage) return;
    const stop = runtime.chat.subscribeMessage(
      item.id,
      item.lastMessage,
      value => {
        if (active) setMessage(value);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
      stop();
    };
  }, [runtime, item.id, item.lastMessage]);
  const peerId = Object.keys(conversation?.members ?? {}).find(
    id => id !== uid,
  );
  const peer = profiles.find(profile => profile.id === peerId);
  const title =
    conversation?.type === 'group'
      ? conversation.name
      : peer?.name ?? t('practiceChat.unknownUser');
  return (
    <AppInboxItem
      title={title}
      avatarUrl={peer?.avatarUrl}
      online={peerId ? presence[peerId]?.online : undefined}
      preview={
        failed
          ? t('practiceChat.dataError')
          : message
          ? messagePreview(message, {
              image: t('messaging.image'),
              location: t('messaging.location'),
              recalled: t('messaging.recalled'),
            })
          : t('practiceChat.startConversation')
      }
      timeLabel={formatChatTime(item.updatedAt, i18n.language, true)}
      unreadCount={item.unread}
      onPress={() => {
        if (peerId && conversation)
          navigation.navigate('Conversation', {
            convId: item.id,
            peerId,
            name: title,
          });
      }}
    />
  );
}
export function InboxScreen() {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createChatStyles(theme), [theme]);
  const chats = useAppStore(state => state.chatInbox);
  const loading = useAppStore(state => state.chatInboxLoading);
  const error = useAppStore(state => state.chatDataError);
  return (
    <AppScreenLayout
      header={{
        title: t('practiceChat.tabs.Inbox'),
        subtitle: t('practiceChat.inboxBody'),
      }}
      scrollable={false}
      bottomInset={false}
      surface="solid"
      contentContainerStyle={styles.content}
    >
      {error && (
        <>
          <AppText accessibilityRole="alert" style={styles.error}>
            {t('practiceChat.dataError')}
          </AppText>
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={() => useAppStore.getState().retryChatData()}
          />
        </>
      )}
      {loading ? (
        <ActivityIndicator color={theme.primary} />
      ) : (
        <FlatList
          data={chats}
          keyExtractor={item => item.id}
          renderItem={({ item }) => <ConversationRow item={item} />}
          ListEmptyComponent={
            <EmptyState
              title={t('practiceChat.emptyInbox')}
              description={t('practiceChat.emptyInboxBody')}
            />
          }
        />
      )}
    </AppScreenLayout>
  );
}
