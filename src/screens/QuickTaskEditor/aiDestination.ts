import { PRACTICAL_TEMPLATE_IDS } from '@/constants/practicalTemplates';
import type { AutomationConnection } from '@/types/evesense';

/** These templates are read by an AI step in the user's n8n or Gateway. */
export const isAiTemplate = (templateId: string) =>
  (PRACTICAL_TEMPLATE_IDS as readonly string[]).includes(templateId);

/**
 * Destination preselected for a new AI task: only a Gateway, whose one address
 * runs every bundled workflow. An n8n webhook serves a single workflow, so it
 * is left for the user to pick or paste.
 */
export function defaultAiConnection(
  templateId: string,
  connections: AutomationConnection[],
): string | undefined {
  if (!isAiTemplate(templateId)) return undefined;
  return connections.find(item => item.provider === 'gateway')?.id;
}
