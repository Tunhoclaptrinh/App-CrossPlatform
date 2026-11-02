import { Platform } from 'react-native';
// Android emulator reaches the host through 10.0.2.2. For a USB phone use localhost plus adb reverse tcp:3000 tcp:3000.
export const BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
export const TIMEOUT = 10_000;
export const CACHE_TTL = 60_000;
