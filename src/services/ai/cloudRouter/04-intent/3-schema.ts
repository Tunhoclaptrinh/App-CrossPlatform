import { z } from 'zod';
import { toJsonSchema } from '../shared/jsonSchema';

/**
 * Ba ý định của một tin nhắn:
 * - greeting  (chào hỏi):    bước 05 đáp lời và hỏi người dùng muốn ghi gì
 * - off_topic (ngoài luồng): bước 06 trả lời câu hỏi ngoài luồng đó
 * - action    (hành động):   nhảy vào luồng Make / n8n đã dựng, xem ROUTER_ACTION_TYPES
 */
export const ROUTER_INTENTS = ['greeting', 'off_topic', 'action'] as const;
export type RouterIntent = (typeof ROUTER_INTENTS)[number];

/**
 * Loại hành động, chỉ có khi intent là "action":
 * - new_capture (ghi chép mới):          đi tiếp sang bước chọn tác vụ (08-route)
 * - answer      (trả lời câu đang hỏi):  gửi cho luồng đang chờ câu trả lời
 * - correction  (sửa bản ghi trước):     gửi lại luồng cũ, kèm cờ sửa
 */
export const ROUTER_ACTION_TYPES = ['new_capture', 'answer', 'correction'] as const;
export type RouterActionType = (typeof ROUTER_ACTION_TYPES)[number];

export const intentResponseModel = z.object({
  intent: z.enum(ROUTER_INTENTS),
  action: z.enum(ROUTER_ACTION_TYPES).nullable().catch(null),
  language: z.enum(['vi', 'en']).catch('vi'),
});

export type IntentResponse = z.infer<typeof intentResponseModel>;

export function parseIntentResponse(raw: unknown): IntentResponse | undefined {
  const result = intentResponseModel.safeParse(raw);
  return result.success ? result.data : undefined;
}

export const INTENT_RESPONSE_SCHEMA = { name: 'evesense_intent', strict: true, schema: toJsonSchema(intentResponseModel) };
