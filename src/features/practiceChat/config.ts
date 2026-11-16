import { z } from 'zod';
import { Platform } from 'react-native';

export const chatConfigSchema = z.object({
  apiKey: z.string().min(1),
  appId: z.string().min(1),
  projectId: z.string().min(1),
  databaseURL: z.string().url(),
  mode: z.enum(['cloud', 'emulator']).default('cloud'),
});
export type ChatFirebaseConfig = z.infer<typeof chatConfigSchema>;

/** Parse the Console object literal without evaluating JavaScript. */
export function parseChatConfig(text: string): ChatFirebaseConfig {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start)
    throw new Error('Invalid Firebase configuration');
  const json = text
    .slice(start, end + 1)
    .replace(/([,{]\s*)([A-Za-z_]\w*)\s*:/g, '$1"$2":')
    .replace(/,\s*}/g, '}');
  const parsed = chatConfigSchema.parse({ ...JSON.parse(json), mode: 'cloud' });
  const url = new URL(parsed.databaseURL);
  if (
    url.protocol !== 'https:' ||
    !['firebaseio.com', 'firebasedatabase.app'].some(domain =>
      url.hostname.endsWith(`.${domain}`),
    )
  )
    throw new Error('Use the HTTPS URL shown in Realtime Database');
  return parsed;
}
export function emulatorChatConfig(): ChatFirebaseConfig {
  return {
    apiKey: 'demo-api-key',
    appId: 'demo-app',
    projectId: 'demo-base-messaging',
    databaseURL: 'https://demo-base-messaging-default-rtdb.firebaseio.com',
    mode: 'emulator',
  };
}
export const emulatorHost = () =>
  Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
