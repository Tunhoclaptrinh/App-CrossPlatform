import { ChatScreenLayout } from './ChatScreenLayout';
import React, { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList } from 'react-native';
import { Users } from 'lucide-react-native';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import {
  AppSearchBar,
  AppInboxItem,
  AppText,
  AppButton,
  EmptyState,
} from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { removeVietnameseTones } from '@/utils/formatters';
import { useChatRuntime } from '@/features/practiceChat/runtime';
import type { ChatRootParams } from '@/features/practiceChat/types';
import { createChatStyles } from './styles';

export function ContactsScreen() {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createChatStyles(theme), [theme]);
  const profiles = useAppStore(state => state.chatProfiles);
  const presence = useAppStore(state => state.chatPresence);
  const loading = useAppStore(state => state.chatDirectoryLoading);
  const dataError = useAppStore(state => state.chatDataError);
  const [search, setSearch] = useState('');
  const [opening, setOpening] = useState('');
  const [error, setError] = useState('');
  const runtime = useChatRuntime();
  const navigation = useNavigation<NativeStackNavigationProp<ChatRootParams>>();
  const focused = useIsFocused();
  const filtered = useMemo(
    () =>
      profiles.filter(profile =>
        removeVietnameseTones(profile.name).includes(
          removeVietnameseTones(search.trim()),
        ),
      ),
    [profiles, search],
  );
  return (
    <ChatScreenLayout
      header={{
        title: t('practiceChat.tabs.Contacts'),
        subtitle: t('practiceChat.contactsBody'),
      }}
      scrollable={false}
      bottomInset={false}
      contentContainerStyle={styles.content}
    >
      <AppSearchBar
        value={search}
        onChangeText={setSearch}
        placeholder={t('practiceChat.searchPeople')}
      />
      {(dataError || !!error) && (
        <>
          <AppText accessibilityRole="alert" style={styles.error}>
            {error || t('practiceChat.dataError')}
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
          data={filtered}
          keyExtractor={item => item.id}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <EmptyState
              icon={<Users size={60} color={theme.primary} strokeWidth={1.3} />}
              title={t(
                search ? 'practiceChat.noMatches' : 'practiceChat.noContacts',
              )}
              description={t('practiceChat.noContactsBody')}
            />
          }
          renderItem={({ item }) => (
            <AppInboxItem
              title={item.name}
              avatarUrl={item.avatarUrl}
              preview={
                opening === item.id
                  ? t('practiceChat.opening')
                  : t(
                      presence[item.id]?.online
                        ? 'practiceChat.online'
                        : 'practiceChat.offline',
                    )
              }
              online={presence[item.id]?.online ?? false}
              timeLabel=""
              onPress={async () => {
                if (opening) return;
                setOpening(item.id);
                setError('');
                try {
                  const conversation = await runtime.chat.openDirect(item.id);
                  if (focused)
                    navigation.navigate('Conversation', {
                      convId: conversation.id,
                      peerId: item.id,
                      name: item.name,
                    });
                } catch {
                  setError(t('practiceChat.dataError'));
                } finally {
                  setOpening('');
                }
              }}
            />
          )}
        />
      )}
    </ChatScreenLayout>
  );
}
