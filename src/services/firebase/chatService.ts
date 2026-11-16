import {
  ref,
  get,
  push,
  set,
  update,
  runTransaction,
  query,
  orderByChild,
  limitToLast,
  endBefore,
  startAt,
  onValue,
  onDisconnect,
  serverTimestamp,
  increment,
} from 'firebase/database';
import type { FirebaseClient } from './client';
import type {
  ChatMessage,
  Conversation,
  ChatProfile,
  UserChat,
  MessageContent,
  MessageCursor,
  MessageReaction,
  AppNotification,
} from '@/types/messaging';
import {
  assertDatabaseKey,
  directConversationId,
  validateMessage,
} from '../messaging/helpers';
import { MESSAGE_REACTIONS } from '@/types/messaging';
import { snapshotRecords, subscribeRecords } from './subscriptions';

export function createChatService({ auth, database }: FirebaseClient) {
  const currentUid = () => {
    if (!auth.currentUser) throw new Error('Authentication required');
    return auth.currentUser.uid;
  };
  const path = (convId: string) => assertDatabaseKey(convId);
  const getConversation = async (convId: string): Promise<Conversation> => {
    const snapshot = await get(ref(database, `conversations/${path(convId)}`));
    if (!snapshot.exists()) throw new Error('Conversation not found');
    return { ...snapshot.val(), id: convId };
  };
  const initializeChats = async (
    conversation: Omit<Conversation, 'createdAt'>,
    notify: boolean,
  ) => {
    const { id, ...metadata } = conversation;
    const updates: Record<string, unknown> = {
      [`conversations/${id}`]: { ...metadata, createdAt: serverTimestamp() },
    };
    for (const uid of Object.keys(conversation.members)) {
      updates[`userChats/${uid}/${conversation.id}`] = {
        lastMessage: '',
        lastSenderId: '',
        updatedAt: serverTimestamp(),
        unread: 0,
      };
      if (notify && uid !== currentUid()) {
        updates[`notifications/${uid}/group_${conversation.id}`] = {
          type: 'group',
          convId: conversation.id,
          fromUid: currentUid(),
          text: conversation.name,
          createdAt: serverTimestamp(),
          read: false,
        };
      }
    }
    await update(ref(database), updates);
  };
  return {
    getConversation,
    subscribeContacts(
      onData: (users: ChatProfile[]) => void,
      onError: (error: Error) => void,
    ) {
      const uid = currentUid();
      return subscribeRecords<ChatProfile>(
        ref(database, 'users'),
        users => onData(users.filter(user => user.id !== uid)),
        onError,
      );
    },
    subscribeUserChats(
      onData: (chats: UserChat[]) => void,
      onError: (error: Error) => void,
    ) {
      return subscribeRecords<UserChat>(
        query(
          ref(database, `userChats/${currentUid()}`),
          orderByChild('updatedAt'),
        ),
        chats => onData(chats.reverse()),
        onError,
      );
    },
    async openDirect(otherUid: string) {
      const uid = currentUid();
      const id = directConversationId(uid, otherUid);
      const result = await runTransaction(
        ref(database, `conversations/${id}`),
        existing =>
          existing
            ? undefined
            : {
                type: 'direct',
                name: '',
                members: { [uid]: true, [otherUid]: true },
                memberIds: [uid, otherUid],
                createdBy: uid,
                createdAt: serverTimestamp(),
              },
        { applyLocally: false },
      );
      const conversation: Conversation = { ...result.snapshot.val(), id };
      // Opening a conversation must never reset an existing unread count/preview.
      await Promise.all(
        Object.keys(conversation.members).map(member =>
          runTransaction(
            ref(database, `userChats/${member}/${id}`),
            existing =>
              existing
                ? undefined
                : {
                    lastMessage: '',
                    lastSenderId: '',
                    updatedAt: conversation.createdAt,
                    unread: 0,
                  },
            { applyLocally: false },
          ),
        ),
      );
      return conversation;
    },
    async createGroup(name: string, selectedUids: string[]) {
      const uid = currentUid();
      const members = [
        ...new Set([uid, ...selectedUids.map(assertDatabaseKey)]),
      ];
      const validName = name.trim();
      if (
        !validName ||
        validName.length > 80 ||
        members.length < 3 ||
        members.length > 50
      ) {
        throw new Error('A group needs a name and 2–49 other members');
      }
      const groupRef = push(ref(database, 'conversations'));
      if (!groupRef.key) throw new Error('Could not allocate group ID');
      const conversation = {
        id: groupRef.key,
        type: 'group' as const,
        name: validName,
        members: Object.fromEntries(
          members.map(member => [member, true as const]),
        ),
        memberIds: members,
        createdBy: uid,
      };
      await initializeChats(conversation, true);
      return getConversation(groupRef.key);
    },
    async sendMessage(convId: string, content: MessageContent) {
      const uid = currentUid();
      const validContent = validateMessage(content);
      const conversation = await getConversation(convId);
      if (!conversation.members[uid])
        throw new Error('Conversation membership required');
      const messageId = push(ref(database, `messages/${convId}`)).key;
      if (!messageId) throw new Error('Could not allocate message ID');
      const updates: Record<string, unknown> = {
        [`messages/${convId}/${messageId}`]: {
          ...validContent,
          senderId: uid,
          createdAt: serverTimestamp(),
          recalled: false,
        },
        [`typing/${convId}/${uid}`]: null,
      };
      const active =
        (await get(ref(database, `activeChats/${convId}`))).val() ?? {};
      for (const member of Object.keys(conversation.members)) {
        const chatPath = `userChats/${member}/${convId}`;
        updates[`${chatPath}/lastMessage`] = messageId;
        updates[`${chatPath}/lastSenderId`] = uid;
        updates[`${chatPath}/updatedAt`] = serverTimestamp();
        if (member !== uid) {
          updates[`${chatPath}/unread`] = increment(1);
          if (!active[member] || Object.keys(active[member]).length === 0) {
            updates[`notifications/${member}/message_${messageId}`] = {
              type: 'message',
              convId,
              messageId,
              fromUid: uid,
              text:
                validContent.type === 'text'
                  ? validContent.text
                  : validContent.type,
              createdAt: serverTimestamp(),
              read: false,
            };
          }
        }
      }
      // One atomic fanout: no read-modify-write counters, no notifications created by listeners.
      await update(ref(database), updates);
      return messageId;
    },
    subscribeLatest(
      convId: string,
      onData: (messages: ChatMessage[]) => void,
      onError: (error: Error) => void,
    ) {
      return subscribeRecords<ChatMessage>(
        query(
          ref(database, `messages/${path(convId)}`),
          orderByChild('createdAt'),
          limitToLast(20),
        ),
        onData,
        onError,
      );
    },
    async loadOlder(convId: string, before: MessageCursor) {
      const snapshot = await get(
        query(
          ref(database, `messages/${path(convId)}`),
          orderByChild('createdAt'),
          endBefore(before.createdAt, assertDatabaseKey(before.id)),
          limitToLast(20),
        ),
      );
      return snapshotRecords<ChatMessage>(snapshot);
    },
    /** Use when expanding loaded history so recalls/reactions on old messages remain live. */
    subscribeLoadedRange(
      convId: string,
      oldest: MessageCursor,
      onData: (messages: ChatMessage[]) => void,
      onError: (error: Error) => void,
    ) {
      return subscribeRecords<ChatMessage>(
        query(
          ref(database, `messages/${path(convId)}`),
          orderByChild('createdAt'),
          startAt(oldest.createdAt, assertDatabaseKey(oldest.id)),
        ),
        onData,
        onError,
      );
    },
    subscribeMessage(
      convId: string,
      messageId: string,
      onData: (message: ChatMessage | null) => void,
      onError: (error: Error) => void,
    ) {
      return onValue(
        ref(
          database,
          `messages/${path(convId)}/${assertDatabaseKey(messageId)}`,
        ),
        snapshot =>
          onData(
            snapshot.exists() ? { ...snapshot.val(), id: messageId } : null,
          ),
        onError,
      );
    },
    recall(convId: string, messageId: string) {
      currentUid();
      return update(
        ref(
          database,
          `messages/${path(convId)}/${assertDatabaseKey(messageId)}`,
        ),
        { recalled: true },
      );
    },
    async react(
      convId: string,
      messageId: string,
      reaction: MessageReaction | null,
    ) {
      const uid = currentUid();
      if (reaction !== null && !MESSAGE_REACTIONS.includes(reaction))
        throw new Error('Invalid reaction');
      const messagePath = `messages/${path(convId)}/${assertDatabaseKey(
        messageId,
      )}`;
      const snapshot = await get(ref(database, messagePath));
      if (!snapshot.exists() || snapshot.val().recalled)
        throw new Error('Message unavailable');
      await update(ref(database), {
        [`${messagePath}/reactions/${uid}`]: reaction,
      });
      const senderId = snapshot.val().senderId;
      if (reaction && senderId !== uid) {
        // Only the actor can read this individual event, never the recipient's feed.
        // Create-if-absent preserves the recipient's existing read flag on retries.
        await runTransaction(
          ref(
            database,
            `notifications/${senderId}/reaction_${messageId}_${uid}`,
          ),
          existing =>
            existing
              ? undefined
              : {
                  type: 'reaction',
                  convId,
                  messageId,
                  fromUid: uid,
                  text: reaction,
                  createdAt: serverTimestamp(),
                  read: false,
                },
          { applyLocally: false },
        );
      }
    },
    async markRead(convId: string) {
      const uid = currentUid();
      await update(ref(database), {
        [`readStatus/${path(convId)}/${uid}`]: serverTimestamp(),
        [`userChats/${uid}/${convId}/unread`]: 0,
      });
    },
    subscribeReadStatus(
      convId: string,
      onData: (status: Record<string, number>) => void,
      onError: (error: Error) => void,
    ) {
      return onValue(
        ref(database, `readStatus/${path(convId)}`),
        snapshot => onData(snapshot.val() ?? {}),
        onError,
      );
    },
    /** One instance per focused conversation; stop on blur/background and before sign-out. */
    startActivity(convId: string, onError: (error: Error) => void) {
      const uid = currentUid();
      const session = push(ref(database, `activeChats/${path(convId)}/${uid}`));
      const typing = ref(database, `typing/${convId}/${uid}`);
      let disposed = false;
      let revision = 0;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const unsubscribe = onValue(
        ref(database, '.info/connected'),
        snapshot => {
          if (snapshot.val() !== true || disposed) return;
          const connect = async () => {
            await onDisconnect(session).remove();
            await onDisconnect(typing).remove();
            if (!disposed) await set(session, true);
          };
          connect().catch(onError);
        },
        onError,
      );
      const clearTyping = async () => {
        revision += 1;
        clearTimeout(timer);
        await set(typing, null);
      };
      return {
        async changed(text: string) {
          if (disposed) return;
          const changedRevision = ++revision;
          clearTimeout(timer);
          if (!text.trim()) return clearTyping();
          await set(typing, true);
          if (!disposed && changedRevision === revision)
            timer = setTimeout(() => {
              clearTyping().catch(onError);
            }, 3000);
        },
        clearTyping,
        async stop() {
          disposed = true;
          unsubscribe();
          await clearTyping();
          await set(session, null);
          await onDisconnect(session).cancel();
          await onDisconnect(typing).cancel();
        },
      };
    },
    subscribeTyping(
      convId: string,
      onData: (uids: string[]) => void,
      onError: (error: Error) => void,
    ) {
      const uid = currentUid();
      return onValue(
        ref(database, `typing/${path(convId)}`),
        snapshot => {
          const values = snapshot.val() ?? {};
          onData(
            Object.keys(values).filter(
              member => member !== uid && values[member] === true,
            ),
          );
        },
        onError,
      );
    },
    subscribeNotifications(
      onData: (notifications: AppNotification[]) => void,
      onError: (error: Error) => void,
    ) {
      return subscribeRecords<AppNotification>(
        query(
          ref(database, `notifications/${currentUid()}`),
          orderByChild('createdAt'),
        ),
        records => onData(records.reverse()),
        onError,
      );
    },
    markNotificationsRead(ids: string[]) {
      const uid = currentUid();
      return update(
        ref(database),
        Object.fromEntries(
          [...new Set(ids)].map(id => [
            `notifications/${uid}/${assertDatabaseKey(id)}/read`,
            true,
          ]),
        ),
      );
    },
  };
}

export type ChatService = ReturnType<typeof createChatService>;
