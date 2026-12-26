import { z } from 'zod';
import { toJsonSchema } from '../shared/jsonSchema';

/** What the route step can answer; greetings, off-topic requests and corrections are the intent step's. */
export const ROUTER_ACTIONS = ['route', 'ask'] as const;
export const ROUTER_LANGUAGES = ['vi', 'en'] as const;

const fieldValue = z.object({
  key: z.string(),
  value: z.string(),
  evidence: z.string(),
});

function listOf<T extends z.ZodTypeAny>(item: T) {
  return z.array(item).catch(({ input }) =>
    Array.isArray(input) ? input.filter((entry): entry is z.infer<T> => item.safeParse(entry).success) : []);
}

interface ModelOptions {
  taskIds: string[];
  appLanguage?: 'vi' | 'en';
}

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
    language: z.enum(ROUTER_LANGUAGES).catch(appLanguage),
    corrects_previous: z.boolean().catch(false),
  });
}

export type RouterResponse = z.infer<ReturnType<typeof routerResponseModel>>;

export function parseRouterResponse(raw: unknown, options: ModelOptions): RouterResponse | undefined {
  const result = routerResponseModel(options).safeParse(raw);
  return result.success ? result.data : undefined;
}

export function routerResponseSchema(taskIds: string[]) {
  return {
    name: 'evesense_router',
    strict: true,
    schema: toJsonSchema(routerResponseModel({ taskIds })),
  };
}
