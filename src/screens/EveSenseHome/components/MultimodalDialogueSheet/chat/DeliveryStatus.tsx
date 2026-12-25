import React from 'react';
import { View } from 'react-native';
import { CircleCheck, Clock, Copy, Volume2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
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
          <TextLinkButton testID="reply-speak" icon={Volume2} title={t('evesense.chat.listen')} onPress={onSpeak} />
          <TextLinkButton testID="reply-copy" icon={Copy} title={t('evesense.chat.copy')} onPress={onCopy} />
        </View>
      )}
    </View>
  );
};
