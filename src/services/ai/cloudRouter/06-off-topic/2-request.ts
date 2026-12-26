import { buildReplyRequest, readReply } from '../shared/replyStep';
import { clip, localToday } from '../shared/text';
import { OFF_TOPIC_PROMPT } from './1-prompt';

const MAX_TOKENS = 350;
const MAX_REPLY = 600;

export interface OffTopicInput {
  text: string;
  appLanguage: 'vi' | 'en';
  now?: Date;
}

export const offTopicUserPayload = (input: OffTopicInput) => ({
  today: localToday(input.now),
  app_language: input.appLanguage,
  message: clip(input.text, 1000),
});

export const buildOffTopicRequest = (input: OffTopicInput) => buildReplyRequest(OFF_TOPIC_PROMPT, offTopicUserPayload(input), MAX_TOKENS);

/** An off-topic answer offers no task chips. */
export const readOffTopic = (content: unknown) => readReply(content, { maxReply: MAX_REPLY });
