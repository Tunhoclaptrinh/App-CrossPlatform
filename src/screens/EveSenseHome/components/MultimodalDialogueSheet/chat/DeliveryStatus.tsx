import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { CircleCheck, Clock, Copy, Volume2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import type { ChatStyles } from './styles';

export interface DeliveryStatusProps {
  styles: ChatStyles;
  /** Still waiting to be sent or written; shows a clock instead of a check. */
  pending: boolean;
  status: string;
  destination: string;
  time: string;
}

/** One-line pill under a sent capture: status, destination and time. */
export const DeliveryStatus: React.FC<DeliveryStatusProps> = ({ styles, pending, status, destination, time }) => (
  <View style={[styles.centerPill, !pending && styles.statusDone]} testID="delivery-status">
    {pending ? <Clock size={14} color={styles.icon} /> : <CircleCheck size={14} color={styles.success} />}
    <AppText style={pending ? styles.muted : styles.statusDoneText} numberOfLines={1}>
      {`${status} · ${destination} · ${time}`}
    </AppText>
  </View>
);

export interface ReplyBubbleProps {
  styles: ChatStyles;
  message: string;
  error: boolean;
  /** Listen and copy links, shown once the capture is done. */
  actions: boolean;
  onSpeak: () => void;
  onCopy: () => void;
}

/** The destination's reply, or the send error. */
export const ReplyBubble: React.FC<ReplyBubbleProps> = ({ styles, message, error, actions, onSpeak, onCopy }) => {
  const { t } = useTranslation();
  return (
    <View accessibilityLiveRegion="polite" style={[styles.reply, error && styles.replyError]}>
      <AppText selectable style={styles.replyText}>{message}</AppText>
      {actions && (
        <View style={styles.replyLinks}>
          <TouchableOpacity testID="reply-speak" accessibilityRole="button" style={styles.textAction} onPress={onSpeak}>
            <Volume2 size={15} color={styles.accent} />
            <AppText style={styles.link}>{t('evesense.chat.listen')}</AppText>
          </TouchableOpacity>
          <TouchableOpacity testID="reply-copy" accessibilityRole="button" style={styles.textAction} onPress={onCopy}>
            <Copy size={15} color={styles.accent} />
            <AppText style={styles.link}>{t('evesense.chat.copy')}</AppText>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
