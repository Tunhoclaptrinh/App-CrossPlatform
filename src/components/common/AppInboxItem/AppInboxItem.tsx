import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '@/hooks/useThemeMode';
import { AppAvatar } from '../AppAvatar';
import { AppListItem } from '../AppListItem';
import { AppText } from '../AppText';
import { AppTypingIndicator } from '../AppTypingIndicator';
import type { AppInboxItemProps } from './types';
import { createInboxItemStyles } from './styles';

/** Shared row for conversation lists and notification feeds; no database coupling. */
export function AppInboxItem({
  title,
  preview,
  previewIcon,
  timeLabel,
  avatarUrl,
  online,
  unreadCount = 0,
  typing = false,
  typingLabel,
  onPress,
}: AppInboxItemProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createInboxItemStyles(theme), [theme]);
  const count = Math.max(0, Math.floor(unreadCount));
  const unread = count > 0;
  const typingText = typingLabel ?? t('messaging.typing');
  return (
    <AppListItem
      title={title}
      titleStyle={unread ? styles.titleUnread : styles.title}
      subtitle={
        typing ? (
          <View style={styles.preview}>
            <AppTypingIndicator bubble={false} dotSize={4} />
            <AppText
              variant="caption"
              numberOfLines={1}
              style={styles.typingText}
            >
              {typingText}
            </AppText>
          </View>
        ) : (
          <View style={styles.preview}>
            {previewIcon}
            <AppText
              variant="caption"
              numberOfLines={1}
              style={[styles.previewText, unread && styles.previewUnread]}
            >
              {preview}
            </AppText>
          </View>
        )
      }
      numberOfLinesTitle={1}
      numberOfLinesSubtitle={1}
      showChevron={false}
      onPress={onPress}
      accessibilityLabel={`${title}, ${
        typing ? typingText : preview
      }, ${timeLabel}${unread ? `, ${t('messaging.unread', { count })}` : ''}`}
      leading={
        <AppAvatar
          name={title}
          source={avatarUrl}
          status={
            online === undefined ? undefined : online ? 'online' : 'offline'
          }
        />
      }
      trailing={
        <View style={styles.trailing}>
          <AppText
            variant="caption"
            style={unread ? styles.timeUnread : styles.time}
          >
            {timeLabel}
          </AppText>
          {unread && (
            <View style={styles.count} testID="inbox-unread-count">
              <AppText style={styles.countText}>
                {count > 99 ? '99+' : String(count)}
              </AppText>
            </View>
          )}
        </View>
      }
    />
  );
}
