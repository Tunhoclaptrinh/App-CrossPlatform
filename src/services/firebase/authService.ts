import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
} from 'firebase/auth';
import { ref, update, onValue } from 'firebase/database';
import { z } from 'zod';
import type { FirebaseClient } from './client';
import type { User } from '@/types/models';
import { registrationSchema } from '../auth/validation';
export { registrationSchema } from '../auth/validation';

export function createAuthService({ auth, database }: FirebaseClient) {
  const publishProfile = async (
    uid: string,
    name: string,
    avatarUrl?: string | null,
  ) => {
    if (auth.currentUser?.uid !== uid)
      throw new Error('Authentication session changed');
    await update(ref(database, `users/${uid}`), {
      name,
      avatarUrl: avatarUrl ?? null,
    });
  };
  return {
    async register(input: z.input<typeof registrationSchema>) {
      const data = registrationSchema.parse(input);
      const result = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password,
      );
      // Auth and Database cannot be committed atomically. A profile failure is reported;
      // completeProfile can repair it without creating another Auth account.
      await updateProfile(result.user, { displayName: data.name });
      await publishProfile(result.user.uid, data.name);
      return result.user;
    },
    signIn: (email: string, password: string) =>
      signInWithEmailAndPassword(
        auth,
        z.string().email().parse(email.trim()),
        password,
      ),
    signOut: () => signOut(auth),
    async completeProfile(name: string, avatarUrl?: string) {
      const validName = z.string().trim().min(1).max(80).parse(name);
      if (avatarUrl)
        z.string()
          .url()
          .refine(url => url.startsWith('https://'))
          .parse(avatarUrl);
      const current = auth.currentUser;
      if (!current) throw new Error('Authentication required');
      await updateProfile(current, {
        displayName: validName,
        ...(avatarUrl ? { photoURL: avatarUrl } : {}),
      });
      await publishProfile(
        current.uid,
        validName,
        avatarUrl ?? current.photoURL,
      );
    },
    /** Bind this to useAppStore.setUser; never persist raw Firebase User/token objects. */
    subscribeSession(
      onSession: (user: User | null) => void,
      onError: (error: Error) => void,
    ) {
      let stopProfile: (() => void) | undefined;
      let generation = 0;
      let stopped = false;
      const stopAuth = onAuthStateChanged(
        auth,
        user => {
          if (stopped) return;
          const version = ++generation;
          stopProfile?.();
          stopProfile = undefined;
          if (!user) {
            onSession(null);
            return;
          }
          stopProfile = onValue(
            ref(database, `users/${user.uid}`),
            snapshot => {
              if (stopped || version !== generation) return;
              const profile = snapshot.val();
              onSession({
                id: user.uid,
                profileComplete: snapshot.exists(),
                name: profile?.name ?? user.displayName ?? '',
                email: user.email ?? '',
                ...(profile?.avatarUrl ?? user.photoURL
                  ? { avatarUrl: profile?.avatarUrl ?? user.photoURL }
                  : {}),
              });
            },
            error => {
              if (!stopped && version === generation) onError(error);
            },
          );
        },
        error => {
          if (!stopped) onError(error);
        },
      );
      return () => {
        stopped = true;
        generation += 1;
        stopProfile?.();
        stopAuth();
      };
    },
  };
}
