import React, { useMemo } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { MapPin, ArrowUpRight, Check, CheckCheck } from 'lucide-react-native';
import { BorderRadius } from '@/constants';
import { readableOnColor } from '@/utils/colorContrast';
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
  status,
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
  const onOwn = readableOnColor(theme.primary);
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
  const inline = message.recalled || message.type === 'text';
  const footerNode = (
    <View style={inline ? styles.footerInline : styles.footer}>
      <AppText variant="caption" style={own ? styles.ownMeta : styles.meta}>
        {timeLabel}
      </AppText>
      {own && !!status && !message.recalled && delivery === 'sent' && (
        <View
          accessible
          accessibilityLabel={statusLabel}
          testID={`message-status-${status}`}
        >
          {status === 'seen' ? (
            <CheckCheck size={14} color={onOwn} />
          ) : (
            <Check size={14} color={onOwn} />
          )}
        </View>
      )}
    </View>
  );
  // Invisible trailing spaces reserve room for the absolutely placed time/ticks (Telegram trick).
  const spacer = '\u00A0'.repeat(
    Math.ceil(timeLabel.length * 2.2) + (own && status ? 7 : 0) + 3,
  );
  return (
    <View style={[styles.row, own && styles.own]}>
      {!!senderName && !own && (
        <AppText variant="caption" style={styles.sender}>
          {senderName}
        </AppText>
      )}
      <Pressable
        style={[
          styles.bubble,
          own && styles.ownBubble,
          message.recalled && styles.recalledBubble,
        ]}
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
          <View style={styles.inline}>
            <AppText style={styles.recalledText}>
              {t('messaging.recalled')}
              <AppText style={styles.spacer}>{spacer}</AppText>
            </AppText>
            {footerNode}
          </View>
        ) : message.type === 'text' ? (
          <View style={styles.inline}>
            <AppText style={own ? styles.ownText : undefined}>
              {message.text}
              <AppText style={styles.spacer}>{spacer}</AppText>
            </AppText>
            {footerNode}
          </View>
        ) : message.type === 'image' ? (
          <Image
            source={{ uri: message.imageUrl }}
            style={styles.image}
            accessibilityLabel={t('messaging.image')}
          />
        ) : (
          <View style={styles.location}>
            <View style={styles.locationHeading}>
              <MapPin size={20} color={own ? onOwn : theme.text} />
              <AppText
                variant="subtitle"
                numberOfLines={1}
                style={[styles.locationTitle, own && styles.ownText]}
              >
                {t('messaging.location')}
              </AppText>
              <ArrowUpRight
                size={16}
                color={own ? onOwn : theme.textSecondary}
              />
            </View>
            <AppText
              variant="caption"
              style={own ? styles.ownMeta : styles.meta}
            >
              {message.lat.toFixed(5)}, {message.lng.toFixed(5)}
            </AppText>
          </View>
        )}
        {!inline && footerNode}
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
            size="sm"
            borderRadius={BorderRadius.pill}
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
      {!!statusLabel && !status && own && delivery === 'sent' && (
        <AppText variant="caption" style={styles.meta}>
          {statusLabel}
        </AppText>
      )}
    </View>
  );
}
