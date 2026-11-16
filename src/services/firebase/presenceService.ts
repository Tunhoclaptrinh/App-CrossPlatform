import {
  ref,
  onValue,
  onDisconnect,
  push,
  set,
  remove,
  serverTimestamp,
} from 'firebase/database';
import type { FirebaseClient } from './client';
import { assertDatabaseKey } from '../messaging/helpers';

export function createPresenceService({ auth, database }: FirebaseClient) {
  return {
    /** Start after login; stop/await cleanup before signOut or deleteApp. */
    start(onError: (error: Error) => void) {
      const uid = auth.currentUser?.uid;
      if (!uid) throw new Error('Authentication required');
      let stopped = false;
      const connections = new Set<ReturnType<typeof push>>();
      const pending = new Set<Promise<void>>();
      const unsubscribe = onValue(
        ref(database, '.info/connected'),
        snapshot => {
          if (snapshot.val() !== true || stopped) return;
          const connection = push(ref(database, `presence/${uid}/connections`));
          connections.add(connection);
          const lastSeen = ref(database, `presence/${uid}/lastSeen`);
          const establish = async () => {
            await onDisconnect(connection).remove();
            await onDisconnect(lastSeen).set(serverTimestamp());
            if (!stopped) await set(connection, true);
            else await onDisconnect(connection).cancel();
          };
          const task = establish();
          pending.add(task);
          task.then(
            () => pending.delete(task),
            error => {
              pending.delete(task);
              if (!stopped) onError(error);
            },
          );
        },
        onError,
      );
      return async () => {
        stopped = true;
        unsubscribe();
        await Promise.allSettled([...pending]);
        // onDisconnect owns server cleanup if an offline logout already changed identity.
        if (auth.currentUser?.uid !== uid) return;
        await Promise.all(
          [...connections].map(async connection => {
            await remove(connection);
            await onDisconnect(connection).cancel();
          }),
        );
        await set(ref(database, `presence/${uid}/lastSeen`), serverTimestamp());
      };
    },
    subscribe(
      uid: string,
      onData: (presence: { online: boolean; lastSeen: number | null }) => void,
      onError: (error: Error) => void,
    ) {
      return onValue(
        ref(database, `presence/${assertDatabaseKey(uid)}`),
        snapshot => {
          const value = snapshot.val();
          onData({
            online:
              !!value?.connections && Object.keys(value.connections).length > 0,
            lastSeen: value?.lastSeen ?? null,
          });
        },
        onError,
      );
    },
  };
}
