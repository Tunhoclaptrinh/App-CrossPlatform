export interface AppInboxItemProps {
  title: string;
  preview: string;
  timeLabel: string;
  avatarUrl?: string;
  online?: boolean;
  unreadCount?: number;
  onPress: () => void;
}
