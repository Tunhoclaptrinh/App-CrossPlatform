import { PRACTICAL_TEMPLATE_IDS } from '@/constants/practicalTemplates';
import type { AutomationConnection } from '@/types/evesense';

/** These templates are read by an AI step in the user's n8n or Gateway. */
export const isAiTemplate = (templateId: string) =>
  (PRACTICAL_TEMPLATE_IDS as readonly string[]).includes(templateId);

/**
 * Destination preselected for a new AI task: only a server that can run the
 * bundled workflows. Anything else is left for the user to choose.
 */
export function defaultAiConnection(
  templateId: string,
  connections: AutomationConnection[],
): string | undefined {
  if (!isAiTemplate(templateId)) return undefined;
  return (
    connections.find(item => item.provider === 'n8n') ??
    connections.find(item => item.provider === 'gateway')
  )?.id;
}
