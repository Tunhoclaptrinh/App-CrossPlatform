import { parseWorkflowFields } from '@/services/evesense/workflowFields';
import type { WorkflowField } from '@/services/evesense/workflowFields';
import definitions from './templateFields.json';

type Definition = { key: string; label: { vi: string; en: string }; type: string; options?: string[] };
/** The same schema names as the bundled workflows, without touching base constants. */
export function templateForm(templateId: string | undefined, language: string): WorkflowField[] {
  if (!templateId) return [];
  const entries = (definitions as Record<string, Definition[]>)[templateId] ?? [];
  return parseWorkflowFields({ fieldSchema: entries.map(field => ({
    ...field, label: field.label[language.startsWith('vi') ? 'vi' : 'en'],
  })) });
}
