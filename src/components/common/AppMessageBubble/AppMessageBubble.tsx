import React, { useMemo } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MapPin, ArrowUpRight } from 'lucide-react-native';
import { useThemeMode } from '@/hooks/useThemeMode';
import { AppText } from '../AppText';
import { AppButton } from '../AppButton';
import type { MessageReaction } from '@/types/messaging';
import type { AppMessageBubbleProps } from './types';
import { createMessageBubbleStyles } from './styles';

export function AppMessageBubble({
  message,
  own,
  senderName,
  timeLabel,
  statusLabel,
  delivery = 'sent',
  onLongPress,
  onImagePress,
  onLocationPress,
  onReactionPress,
  onRetry,
}: AppMessageBubbleProps) {
  const { theme } = useThemeMode();
  const { t } = useTranslation();
  const styles = useMemo(() => createMessageBubbleStyles(theme), [theme]);
  const reactions = Object.values(message.reactions ?? {}).reduce<
    Partial<Record<MessageReaction, number>>
  >((counts, reaction) => {
    counts[reaction] = (counts[reaction] ?? 0) + 1;
    return counts;
  }, {});
  const canPress =
    !message.recalled &&
    ((message.type === 'image' && !!onImagePress) ||
      (message.type === 'location' && !!onLocationPress));
  return (
    <View style={[styles.row, own && styles.own]}>
      {!!senderName && !own && (
        <AppText variant="caption" style={styles.sender}>
          {senderName}
        </AppText>
      )}
      <Pressable
        style={[styles.bubble, own && styles.ownBubble]}
        accessibilityRole={canPress ? 'button' : undefined}
        accessibilityLabel={
          message.recalled
            ? t('messaging.recalled')
            : message.type === 'text'
            ? message.text
            : t(`messaging.${message.type}`)
        }
        onLongPress={message.recalled ? undefined : onLongPress}
        onPress={() => {
          if (message.recalled) return;
          if (message.type === 'image') onImagePress?.(message.imageUrl);
          if (message.type === 'location')
            onLocationPress?.(message.lat, message.lng);
        }}
      >
        {message.recalled ? (
          <AppText style={styles.meta}>{t('messaging.recalled')}</AppText>
        ) : message.type === 'text' ? (
          <AppText>{message.text}</AppText>
        ) : message.type === 'image' ? (
          <Image
            source={{ uri: message.imageUrl }}
            style={styles.image}
            accessibilityLabel={t('messaging.image')}
          />
        ) : (
          <View style={styles.location}>
            <View style={styles.locationHeading}>
              <MapPin size={20} color={theme.text} />
              <AppText variant="subtitle">{t('messaging.location')}</AppText>
              <ArrowUpRight size={16} color={theme.textSecondary} />
            </View>
            <AppText variant="caption" style={styles.meta}>
              {message.lat.toFixed(5)}, {message.lng.toFixed(5)}
            </AppText>
          </View>
        )}
        <AppText variant="caption" style={styles.meta}>
          {timeLabel}
        </AppText>
        {delivery === 'uploading' && (
          <ActivityIndicator
            accessibilityLabel={t('messaging.uploading')}
            color={theme.primary}
          />
        )}
        {delivery === 'failed' && (
          <AppButton
            title={t('common.retry')}
            variant="outline"
            onPress={onRetry}
            disabled={!onRetry}
          />
        )}
      </Pressable>
      {!message.recalled && Object.keys(reactions).length > 0 && (
        <View style={styles.reactions}>
          {(Object.keys(reactions) as MessageReaction[]).map(reaction => (
            <Pressable
              key={reaction}
              style={styles.reaction}
              accessibilityRole="button"
              accessibilityLabel={`${reaction} ${reactions[reaction]}`}
              disabled={!onReactionPress}
              onPress={() => onReactionPress?.(reaction)}
            >
              <AppText>
                {reaction}
                {(reactions[reaction] ?? 0) > 1
                  ? ` ${reactions[reaction]}`
                  : ''}
              </AppText>
            </Pressable>
          ))}
        </View>
      )}
      {!!statusLabel && own && delivery === 'sent' && (
        <AppText variant="caption" style={styles.meta}>
          {statusLabel}
        </AppText>
      )}
    </View>
  );
}
