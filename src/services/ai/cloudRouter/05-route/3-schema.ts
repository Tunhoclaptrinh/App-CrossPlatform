/**
 * The router's answer, declared once with zod (like a FastAPI response model).
 *
 * One declaration gives three things that used to be written by hand:
 * - `RouterResponse`: the TypeScript type of the raw answer;
 * - `routerResponseSchema(taskIds)`: the strict JSON schema sent to OpenAI
 *   (structured outputs), with task_id closed to the installed tasks;
 * - `parseRouterResponse(raw, ctx)`: the shape check run on what comes back.
 *
 * Parsing is lenient field by field, as before: a bad action or a non-object
 * drops the whole answer, any other bad field falls back to null / [] / 0 /
 * app language, and bad list items are skipped. The rules about meaning
 * (grounding, confidence, corrections) stay in validate.ts.
 */
import { z } from 'zod';

export const ROUTER_ACTIONS = ['route', 'ask', 'chat', 'none'] as const;
export const ROUTER_LANGUAGES = ['vi', 'en'] as const;

const fieldValue = z.object({
  key: z.string(),
  value: z.string(),
  evidence: z.string(),
});

/** An array that keeps only the items matching `item`; anything else becomes []. */
function listOf<T extends z.ZodTypeAny>(item: T) {
  return z.array(item).catch(({ input }) =>
    Array.isArray(input) ? input.filter((entry): entry is z.infer<T> => item.safeParse(entry).success) : []);
}

interface ModelOptions {
  taskIds: string[];
  /** Used when the answer's language is missing or unknown. */
  appLanguage?: 'vi' | 'en';
}

/** The response model. `taskIds` closes task_id; an unknown id reads as null. */
export function routerResponseModel({ taskIds, appLanguage = 'vi' }: ModelOptions) {
  const ids = (taskIds.length ? taskIds : ['__none__']) as [string, ...string[]];
  return z.object({
    action: z.enum(ROUTER_ACTIONS),
    task_id: z.enum(ids).nullable().catch(null),
    confidence: z.number().finite().catch(0),
    fields: listOf(fieldValue),
    missing: listOf(z.string()),
    question: z.string().nullable().catch(null),
    ask_field: z.string().nullable().catch(null),
    options: listOf(z.string()),
    reply: z.string().nullable().catch(null),
    language: z.enum(ROUTER_LANGUAGES).catch(appLanguage),
    corrects_previous: z.boolean().catch(false),
  });
}

export type RouterResponse = z.infer<ReturnType<typeof routerResponseModel>>;

/** Reads a raw answer; undefined when it is not an object or has no valid action. */
export function parseRouterResponse(raw: unknown, options: ModelOptions): RouterResponse | undefined {
  const result = routerResponseModel(options).safeParse(raw);
  return result.success ? result.data : undefined;
}

/** The JSON schema subset produced by toJsonSchema. */
export interface JsonSchema {
  type?: string | string[];
  enum?: string[];
  items?: JsonSchema;
  anyOf?: JsonSchema[];
  additionalProperties?: boolean;
  required?: string[];
  properties?: Record<string, JsonSchema>;
}

/**
 * zod → JSON schema for the subset the model uses, in the form OpenAI strict
 * mode needs: every property required, no extra properties. `.catch()` only
 * affects parsing, so it is skipped here.
 */
export function toJsonSchema(schema: z.ZodTypeAny): JsonSchema {
  const def = schema._def as { typeName: z.ZodFirstPartyTypeKind };
  switch (def.typeName) {
    case z.ZodFirstPartyTypeKind.ZodCatch:
      return toJsonSchema((schema as z.ZodCatch<z.ZodTypeAny>)._def.innerType);
    case z.ZodFirstPartyTypeKind.ZodString:
      return { type: 'string' };
    case z.ZodFirstPartyTypeKind.ZodNumber:
      return { type: 'number' };
    case z.ZodFirstPartyTypeKind.ZodBoolean:
      return { type: 'boolean' };
    case z.ZodFirstPartyTypeKind.ZodEnum:
      return { type: 'string', enum: [...(schema as z.ZodEnum<[string, ...string[]]>).options] };
    case z.ZodFirstPartyTypeKind.ZodArray:
      return { type: 'array', items: toJsonSchema((schema as z.ZodArray<z.ZodTypeAny>).element) };
    case z.ZodFirstPartyTypeKind.ZodNullable: {
      const inner = toJsonSchema((schema as z.ZodNullable<z.ZodTypeAny>).unwrap());
      const keys = Object.keys(inner);
      // A plain type becomes ["string", "null"]; anything richer (an enum) becomes anyOf.
      return keys.length === 1 && typeof inner.type === 'string'
        ? { type: [inner.type, 'null'] }
        : { anyOf: [inner, { type: 'null' }] };
    }
    case z.ZodFirstPartyTypeKind.ZodObject: {
      const shape = (schema as z.AnyZodObject).shape as Record<string, z.ZodTypeAny>;
      const properties: Record<string, JsonSchema> = {};
      for (const [key, value] of Object.entries(shape)) properties[key] = toJsonSchema(value);
      return { type: 'object', additionalProperties: false, required: Object.keys(shape), properties };
    }
    default:
      throw new Error(`toJsonSchema: unsupported zod type ${String(def.typeName)}`);
  }
}

/** Strict JSON schema for the response (OpenAI structured outputs). `taskIds` closes task_id to installed tasks. */
export function routerResponseSchema(taskIds: string[]) {
  return {
    name: 'evesense_router',
    strict: true,
    schema: toJsonSchema(routerResponseModel({ taskIds })),
  };
}
