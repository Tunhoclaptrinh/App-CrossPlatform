/**
 * The rewrite step's answer, declared with zod like the router's. A missing or
 * empty rewrite is not an error: the router then reads the original only.
 */
import { z } from 'zod';
import { toJsonSchema } from '../05-route/3-schema';

export const rewriteResponseModel = z.object({
  standalone_text: z.string().catch(''),
  changed: z.boolean().catch(false),
});

export type RewriteResponse = z.infer<typeof rewriteResponseModel>;

export function parseRewriteResponse(raw: unknown): RewriteResponse | undefined {
  const result = rewriteResponseModel.safeParse(raw);
  return result.success ? result.data : undefined;
}

/** Strict JSON schema for the rewrite (OpenAI structured outputs). */
export function rewriteResponseSchema() {
  return { name: 'evesense_rewrite', strict: true, schema: toJsonSchema(rewriteResponseModel) };
}
