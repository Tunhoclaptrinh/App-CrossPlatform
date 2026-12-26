import { buildReplyRequest, readReply } from '../shared/replyStep';
import { clip } from '../shared/text';
import type { RouterTaskSpec } from '../08-route/2-request';
import { GREETING_PROMPT } from './1-prompt';

const MAX_TOKENS = 150;
const MAX_REPLY = 240;

export interface GreetingInput {
  tasks: RouterTaskSpec[];
  text: string;
  appLanguage: 'vi' | 'en';
}

export const greetingUserPayload = (input: GreetingInput) => ({
  app_language: input.appLanguage,
  tasks: input.tasks.map(task => ({ name: task.name, description: clip(task.description ?? '', 200) })),
  message: clip(input.text, 500),
});

export const buildGreetingRequest = (input: GreetingInput) => buildReplyRequest(GREETING_PROMPT, greetingUserPayload(input), MAX_TOKENS);

export const readGreeting = (content: unknown, input: GreetingInput) => readReply(content, { maxReply: MAX_REPLY, tasks: input.tasks });
