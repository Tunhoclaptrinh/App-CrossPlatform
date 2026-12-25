import { z } from 'zod';
import { toJsonSchema } from '../shared/jsonSchema';

export const rewriteResponseModel = z.object({
  standalone_text: z.string().catch(''),
  changed: z.boolean().catch(false),
});

export type RewriteResponse = z.infer<typeof rewriteResponseModel>;

export function parseRewriteResponse(raw: unknown): RewriteResponse | undefined {
  const result = rewriteResponseModel.safeParse(raw);
  return result.success ? result.data : undefined;
}

export const REWRITE_RESPONSE_SCHEMA = { name: 'evesense_rewrite', strict: true, schema: toJsonSchema(rewriteResponseModel) };

export const rewriteResponseSchema = () => REWRITE_RESPONSE_SCHEMA;
