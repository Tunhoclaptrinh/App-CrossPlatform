import type { ReactNode } from 'react';
export interface AppInboxItemProps {
  title: string;
  preview: string;
  previewIcon?: ReactNode;
  timeLabel: string;
  avatarUrl?: string;
  online?: boolean;
  unreadCount?: number;
  onPress: () => void;
}
