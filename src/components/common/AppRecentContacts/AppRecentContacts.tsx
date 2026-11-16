import React, { useMemo } from 'react';
import { FlatList, Pressable } from 'react-native';
import { useThemeMode } from '@/hooks/useThemeMode';
import { AppAvatar } from '../AppAvatar';
import { AppText } from '../AppText';
import type { AppRecentContact, AppRecentContactsProps } from './types';
import { createRecentStyles } from './styles';

const firstName = (name: string) => name.trim().split(/\s+/).pop() ?? name;

/** Messenger-style horizontal strip of recent people with presence dot and unread count. */
export function AppRecentContacts({
  items,
  onPress,
  busyId,
}: AppRecentContactsProps) {
  const { theme } = useThemeMode();
  const styles = useMemo(() => createRecentStyles(theme), [theme]);
  if (!items.length) return null;
  const renderItem = ({ item }: { item: AppRecentContact }) => {
    const unread = (item.unreadCount ?? 0) > 0;
    return (
      <Pressable
        style={[styles.item, busyId === item.id && styles.busy]}
        accessibilityRole="button"
        accessibilityLabel={item.name}
        disabled={!!busyId}
        onPress={() => onPress(item)}
      >
        <AppAvatar
          name={item.name}
          source={item.avatarUrl}
          size="lg"
          status={
            item.online === undefined
              ? undefined
              : item.online
              ? 'online'
              : undefined
          }
          badgeCount={unread ? item.unreadCount : undefined}
        />
        <AppText
          variant="caption"
          numberOfLines={1}
          style={[styles.name, unread && styles.nameUnread]}
        >
          {firstName(item.name)}
        </AppText>
      </Pressable>
    );
  };
  return (
    <FlatList
      horizontal
      data={items}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      style={styles.list}
      contentContainerStyle={styles.content}
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    />
  );
}
