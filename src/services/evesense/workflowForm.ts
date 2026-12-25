import { parseWorkflowFields } from '@/services/evesense/workflowFields';
import type { WorkflowField } from '@/services/evesense/workflowFields';
import type { InferredIntent } from '@/types/evesense';
import definitions from './templateFields.json';

type Label = { vi: string; en: string };
export type FieldDefinition = { key: string; label: Label; type: string; options?: string[]; required?: boolean };
export type TemplateFamily = Exclude<InferredIntent, 'auto'>;
export type TemplateDefinition = {
  family?: TemplateFamily;
  money?: string;
  fields: FieldDefinition[];
  routerFields?: FieldDefinition[];
};

const TEMPLATES = definitions as Record<string, TemplateDefinition>;

export const templateDefinition = (templateId: string | undefined): TemplateDefinition | undefined =>
  templateId ? TEMPLATES[templateId] : undefined;

export const fieldLabel = (field: FieldDefinition, language: string) => field.label[language.startsWith('vi') ? 'vi' : 'en'];

export const MONEY_TEMPLATES = new Set(Object.keys(TEMPLATES).filter(id => TEMPLATES[id].money));

export const TEMPLATES_BY_FAMILY = Object.entries(TEMPLATES).reduce<Record<TemplateFamily, string[]>>(
  (families, [id, template]) => {
    if (template.family) families[template.family].push(id);
    return families;
  },
  { expense: [], inventory: [], calendar: [], incident: [] },
);

export function templateForm(templateId: string | undefined, language: string): WorkflowField[] {
  const entries = templateDefinition(templateId)?.fields ?? [];
  return parseWorkflowFields({ fieldSchema: entries.map(field => ({ ...field, label: fieldLabel(field, language) })) });
}
