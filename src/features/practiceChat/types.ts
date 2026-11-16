import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { ChatProfile, UserChat } from '@/types/messaging';
export interface ChatDataState {
  chatProfiles: ChatProfile[];
  chatPresence: Record<string, { online: boolean; lastSeen: number | null }>;
  chatInbox: UserChat[];
  chatDirectoryLoading: boolean;
  chatInboxLoading: boolean;
  chatDataError: boolean;
  chatDataRetry: number;
}
export const emptyChatData: ChatDataState = {
  chatProfiles: [],
  chatPresence: {},
  chatInbox: [],
  chatDirectoryLoading: true,
  chatInboxLoading: true,
  chatDataError: false,
  chatDataRetry: 0,
};
export type ChatRootParams = {
  Login: undefined;
  Register: undefined;
  CompleteProfile: undefined;
  ChatTabs: undefined;
  Conversation: { convId: string; peerId: string; name: string };
};
export type ChatTabParams = {
  Inbox: undefined;
  Contacts: undefined;
  Notices: undefined;
  ChatSettings: undefined;
};
export type ConversationScreenProps = NativeStackScreenProps<
  ChatRootParams,
  'Conversation'
>;
