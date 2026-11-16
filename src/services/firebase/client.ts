import {
  deleteApp,
  getApps,
  initializeApp,
  type FirebaseOptions,
} from 'firebase/app';
import {
  initializeAuth,
  getReactNativePersistence,
  connectAuthEmulator,
} from 'firebase/auth';
import { getDatabase, connectDatabaseEmulator } from 'firebase/database';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FirebaseClientOptions {
  name: string;
  config: FirebaseOptions;
  emulator?: { host: string; authPort?: number; databasePort?: number };
}

/** Explicit opt-in: importing this module does not initialize Firebase or open a connection. */
export function createFirebaseClient({
  name,
  config,
  emulator,
}: FirebaseClientOptions) {
  if (
    !name.trim() ||
    !config.apiKey ||
    !config.projectId ||
    !config.databaseURL
  ) {
    throw new Error(
      'Firebase name, apiKey, projectId and databaseURL are required',
    );
  }
  if (getApps().some(app => app.name === name))
    throw new Error(`Firebase client already exists: ${name}`);
  const app = initializeApp(config, name);
  const auth = initializeAuth(app, {
    persistence: getReactNativePersistence(AsyncStorage),
  });
  const database = getDatabase(app);
  if (emulator) {
    connectAuthEmulator(
      auth,
      `http://${emulator.host}:${emulator.authPort ?? 9099}`,
      { disableWarnings: true },
    );
    connectDatabaseEmulator(
      database,
      emulator.host,
      emulator.databasePort ?? 9000,
    );
  }
  return { app, auth, database, dispose: () => deleteApp(app) };
}

export type FirebaseClient = ReturnType<typeof createFirebaseClient>;
