import type { TFunction } from 'i18next';
import { fieldLabel, templateDefinition } from '@/services/evesense/workflowForm';
import type { QuickTask } from '@/types/evesense';
import type { RouterFieldKind, RouterFieldSpec, RouterTaskSpec } from '../08-route/2-request';

const FILLABLE: string[] = ['text', 'number', 'date', 'time'];

export function routerTaskKind(templateId: string): string {
  const template = templateDefinition(templateId);
  return template?.money ? 'expense' : template?.family ?? templateId;
}

function routerFields(templateId: string, language: string): RouterFieldSpec[] {
  const template = templateDefinition(templateId);
  const fields = template?.fields.length ? template.fields : template?.routerFields ?? [];
  return fields
    .filter(field => FILLABLE.includes(field.type))
    .map(field => ({
      key: field.key,
      label: fieldLabel(field, language),
      kind: field.type as RouterFieldKind,
      required: Boolean(field.required) || field.key === template?.money,
    }));
}

export function routerTaskDescription(task: Pick<QuickTask, 'templateId' | 'description'>, t: TFunction): string {
  return task.description?.trim() || t(`evesense.templates.${task.templateId}.summary`, { defaultValue: '' });
}

export function routerTaskList(tasks: QuickTask[], language: string, t: TFunction): RouterTaskSpec[] {
  return tasks.map(task => ({
    id: task.id,
    name: task.name,
    kind: routerTaskKind(task.templateId),
    description: routerTaskDescription(task, t),
    fields: routerFields(task.templateId, language),
  }));
}
