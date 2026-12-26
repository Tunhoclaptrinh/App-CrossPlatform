import type { IntentResponse } from './3-schema';
import { parseIntentResponse } from './3-schema';

export type IntentResult = IntentResponse;

/** The model's answer, read against the schema; undefined when it does not fit. */
export const readIntent = (content: unknown): IntentResult | undefined => parseIntentResponse(content);
