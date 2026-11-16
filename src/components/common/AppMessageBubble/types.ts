import type { ChatMessage, MessageReaction } from '@/types/messaging';

export interface AppMessageBubbleProps {
  message: ChatMessage;
  own: boolean;
  senderName?: string;
  timeLabel: string;
  statusLabel?: string;
  delivery?: 'sent' | 'uploading' | 'failed';
  onLongPress?: () => void;
  onImagePress?: (url: string) => void;
  onLocationPress?: (lat: number, lng: number) => void;
  onReactionPress?: (reaction: MessageReaction) => void;
  onRetry?: () => void;
}
