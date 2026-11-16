const { before, after, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');
const {
  ref,
  set,
  get,
  update,
  runTransaction,
  increment,
  serverTimestamp,
  query,
  orderByChild,
  endBefore,
  limitToLast,
} = require('firebase/database');

let environment;
const db = uid => environment.authenticatedContext(uid).database();
const conversation = {
  type: 'direct',
  name: '',
  members: { alice: true, bob: true },
  memberIds: ['alice', 'bob'],
  createdBy: 'alice',
  createdAt: 1,
};

before(async () => {
  environment = await initializeTestEnvironment({
    projectId: process.env.GCLOUD_PROJECT || 'demo-base-messaging-rules',
    database: { rules: readFileSync('database.rules.json', 'utf8') },
  });
});
after(async () => {
  await environment?.cleanup();
});
beforeEach(async () => {
  await environment.clearDatabase();
  await environment.withSecurityRulesDisabled(async context => {
    await set(ref(context.database()), {
      users: {
        alice: { name: 'Alice' },
        bob: { name: 'Bob' },
        eve: { name: 'Eve' },
      },
      conversations: { direct: conversation },
      userChats: {
        alice: {
          direct: {
            lastMessage: '',
            lastSenderId: '',
            updatedAt: 1,
            unread: 0,
          },
        },
        bob: {
          direct: {
            lastMessage: '',
            lastSenderId: '',
            updatedAt: 1,
            unread: 0,
          },
        },
      },
    });
  });
});

function send(database, id = 'message1') {
  return update(ref(database), {
    [`messages/direct/${id}`]: {
      type: 'text',
      text: 'Hello',
      senderId: 'alice',
      createdAt: serverTimestamp(),
      recalled: false,
    },
    'userChats/alice/direct/lastMessage': id,
    'userChats/alice/direct/lastSenderId': 'alice',
    'userChats/alice/direct/updatedAt': serverTimestamp(),
    'userChats/bob/direct/lastMessage': id,
    'userChats/bob/direct/lastSenderId': 'alice',
    'userChats/bob/direct/updatedAt': serverTimestamp(),
    'userChats/bob/direct/unread': increment(1),
    [`notifications/bob/message_${id}`]: {
      type: 'message',
      convId: 'direct',
      messageId: id,
      fromUid: 'alice',
      text: 'Hello',
      createdAt: serverTimestamp(),
      read: false,
    },
  });
}

test('atomic fanout creates message, both previews, incremented unread and notification', async () => {
  await assertSucceeds(send(db('alice')));
  const row = (await get(ref(db('bob'), 'userChats/bob/direct'))).val();
  assert.equal(row.lastMessage, 'message1');
  assert.equal(row.unread, 1);
  await assertSucceeds(send(db('alice'), 'message2'));
  assert.equal(
    (await get(ref(db('bob'), 'userChats/bob/direct/unread'))).val(),
    2,
  );
});

test('outsider and anonymous user cannot read or write conversation messages', async () => {
  await assertFails(get(ref(db('eve'), 'messages/direct')));
  await assertFails(
    get(
      ref(environment.unauthenticatedContext().database(), 'messages/direct'),
    ),
  );
  await assertFails(
    set(ref(db('eve'), 'messages/direct/forged'), {
      type: 'text',
      text: 'x',
      senderId: 'eve',
      createdAt: serverTimestamp(),
      recalled: false,
    }),
  );
});

test('sender spoofing, blank text, invalid location, unknown fields and message deletion are denied', async () => {
  const message = {
    type: 'text',
    text: 'x',
    senderId: 'alice',
    createdAt: serverTimestamp(),
    recalled: false,
  };
  await assertFails(set(ref(db('bob'), 'messages/direct/spoof'), message));
  await assertFails(
    set(ref(db('alice'), 'messages/direct/blank'), { ...message, text: '   ' }),
  );
  await assertFails(
    set(ref(db('alice'), 'messages/direct/location'), {
      ...message,
      type: 'location',
      lat: 91,
      lng: 0,
    }),
  );
  await assertFails(
    set(ref(db('alice'), 'messages/direct/unknown'), {
      ...message,
      apiSecret: 'invalid',
    }),
  );
  await assertSucceeds(send(db('alice')));
  await assertFails(set(ref(db('alice'), 'messages/direct/message1'), null));
});

test('only sender can recall, cannot unrevoke or edit text; canonical Home reference reflects recall', async () => {
  await send(db('alice'));
  await assertFails(
    update(ref(db('bob'), 'messages/direct/message1'), { recalled: true }),
  );
  await assertSucceeds(
    update(ref(db('alice'), 'messages/direct/message1'), { recalled: true }),
  );
  await assertFails(
    update(ref(db('alice'), 'messages/direct/message1'), { recalled: false }),
  );
  await assertFails(
    update(ref(db('alice'), 'messages/direct/message1'), { text: 'Changed' }),
  );
  const lastId = (
    await get(ref(db('bob'), 'userChats/bob/direct/lastMessage'))
  ).val();
  assert.equal(
    (await get(ref(db('bob'), `messages/direct/${lastId}/recalled`))).val(),
    true,
  );
});

test('typing, active sessions, presence, reactions and readStatus are owner-scoped', async () => {
  await send(db('alice'));
  for (const path of [
    'typing/direct/alice',
    'activeChats/direct/alice/session',
    'presence/alice/connections/session',
  ]) {
    await assertFails(set(ref(db('bob'), path), true));
    await assertSucceeds(set(ref(db('alice'), path), true));
    await assertSucceeds(set(ref(db('alice'), path), null));
  }
  await assertFails(
    set(ref(db('bob'), 'readStatus/direct/alice'), serverTimestamp()),
  );
  await assertSucceeds(
    set(ref(db('bob'), 'readStatus/direct/bob'), serverTimestamp()),
  );
  await assertFails(
    set(ref(db('bob'), 'messages/direct/message1/reactions/alice'), '❤️'),
  );
  await assertSucceeds(
    set(ref(db('bob'), 'messages/direct/message1/reactions/bob'), '❤️'),
  );
  await assertFails(
    set(ref(db('bob'), 'messages/direct/message1/reactions/bob'), 'invalid'),
  );
});

test('recipient marks own notification read; actor cannot change read flag or read entire feed', async () => {
  await send(db('alice'));
  await assertFails(get(ref(db('alice'), 'notifications/bob')));
  await assertFails(
    update(ref(db('alice'), 'notifications/bob/message_message1'), {
      read: true,
    }),
  );
  await assertSucceeds(
    update(ref(db('bob'), 'notifications/bob/message_message1'), {
      read: true,
    }),
  );
  await assertFails(
    update(ref(db('bob'), 'notifications/bob/message_message1'), {
      text: 'Forged',
    }),
  );
  await assertFails(
    set(ref(db('eve'), 'notifications/bob/fake'), {
      type: 'message',
      convId: 'direct',
      messageId: 'message1',
      fromUid: 'eve',
      text: 'Spam',
      read: false,
      createdAt: serverTimestamp(),
    }),
  );
});

test('only legitimate actor can create reaction event; retry preserves recipient read status', async () => {
  await send(db('alice'));
  const bob = db('bob');
  const notification = ref(bob, 'notifications/alice/reaction_message1_bob');
  const event = {
    type: 'reaction',
    convId: 'direct',
    messageId: 'message1',
    fromUid: 'bob',
    text: '❤️',
    createdAt: serverTimestamp(),
    read: false,
  };
  await assertFails(set(notification, event));
  await set(ref(bob, 'messages/direct/message1/reactions/bob'), '❤️');
  await assertSucceeds(
    runTransaction(notification, existing => (existing ? undefined : event)),
  );
  await set(ref(bob, 'messages/direct/message1/reactions/bob'), null);
  await update(ref(db('alice'), 'notifications/alice/reaction_message1_bob'), {
    read: true,
  });
  await assertSucceeds(
    runTransaction(notification, existing => (existing ? undefined : event)),
  );
  assert.equal(
    (
      await get(
        ref(db('alice'), 'notifications/alice/reaction_message1_bob/read'),
      )
    ).val(),
    true,
  );
});

test('recipient clears own unread but cannot clear peer counter', async () => {
  await send(db('alice'));
  await assertFails(set(ref(db('alice'), 'userChats/bob/direct/unread'), 0));
  await assertSucceeds(
    update(ref(db('bob')), {
      'userChats/bob/direct/unread': 0,
      'readStatus/direct/bob': serverTimestamp(),
    }),
  );
});

test('direct creation is idempotent and reopening never resets unread', async () => {
  const alice = db('alice');
  const value = { ...conversation, createdAt: serverTimestamp() };
  await assertSucceeds(
    runTransaction(ref(alice, 'conversations/another'), existing =>
      existing ? undefined : value,
    ),
  );
  await assertSucceeds(
    runTransaction(ref(alice, 'conversations/another'), existing =>
      existing ? undefined : value,
    ),
  );
  await assertSucceeds(
    runTransaction(ref(db('bob'), 'conversations/another'), existing =>
      existing
        ? undefined
        : { ...value, createdBy: 'bob', memberIds: ['bob', 'alice'] },
    ),
  );
  await assertSucceeds(
    runTransaction(ref(alice, 'userChats/bob/another'), existing =>
      existing
        ? undefined
        : { unread: 0, lastMessage: '', lastSenderId: '', updatedAt: 1 },
    ),
  );
  await send(alice);
  await assertSucceeds(
    runTransaction(ref(alice, 'userChats/bob/direct'), existing =>
      existing
        ? undefined
        : { unread: 0, lastMessage: '', lastSenderId: '', updatedAt: 1 },
    ),
  );
  assert.equal(
    (await get(ref(db('bob'), 'userChats/bob/direct/unread'))).val(),
    1,
  );
});

test('group needs three registered members, membership is immutable in base schema', async () => {
  const group = {
    type: 'group',
    name: 'Team',
    members: { alice: true, bob: true, eve: true },
    memberIds: ['alice', 'bob', 'eve'],
    createdBy: 'alice',
    createdAt: serverTimestamp(),
  };
  await assertFails(
    set(ref(db('alice'), 'conversations/tooSmall'), {
      ...group,
      members: { alice: true, bob: true },
    }),
  );
  await assertFails(
    set(ref(db('alice'), 'conversations/unknownMember'), {
      ...group,
      members: { alice: true, bob: true, missing: true },
    }),
  );
  await assertSucceeds(set(ref(db('alice'), 'conversations/team'), group));
  await assertFails(
    set(ref(db('bob'), 'conversations/team/members/missing'), true),
  );
  const notification = {
    type: 'group',
    convId: 'team',
    fromUid: 'alice',
    text: 'Team',
    createdAt: serverTimestamp(),
    read: false,
  };
  await assertSucceeds(
    set(ref(db('alice'), 'notifications/bob/group_team'), notification),
  );
  await assertSucceeds(
    set(ref(db('bob'), 'notifications/bob/group_team/read'), true),
  );
});

test('20-item pagination uses timestamp and key cursor without losing equal timestamps', async () => {
  await environment.withSecurityRulesDisabled(async context => {
    const messages = Object.fromEntries(
      Array.from({ length: 45 }, (_, i) => [
        `m${String(i).padStart(3, '0')}`,
        {
          type: 'text',
          text: String(i),
          senderId: 'alice',
          createdAt: 100,
          recalled: false,
        },
      ]),
    );
    await set(ref(context.database(), 'messages/direct'), messages);
  });
  const reference = ref(db('bob'), 'messages/direct');
  const first = await get(
    query(reference, orderByChild('createdAt'), limitToLast(20)),
  );
  const keys = [];
  first.forEach(child => {
    keys.push(child.key);
  });
  assert.equal(keys.length, 20);
  const second = await get(
    query(
      reference,
      orderByChild('createdAt'),
      endBefore(100, keys[0]),
      limitToLast(20),
    ),
  );
  const previous = [];
  second.forEach(child => {
    previous.push(child.key);
  });
  assert.equal(previous.length, 20);
  assert.equal(new Set([...keys, ...previous]).size, 40);
});

test('group creation, member inboxes and invitations commit atomically', async () => {
  const group = {
    type: 'group',
    name: 'Team',
    members: { alice: true, bob: true, eve: true },
    memberIds: ['alice', 'bob', 'eve'],
    createdBy: 'alice',
    createdAt: serverTimestamp(),
  };
  const updates = { 'conversations/atomicGroup': group };
  for (const uid of ['alice', 'bob', 'eve']) {
    updates[`userChats/${uid}/atomicGroup`] = {
      lastMessage: '',
      lastSenderId: '',
      updatedAt: serverTimestamp(),
      unread: 0,
    };
    if (uid !== 'alice')
      updates[`notifications/${uid}/group_atomicGroup`] = {
        type: 'group',
        convId: 'atomicGroup',
        fromUid: 'alice',
        text: 'Team',
        createdAt: serverTimestamp(),
        read: false,
      };
  }
  await assertSucceeds(update(ref(db('alice')), updates));
  assert.equal(
    (
      await get(ref(db('bob'), 'notifications/bob/group_atomicGroup/type'))
    ).val(),
    'group',
  );
  assert.equal(
    (await get(ref(db('eve'), 'userChats/eve/atomicGroup/unread'))).val(),
    0,
  );
});

test('concurrent fanouts increment unread without lost updates', async () => {
  await assertSucceeds(
    Promise.all([
      send(db('alice'), 'concurrent1'),
      send(db('alice'), 'concurrent2'),
    ]),
  );
  assert.equal(
    (await get(ref(db('bob'), 'userChats/bob/direct/unread'))).val(),
    2,
  );
});
