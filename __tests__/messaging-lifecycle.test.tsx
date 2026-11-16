import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  onValue,
  onDisconnect,
  set,
  type DataSnapshot,
} from 'firebase/database';
import type { FirebaseClient } from '@/services/firebase/client';
import { useFirebaseSession } from '@/hooks/useFirebaseSession';
import { useAppStore } from '@/hooks/useAppStore';
import { createPresenceService } from '@/services/firebase/presenceService';

jest.mock('firebase/auth', () => ({ onAuthStateChanged: jest.fn() }));
jest.mock('firebase/database', () => ({
  ref: jest.fn((_db, path) => ({ path })),
  push: jest.fn(() => ({ path: 'presence/alice/connections/session' })),
  onValue: jest.fn(),
  onDisconnect: jest.fn(),
  set: jest.fn(async () => {}),
  remove: jest.fn(async () => {}),
  serverTimestamp: jest.fn(() => ({ '.sv': 'timestamp' })),
}));

const client = {
  auth: { currentUser: { uid: 'alice' } },
  database: {},
} as unknown as FirebaseClient;
const snapshot = (value: unknown) =>
  ({ val: () => value, exists: () => value !== null } as DataSnapshot);

beforeEach(() => {
  jest.clearAllMocks();
  useAppStore.getState().logout();
});

test('session/profile listeners clean up, ignore stale callbacks and do not restart for inline error callbacks', async () => {
  const stopAuth = jest.fn();
  const stopProfile = jest.fn();
  jest.mocked(onAuthStateChanged).mockReturnValue(stopAuth);
  jest.mocked(onValue).mockReturnValue(stopProfile);
  const onError = jest.fn();
  function Boundary() {
    useFirebaseSession(client, error => onError(error));
    return null;
  }
  let renderer: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    renderer = ReactTestRenderer.create(<Boundary />);
  });
  const authCallback = jest.mocked(onAuthStateChanged).mock.calls[0][1];
  const nextAuth =
    typeof authCallback === 'function' ? authCallback : authCallback.next!;
  await act(async () => {
    nextAuth({
      uid: 'alice',
      displayName: 'Alice',
      email: 'alice@example.com',
      photoURL: null,
    } as FirebaseUser);
  });
  const profileCallback = jest.mocked(onValue).mock.calls[0][1];
  await act(async () => {
    profileCallback(snapshot({ name: 'Alice updated' }));
  });
  expect(useAppStore.getState().user?.name).toBe('Alice updated');
  expect(useAppStore.getState().sessionStatus).toBe('authenticated');
  await act(async () => {
    nextAuth(null);
  });
  await act(async () => {
    profileCallback(snapshot({ name: 'Stale previous account' }));
  });
  expect(useAppStore.getState().user).toBeNull();
  await act(async () => {
    renderer!.update(<Boundary />);
  });
  expect(onAuthStateChanged).toHaveBeenCalledTimes(1);
  await act(async () => {
    renderer!.unmount();
  });
  expect(stopProfile).toHaveBeenCalledTimes(1);
  expect(stopAuth).toHaveBeenCalledTimes(1);
  await act(async () => {
    profileCallback(snapshot({ name: 'Stale user' }));
  });
  expect(useAppStore.getState().user).toBeNull();
  expect(useAppStore.getState().notifications).toEqual([]);
});

test('presence registers server cleanup before online and ignores reconnect after cleanup', async () => {
  const events: string[] = [];
  const stop = jest.fn();
  jest.mocked(onValue).mockReturnValue(stop);
  jest.mocked(onDisconnect).mockImplementation(() => ({
    remove: jest.fn(async () => {
      events.push('disconnect-remove');
    }),
    set: jest.fn(async () => {
      events.push('disconnect-set');
    }),
    cancel: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    setWithPriority: jest.fn(async () => {}),
  }));
  jest.mocked(set).mockImplementation(async (_reference, value) => {
    if (value === true) events.push('online');
  });
  const onError = jest.fn();
  const cleanup = createPresenceService(client).start(onError);
  const connected = jest.mocked(onValue).mock.calls[0][1];
  connected(snapshot(true));
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
  expect(events).toEqual(['disconnect-remove', 'disconnect-set', 'online']);
  await cleanup();
  expect(stop).toHaveBeenCalledTimes(1);
  const count = jest.mocked(onDisconnect).mock.calls.length;
  connected(snapshot(true));
  expect(onDisconnect).toHaveBeenCalledTimes(count);
  expect(onError).not.toHaveBeenCalled();
});

test('hydration never restores a forged session status or overwrites a live authenticated user', () => {
  const store = useAppStore.getState();
  const merge = useAppStore.persist.getOptions().merge!;
  const live = {
    ...store,
    user: { id: 'alice', name: 'Alice', email: 'alice@example.com' },
    sessionStatus: 'authenticated' as const,
  };
  const restored = merge(
    {
      user: { id: 'bob' },
      sessionStatus: 'authenticated',
      notifications: [{ id: 'stale' }],
    },
    live,
  );
  expect(restored.user?.id).toBe('alice');
  expect(restored.notifications).toEqual([]);
  const cold = merge(
    { user: { id: 'bob' }, sessionStatus: 'authenticated' },
    { ...store, sessionStatus: 'idle' },
  );
  expect(cold.sessionStatus).toBe('idle');
});

test('presence cleanup waits for pending setup and cannot publish online after stop', async () => {
  const stop = jest.fn();
  jest.mocked(onValue).mockReturnValue(stop);
  let finishRegistration: () => void = () => {};
  const registration = new Promise<void>(resolve => {
    finishRegistration = resolve;
  });
  let calls = 0;
  jest.mocked(onDisconnect).mockImplementation(() => ({
    remove: jest.fn(() => (calls++ === 0 ? registration : Promise.resolve())),
    set: jest.fn(async () => {}),
    cancel: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    setWithPriority: jest.fn(async () => {}),
  }));
  const cleanup = createPresenceService(client).start(jest.fn());
  jest.mocked(onValue).mock.calls[0][1](snapshot(true));
  const completion = cleanup();
  finishRegistration();
  await completion;
  expect(stop).toHaveBeenCalledTimes(1);
  expect(jest.mocked(set).mock.calls.some(([, value]) => value === true)).toBe(
    false,
  );
});
