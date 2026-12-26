import { z } from 'zod';
import { toJsonSchema } from '../shared/jsonSchema';

/**
 * Ba ý định của một tin nhắn, mỗi ý định đi tiếp sang một bước riêng:
 * - greeting  (chào hỏi):    bước 06 đáp lời và hỏi người dùng muốn ghi gì
 * - off_topic (ngoài luồng): bước 07 trả lời câu hỏi ngoài luồng đó
 * - action    (hành động):   bước 08 nạp mô tả các luồng Make / n8n và chọn luồng phù hợp
 */
export const ROUTER_INTENTS = ['greeting', 'off_topic', 'action'] as const;
export type RouterIntent = (typeof ROUTER_INTENTS)[number];

export const intentResponseModel = z.object({
  intent: z.enum(ROUTER_INTENTS),
  language: z.enum(['vi', 'en']).catch('vi'),
});

export type IntentResponse = z.infer<typeof intentResponseModel>;

export function parseIntentResponse(raw: unknown): IntentResponse | undefined {
  const result = intentResponseModel.safeParse(raw);
  return result.success ? result.data : undefined;
}

export const INTENT_RESPONSE_SCHEMA = { name: 'evesense_intent', strict: true, schema: toJsonSchema(intentResponseModel) };
