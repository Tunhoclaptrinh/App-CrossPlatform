import { z } from 'zod';
import {
  getEveSenseTemplate,
  QUICK_TASK_NAME_MAX_LENGTH,
} from '@/constants/evesenseTemplates';
import { AUTOMATION_PROVIDERS, EVE_SENSE_TEMPLATE_IDS } from '@/types/evesense';
import type { AutomationConnection, QuickTask, QuickTaskErrorCode } from '@/types/evesense';

export class QuickTaskError extends Error {
  constructor(public readonly code: QuickTaskErrorCode) {
    super(code);
    this.name = 'QuickTaskError';
  }
}

export const quickTaskSettingsSchema = z.object({
  name: z.string().trim().min(1).max(QUICK_TASK_NAME_MAX_LENGTH),
  pinned: z.boolean(),
  reviewBeforeRun: z.boolean(),
  includeNote: z.boolean(),
  feedbackEnabled: z.boolean(),
  connectionId: z.string().optional(),
});

export const automationConnectionSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().trim().min(1).max(100),
  provider: z.enum(AUTOMATION_PROVIDERS),
  webhookUrl: z.string().trim(),
  authHeaderKey: z.string().optional(),
  authHeaderValue: z.string().optional(),
  encryptionEnabled: z.boolean().optional(),
  encryptionKey: z.string().optional(),
  deviceId: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastTestedAt: z.string().optional(),
  lastTestStatus: z.enum(['success', 'failed']).optional(),
  lastTestMessage: z.string().optional(),
});

export function parseStoredConnections(value: unknown): AutomationConnection[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(item => {
      const res = automationConnectionSchema.safeParse(item);
      return res.success ? res.data : null;
    })
    .filter((item): item is AutomationConnection => item !== null);
}

export const quickTaskSchema = quickTaskSettingsSchema
  .extend({
    id: z.string().min(1).max(100),
    templateId: z.enum(EVE_SENSE_TEMPLATE_IDS),
    templateVersion: z.literal(1),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  })
  .superRefine((task, context) => {
    const template = getEveSenseTemplate(task.templateId)!;
    if (
      (template.requiresReview && !task.reviewBeforeRun) ||
      (!template.allowsNote && task.includeNote)
    ) {
      context.addIssue({ code: 'custom', message: 'invalidSettings' });
    }
  });

/** Reject malformed configuration instead of silently dropping the user's tasks. */
export function parseStoredQuickTasks(value: unknown): QuickTask[] {
  const tasks = z.array(quickTaskSchema).parse(value ?? []);
  if (new Set(tasks.map(task => task.id)).size !== tasks.length) {
    throw new QuickTaskError('invalidSettings');
  }
  return tasks;
}

export function moveQuickTask(
  tasks: QuickTask[],
  id: string,
  direction: -1 | 1,
): QuickTask[] {
  const index = tasks.findIndex(task => task.id === id);
  if (index < 0) throw new QuickTaskError('notFound');
  const siblings = tasks.filter(task => task.pinned === tasks[index].pinned);
  const siblingIndex = siblings.findIndex(task => task.id === id);
  const neighbor = siblings[siblingIndex + direction];
  if (!neighbor) return tasks;
  const neighborIndex = tasks.findIndex(task => task.id === neighbor.id);
  const reordered = [...tasks];
  [reordered[index], reordered[neighborIndex]] = [
    reordered[neighborIndex],
    reordered[index],
  ];
  return reordered;
}
