import { z } from 'zod';
export const remoteStateSchema = z.object({
  enabled: z.boolean(),
  online: z.boolean(),
  loading: z.boolean(),
  refreshing: z.boolean(),
  syncing: z.boolean(),
  error: z.string().nullable(),
  notice: z.string().nullable(),
  legacyBackup: z.unknown().optional(),
  cache: z.record(
    z.object({
      data: z.unknown(),
      savedAt: z.string().datetime({ offset: true }),
    }),
  ),
  outbox: z.array(
    z.object({
      id: z.string().min(1),
      method: z.enum(['POST', 'PATCH', 'DELETE']),
      url: z
        .string()
        .regex(/^\/(students|courses|sessions|assignments|grades)(\/[^/?]+)?$/),
      body: z.record(z.unknown()).optional(),
      createdAt: z.string().datetime({ offset: true }),
      entityId: z.string().min(1),
      resource: z.enum([
        'students',
        'courses',
        'sessions',
        'assignments',
        'grades',
      ]),
    }),
  ),
});
