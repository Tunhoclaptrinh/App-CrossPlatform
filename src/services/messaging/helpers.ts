import { z } from 'zod';
import type { ChatMessage, MessageContent } from '@/types/messaging';

const httpsUrl = z
  .string()
  .url()
  .refine(value => value.startsWith('https://'));
export const messageContentSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('text'),
    text: z.string().trim().min(1).max(4000),
  }),
  z.object({ type: z.literal('image'), imageUrl: httpsUrl }),
  z.object({
    type: z.literal('location'),
    lat: z.number().finite().min(-90).max(90),
    lng: z.number().finite().min(-180).max(180),
  }),
]);

export function assertDatabaseKey(value: string): string {
  if (
    !value ||
    [...value].some(
      char =>
        '.#$[]/'.includes(char) ||
        char.charCodeAt(0) < 32 ||
        char.charCodeAt(0) === 127,
    )
  ) {
    throw new Error('Invalid database key');
  }
  return value;
}

export function directConversationId(
  firstUid: string,
  secondUid: string,
): string {
  const [first, second] = [
    assertDatabaseKey(firstUid),
    assertDatabaseKey(secondUid),
  ].sort();
  if (first === second)
    throw new Error('A direct conversation needs two different users');
  return `direct_${first.length}_${first}${second}`;
}

export function validateMessage(content: MessageContent): MessageContent {
  return messageContentSchema.parse(content);
}

/** Preserve changes to loaded historical messages; incoming records win by ID. */
export function mergeMessages(
  previous: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] {
  const merged = new Map(previous.map(message => [message.id, message]));
  incoming.forEach(message => merged.set(message.id, message));
  return [...merged.values()].sort(
    (a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id),
  );
}

export function messagePreview(
  message: ChatMessage | null,
  labels: { image: string; location: string; recalled: string },
): string {
  if (!message) return '';
  if (message.recalled) return labels.recalled;
  if (message.type === 'image') return labels.image;
  if (message.type === 'location') return labels.location;
  return message.text;
}

/** Inverse of `directConversationId`; null for groups or malformed ids. */
export function directPeerId(convId: string, uid: string): string | null {
  const match = /^direct_(\d+)_(.+)$/.exec(convId);
  if (!match) return null;
  const length = Number(match[1]);
  const body = match[2];
  const first = body.slice(0, length);
  const second = body.slice(length);
  if (first === uid) return second || null;
  if (second === uid) return first || null;
  return null;
}
