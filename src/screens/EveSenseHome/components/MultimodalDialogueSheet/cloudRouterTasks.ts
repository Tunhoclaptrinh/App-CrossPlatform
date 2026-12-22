import type { TFunction } from 'i18next';
import { INTENT_TEMPLATES, MONEY_KEYS, MONEY_TEMPLATES } from '@/services/ai/onDevice/preprocess';
import type { RouterFieldSpec, RouterTaskSpec } from '@/services/ai/cloudRouter';
import type { QuickTask } from '@/types/evesense';
import { templateForm } from './chat/workflowForm';

/** The family a template belongs to, as the router sees it; otherwise the template id itself. */
export function routerTaskKind(templateId: string): string {
  if (MONEY_TEMPLATES.has(templateId)) return 'expense';
  const family = (Object.keys(INTENT_TEMPLATES) as (keyof typeof INTENT_TEMPLATES)[])
    .find(intent => INTENT_TEMPLATES[intent].includes(templateId));
  return family ?? templateId;
}

/**
 * Fields the router may fill or ask about. The bundled template definitions do
 * not mark required fields, so: a money template requires its money field, and
 * the plain calendar (which has no form) gets title*, date* and time. JSON and
 * yes/no fields are left to the user.
 */
export function routerTaskSpecs(tasks: QuickTask[], language: string, t: TFunction): RouterTaskSpec[] {
  return tasks.map(task => {
    const form = templateForm(task.templateId, language);
    const moneyKey = MONEY_TEMPLATES.has(task.templateId) ? form.find(field => MONEY_KEYS.includes(field.key))?.key : undefined;
    let fields: RouterFieldSpec[] = form
      .filter(field => field.kind === 'text' || field.kind === 'number' || field.kind === 'date')
      .map(field => ({
        key: field.key,
        label: field.label,
        kind: field.kind as RouterFieldSpec['kind'],
        required: Boolean(field.required) || field.key === moneyKey,
      }));
    if (!fields.length && task.templateId === 'calendar') {
      fields = [
        { key: 'title', label: t('evesense.cloudRouter.fields.title'), kind: 'text', required: true },
        { key: 'date', label: t('evesense.cloudRouter.fields.date'), kind: 'date', required: true },
        { key: 'time', label: t('evesense.cloudRouter.fields.time'), kind: 'time', required: false },
      ];
    }
    return { id: task.id, name: task.name, kind: routerTaskKind(task.templateId), fields };
  });
}
