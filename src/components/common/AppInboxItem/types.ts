import type { ReactNode } from 'react';
export interface AppInboxItemProps {
  title: string;
  preview: string;
  previewIcon?: ReactNode;
  timeLabel: string;
  avatarUrl?: string;
  online?: boolean;
  unreadCount?: number;
  /** Replaces the preview with animated dots + `typingLabel` (Telegram-style). */
  typing?: boolean;
  typingLabel?: string;
  onPress: () => void;
}
