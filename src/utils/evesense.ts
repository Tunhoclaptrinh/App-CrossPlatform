import { z } from 'zod';
import {
  getEveSenseTemplate,
  QUICK_TASK_DESCRIPTION_MAX_LENGTH,
  QUICK_TASK_NAME_MAX_LENGTH,
} from '@/constants/evesenseTemplates';
import { AUTOMATION_PROVIDERS, CONNECTION_TEST_CODES, EVE_SENSE_TEMPLATE_IDS } from '@/types/evesense';
import type { AutomationConnection, EvidenceArchiveEntry, QuickTask, QuickTaskErrorCode } from '@/types/evesense';

export class QuickTaskError extends Error {
  constructor(public readonly code: QuickTaskErrorCode) {
    super(code);
    this.name = 'QuickTaskError';
  }
}

export const evidenceArchiveSettingsSchema = z.object({
  enabled: z.boolean(),
  destination: z.enum(['local', 'drive', 'both']),
  policyId: z.enum(['expense-evidence-v1', 'conversation-v1', 'documents-v1', 'field-evidence-v1']),
  includeConversation: z.boolean(),
  includeImages: z.boolean(),
});

const ARCHIVE_QUOTA_BYTES = 256 * 1024 * 1024;
const evidenceArchiveEntrySchema = z.object({
  id: z.string().regex(/^session-[a-f0-9-]{8,64}$/),
  destination: z.enum(['local', 'drive', 'both']).optional(),
  revisionId: z.string().regex(/^rev-[a-f0-9-]{8,64}$/),
  receiptId: z.string().regex(/^receipt-[a-f0-9-]{8,64}$/).optional(),
  attempted: z.boolean().optional(),
  title: z.string().trim().min(1).max(120),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  status: z.enum(['draft', 'local_saved', 'cloud_pending', 'cloud_saved', 'error']),
  bytes: z.number().int().nonnegative().max(ARCHIVE_QUOTA_BYTES),
  fileCount: z.number().int().min(0).max(50),
  eventId: z.string().min(1).max(120).optional(),
  cloudFileIds: z.array(z.string().regex(/^[A-Za-z0-9_-]{3,200}$/)).max(50).optional(),
});

export function parseStoredEvidenceArchiveEntries(value: unknown): EvidenceArchiveEntry[] {
  const entries = z.array(evidenceArchiveEntrySchema).max(200).parse(value ?? []);
  if (new Set(entries.map(entry => entry.id)).size !== entries.length ||
      entries.reduce((sum, entry) => sum + entry.bytes, 0) > ARCHIVE_QUOTA_BYTES) {
    throw new QuickTaskError('invalidSettings');
  }
  return entries;
}

export const quickTaskSettingsSchema = z.object({
  name: z.string().trim().min(1).max(QUICK_TASK_NAME_MAX_LENGTH),
  description: z.string().trim().max(QUICK_TASK_DESCRIPTION_MAX_LENGTH).optional(),
  pinned: z.boolean(),
  reviewBeforeRun: z.boolean(),
  includeNote: z.boolean(),
  feedbackEnabled: z.boolean(),
  connectionId: z.string().optional(),
  archive: evidenceArchiveSettingsSchema.optional(),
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
  signingSecret: z.string().optional(),
  payloadFormat: z.enum(['json', 'multipart']).optional(),
  deviceId: z.string().optional(),
  deviceName: z.string().max(100).optional(),
  pairedAt: z.string().optional(),
  revokedAt: z.string().optional(),
  gatewayAccountId: z.string().min(1).optional().catch(undefined),
  gatewaySignedOut: z.boolean().optional().catch(undefined),
  accountOwner: z.object({ issuer: z.string().max(300), email: z.string().email().max(254) }).optional().catch(undefined),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastTestedAt: z.string().optional(),
  lastTestStatus: z.enum(['success', 'failed']).optional(),
  // An unknown code from a newer version is dropped, never the whole connection.
  lastTestCode: z.enum(CONNECTION_TEST_CODES).optional().catch(undefined),
  lastTestHttpStatus: z.number().int().optional().catch(undefined),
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
    if (task.archive?.enabled && (!task.reviewBeforeRun ||
        (task.archive.policyId === 'expense-evidence-v1' && !task.archive.includeImages) ||
        (template.defaults.archive && task.archive.policyId !== template.defaults.archive.policyId))) {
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
