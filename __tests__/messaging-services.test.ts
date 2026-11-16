import {
  get,
  update,
  increment,
  onValue,
  set,
  type DataSnapshot,
} from 'firebase/database';
import { createChatService } from '@/services/firebase/chatService';
import type { FirebaseClient } from '@/services/firebase/client';
import {
  directConversationId,
  validateMessage,
  mergeMessages,
  messagePreview,
} from '@/services/messaging';
import { registrationSchema } from '@/services/auth/validation';
import type { ChatMessage } from '@/types/messaging';

jest.mock('firebase/database', () => ({
  ref: jest.fn((_db, path = '') => ({ path })),
  get: jest.fn(),
  update: jest.fn(async () => {}),
  set: jest.fn(async () => {}),
  push: jest.fn(() => ({ key: 'new-message' })),
  serverTimestamp: jest.fn(() => ({ '.sv': 'timestamp' })),
  increment: jest.fn(value => ({ '.sv': { increment: value } })),
  onValue: jest.fn(() => jest.fn()),
  onDisconnect: jest.fn(() => ({
    remove: jest.fn(async () => {}),
    cancel: jest.fn(async () => {}),
  })),
  query: jest.fn((reference, ...constraints) => ({ reference, constraints })),
  orderByChild: jest.fn(value => ({ order: value })),
  limitToLast: jest.fn(value => ({ limit: value })),
  endBefore: jest.fn((time, key) => ({ before: [time, key] })),
  startAt: jest.fn((time, key) => ({ start: [time, key] })),
  runTransaction: jest.fn(),
}));

const client = {
  auth: { currentUser: { uid: 'alice' } },
  database: {},
} as unknown as FirebaseClient;
const snapshot = (value: unknown) =>
  ({ val: () => value, exists: () => value !== null } as DataSnapshot);

beforeEach(() => {
  jest.clearAllMocks();
});

test('registration validates exact minimum, confirmation, trimmed name and email', () => {
  const values = {
    name: ' Alice ',
    email: ' alice@example.com ',
    password: '123456',
    confirmation: '123456',
  };
  expect(registrationSchema.parse(values)).toEqual({
    ...values,
    name: 'Alice',
    email: 'alice@example.com',
  });
  expect(
    registrationSchema.safeParse({
      ...values,
      password: '12345',
      confirmation: '12345',
    }).success,
  ).toBe(false);
  expect(
    registrationSchema.safeParse({ ...values, confirmation: 'different' })
      .success,
  ).toBe(false);
});

test('direct ID is symmetric and collision-safe for separator-containing UIDs', () => {
  expect(directConversationId('alice', 'bob')).toBe(
    directConversationId('bob', 'alice'),
  );
  expect(directConversationId('a_', 'b')).not.toBe(
    directConversationId('a', '_b'),
  );
  expect(() => directConversationId('alice', 'alice')).toThrow();
  expect(() => directConversationId('alice', '../bob')).toThrow();
});

test('invalid text, non-HTTPS images and out-of-range/nonfinite locations are rejected', () => {
  expect(() => validateMessage({ type: 'text', text: ' \n\t' })).toThrow();
  expect(() =>
    validateMessage({
      type: 'image',
      imageUrl: 'http://example.com/photo.jpg',
    }),
  ).toThrow();
  expect(() =>
    validateMessage({ type: 'location', lat: 91, lng: 0 }),
  ).toThrow();
  expect(() =>
    validateMessage({ type: 'location', lat: 0, lng: NaN }),
  ).toThrow();
  expect(validateMessage({ type: 'text', text: ' Hi ' })).toEqual({
    type: 'text',
    text: 'Hi',
  });
});

test('send performs exactly one atomic fanout and never reads unread counters', async () => {
  jest
    .mocked(get)
    .mockResolvedValueOnce(
      snapshot({ members: { alice: true, bob: true, carol: true } }),
    )
    .mockResolvedValueOnce(snapshot({ carol: { session: true } }));
  await createChatService(client).sendMessage('team', {
    type: 'text',
    text: ' Hello ',
  });
  expect(update).toHaveBeenCalledTimes(1);
  expect(increment).toHaveBeenCalledWith(1);
  const fanout = jest.mocked(update).mock.calls[0][1] as Record<
    string,
    unknown
  >;
  expect(fanout['messages/team/new-message']).toMatchObject({
    senderId: 'alice',
    text: 'Hello',
    recalled: false,
  });
  expect(fanout['userChats/bob/team/unread']).toEqual({
    '.sv': { increment: 1 },
  });
  expect(fanout['userChats/carol/team/unread']).toEqual({
    '.sv': { increment: 1 },
  });
  expect(fanout['userChats/alice/team/unread']).toBeUndefined();
  expect(fanout['notifications/bob/message_new-message']).toBeDefined();
  expect(fanout['notifications/carol/message_new-message']).toBeUndefined();
  expect(fanout['typing/team/alice']).toBeNull();
  expect(get).toHaveBeenCalledTimes(2);
});

test('failed fanout rejects and is never silently resent or reported delivered', async () => {
  jest
    .mocked(get)
    .mockResolvedValueOnce(snapshot({ members: { alice: true, bob: true } }))
    .mockResolvedValueOnce(snapshot(null));
  jest.mocked(update).mockRejectedValueOnce(new Error('permission denied'));
  await expect(
    createChatService(client).sendMessage('direct', {
      type: 'text',
      text: 'Hi',
    }),
  ).rejects.toThrow('permission denied');
  expect(update).toHaveBeenCalledTimes(1);
});

test('small/duplicate-member groups are rejected before any database write', async () => {
  await expect(
    createChatService(client).createGroup('Group', ['bob', 'bob', 'alice']),
  ).rejects.toThrow();
  expect(update).not.toHaveBeenCalled();
  expect(set).not.toHaveBeenCalled();
});

test('loaded message merge preserves historical entries and replaces recalled versions', () => {
  const first: ChatMessage = {
    id: 'a',
    type: 'text',
    text: 'Hi',
    senderId: 'alice',
    createdAt: 1,
    recalled: false,
  };
  const second: ChatMessage = { ...first, id: 'b' };
  const result = mergeMessages([second, first], [{ ...first, recalled: true }]);
  expect(result.map(message => message.id)).toEqual(['a', 'b']);
  expect(result[0].recalled).toBe(true);
  expect(
    messagePreview(result[0], {
      image: 'Image',
      location: 'Location',
      recalled: 'Recalled',
    }),
  ).toBe('Recalled');
});

test('subscriptions return individual cleanup callbacks', () => {
  const service = createChatService(client);
  const unsubscribe = service.subscribeLatest('direct', jest.fn(), jest.fn());
  unsubscribe();
  expect(jest.mocked(onValue).mock.results[0].value).toHaveBeenCalledTimes(1);
});

test('typing expires after 3 seconds and stop prevents further writes', async () => {
  jest.useFakeTimers();
  try {
    const activity = createChatService(client).startActivity(
      'direct',
      jest.fn(),
    );
    await activity.changed('Hello');
    expect(set).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: 'typing/direct/alice' }),
      true,
    );
    await jest.advanceTimersByTimeAsync(2999);
    expect(set).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(set).toHaveBeenLastCalledWith(
      expect.objectContaining({ path: 'typing/direct/alice' }),
      null,
    );
    await activity.stop();
    const count = jest.mocked(set).mock.calls.length;
    await activity.changed('stale callback');
    await jest.advanceTimersByTimeAsync(5000);
    expect(set).toHaveBeenCalledTimes(count);
  } finally {
    jest.useRealTimers();
  }
});
