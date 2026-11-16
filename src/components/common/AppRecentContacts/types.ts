export interface AppRecentContact {
  id: string;
  name: string;
  avatarUrl?: string;
  online?: boolean;
  unreadCount?: number;
}

export interface AppRecentContactsProps {
  items: AppRecentContact[];
  onPress: (item: AppRecentContact) => void;
  /** Id currently being opened; shows it dimmed and ignores further taps. */
  busyId?: string;
}
