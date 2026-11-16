import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppAvatar } from '../AppAvatar';
import { AppBadge } from '../AppBadge';
import { AppListItem } from '../AppListItem';
import { AppText } from '../AppText';
import type { AppInboxItemProps } from './types';
import { styles } from './styles';

/** Shared row for conversation lists and notification feeds; no database coupling. */
export function AppInboxItem({
  title,
  preview,
  previewIcon,
  timeLabel,
  avatarUrl,
  online,
  unreadCount = 0,
  onPress,
}: AppInboxItemProps) {
  const { t } = useTranslation();
  const count = Math.max(0, Math.floor(unreadCount));
  return (
    <AppListItem
      title={title}
      subtitle={
        previewIcon ? (
          <View style={styles.preview}>
            {previewIcon}
            <AppText
              variant="caption"
              numberOfLines={1}
              style={styles.previewText}
            >
              {preview}
            </AppText>
          </View>
        ) : (
          preview
        )
      }
      numberOfLinesTitle={1}
      numberOfLinesSubtitle={1}
      showChevron={false}
      onPress={onPress}
      accessibilityLabel={`${title}, ${preview}, ${timeLabel}${
        count ? `, ${t('messaging.unread', { count })}` : ''
      }`}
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
          <AppText variant="caption">{timeLabel}</AppText>
          {count > 0 && (
            <AppBadge
              label={count > 99 ? '99+' : String(count)}
              variant="primary"
            />
          )}
        </View>
      }
    />
  );
}
