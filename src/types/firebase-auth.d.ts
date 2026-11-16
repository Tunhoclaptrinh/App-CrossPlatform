import 'firebase/auth';
import type { Persistence } from 'firebase/auth';
import type AsyncStorage from '@react-native-async-storage/async-storage';

// Firebase 13 ships this API in its React Native runtime entry, but its public
// cross-platform declaration entry omits the RN-only export. Match the official
// API signature without importing private SDK paths or weakening type checking.
declare module 'firebase/auth' {
  export function getReactNativePersistence(
    storage: Pick<typeof AsyncStorage, 'getItem' | 'setItem' | 'removeItem'>,
  ): Persistence;
}
