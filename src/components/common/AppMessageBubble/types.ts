import type { ChatMessage, MessageReaction } from '@/types/messaging';

export interface AppMessageBubbleProps {
  message: ChatMessage;
  own: boolean;
  senderName?: string;
  timeLabel: string;
  /** Accessible/legacy text; shown under the bubble only when `status` is not set. */
  statusLabel?: string;
  /** Telegram-style ticks inside own bubble: one tick sent, two ticks seen. */
  status?: 'sent' | 'seen';
  delivery?: 'sent' | 'uploading' | 'failed';
  onLongPress?: () => void;
  onImagePress?: (url: string) => void;
  onLocationPress?: (lat: number, lng: number) => void;
  onReactionPress?: (reaction: MessageReaction) => void;
  onRetry?: () => void;
}
