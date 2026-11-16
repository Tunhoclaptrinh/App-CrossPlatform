export const MESSAGE_REACTIONS = ['👍', '❤️', '😂', '😮', '😢'] as const;
export type MessageReaction = (typeof MESSAGE_REACTIONS)[number];
export type MessageContent =
  | { type: 'text'; text: string }
  | { type: 'image'; imageUrl: string }
  | { type: 'location'; lat: number; lng: number };

export type ChatMessage = MessageContent & {
  id: string;
  senderId: string;
  createdAt: number;
  recalled: boolean;
  reactions?: Record<string, MessageReaction>;
};

export interface Conversation {
  id: string;
  type: 'direct' | 'group';
  name: string;
  members: Record<string, true>;
  memberIds: string[];
  createdBy: string;
  createdAt: number;
}

export interface ChatProfile {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface UserChat {
  id: string;
  /** Canonical message ID, resolved through messages/{convId}/{id}. */
  lastMessage: string;
  lastSenderId: string;
  updatedAt: number;
  unread: number;
}

export interface AppNotification {
  id: string;
  type: 'message' | 'group' | 'reaction';
  convId: string;
  fromUid: string;
  text: string;
  createdAt: number;
  read: boolean;
  messageId?: string;
}

export interface MessageCursor {
  createdAt: number;
  id: string;
}

export type Unsubscribe = () => void;
