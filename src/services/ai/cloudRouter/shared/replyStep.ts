import { z } from 'zod';
import { toJsonSchema } from './jsonSchema';
import { ROUTER_MODEL, ROUTER_URL } from './openai';
import { formatMessages, type ChatPromptTemplate } from './template';
import { cleanText, taskOptions, type RouterOption } from './reply';

/**
 * What the greeting (05) and off-topic (06) steps answer: the text the app shows, and for a greeting
 * the tasks the user may want to start. Both steps share this shape and differ only in their prompt.
 */
export const replyResponseModel = z.object({
  reply: z.string().nullable().catch(null),
  options: z.array(z.string()).catch([]),
  language: z.enum(['vi', 'en']).catch('vi'),
});

export const REPLY_RESPONSE_SCHEMA = { name: 'evesense_reply', strict: true, schema: toJsonSchema(replyResponseModel) };

export interface ReplyResult {
  reply: string;
  options: RouterOption[];
  language: 'vi' | 'en';
}

export function buildReplyRequest<V extends string>(prompt: ChatPromptTemplate<V>, values: Record<V, unknown>, maxTokens: number) {
  return {
    url: ROUTER_URL,
    body: {
      model: ROUTER_MODEL,
      temperature: 0.3,
      max_tokens: maxTokens,
      response_format: { type: 'json_schema' as const, json_schema: REPLY_RESPONSE_SCHEMA },
      messages: formatMessages(prompt, values),
    },
  };
}

interface ReadOptions {
  maxReply: number;
  /** Tasks the options may name; none means the step offers no options. */
  tasks?: { id: string; name: string }[];
  maxOptions?: number;
}

/** Cleans the reply (no markdown, emoji or sensitive numbers) and keeps only options that name a real task. */
export function readReply(content: unknown, { maxReply, tasks = [], maxOptions = 3 }: ReadOptions): ReplyResult | undefined {
  const parsed = replyResponseModel.safeParse(content);
  if (!parsed.success) return undefined;
  const reply = cleanText(parsed.data.reply, maxReply);
  if (!reply) return undefined;
  return { reply, options: taskOptions(parsed.data.options, tasks, maxOptions), language: parsed.data.language };
}
