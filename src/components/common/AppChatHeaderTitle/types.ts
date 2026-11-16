export interface AppChatHeaderTitleProps {
  name: string;
  avatarUrl?: string;
  /** undefined hides the status dot (e.g. groups). */
  online?: boolean;
  typing?: boolean;
  onlineLabel: string;
  offlineLabel: string;
  typingLabel: string;
}
