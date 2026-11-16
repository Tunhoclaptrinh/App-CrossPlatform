import { parseChatConfig } from '@/features/practiceChat/config';
import { reconcileWindow } from '@/features/practiceChat/helpers';
import { useAppStore } from '@/hooks/useAppStore';
import type { ChatMessage } from '@/types/messaging';

const message = (id: string, createdAt: number): ChatMessage => ({
  id,
  createdAt,
  senderId: 'alice',
  type: 'text',
  text: id,
  recalled: false,
});

test('Console config literal accepts extra public fields and strips them without evaluating code', () => {
  const config = parseChatConfig(
    'const firebaseConfig = { apiKey: "key", appId: "app", projectId: "demo", databaseURL: "https://demo-default-rtdb.firebaseio.com", authDomain: "demo.firebaseapp.com", };',
  );
  expect(config).toEqual({
    apiKey: 'key',
    appId: 'app',
    projectId: 'demo',
    databaseURL: 'https://demo-default-rtdb.firebaseio.com',
    mode: 'cloud',
  });
  expect(() => parseChatConfig('{ apiKey: (() => "key")() }')).toThrow();
  expect(() =>
    parseChatConfig(
      '{ "apiKey": "key", "appId": "app", "projectId": "demo", "databaseURL": "http://example.com" }',
    ),
  ).toThrow();
});

test('server rejection removes optimistic message, but sliding 20-message window retains older history', () => {
  const original = [
    message('old', 1),
    message('accepted', 2),
    message('rejected', 3),
  ];
  expect(
    reconcileWindow(
      original,
      [original[1]],
      new Set(['accepted', 'rejected']),
    ).map(item => item.id),
  ).toEqual(['old', 'accepted']);
  const latest = Array.from({ length: 20 }, (_, index) =>
    message(`new-${index}`, index + 4),
  );
  expect(
    reconcileWindow(original, latest, new Set(['accepted', 'rejected'])),
  ).toHaveLength(23);
});

test('changing accounts and logout clear all private chat data while preserving configuration and appearance', () => {
  const initial = useAppStore.getState();
  useAppStore
    .getState()
    .setUser({ id: 'alice', name: 'Alice', email: 'alice@example.com' });
  useAppStore
    .getState()
    .setChatData({
      chatProfiles: [{ id: 'bob', name: 'Bob' }],
      chatInbox: [
        {
          id: 'direct',
          lastMessage: 'm',
          lastSenderId: 'bob',
          updatedAt: 1,
          unread: 2,
        },
      ],
    });
  useAppStore
    .getState()
    .setUser({ id: 'carol', name: 'Carol', email: 'carol@example.com' });
  expect(useAppStore.getState().chatInbox).toEqual([]);
  expect(useAppStore.getState().chatProfiles).toEqual([]);
  useAppStore.getState().logout();
  expect(useAppStore.getState().chatFirebaseConfig).toBe(
    initial.chatFirebaseConfig,
  );
  expect(useAppStore.getState().themeMode).toBe(initial.themeMode);
  expect(useAppStore.getState().sessionStatus).toBe('anonymous');
});
