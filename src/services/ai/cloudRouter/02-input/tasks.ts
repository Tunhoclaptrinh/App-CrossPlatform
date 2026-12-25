import type { TFunction } from 'i18next';
import { INTENT_TEMPLATES, MONEY_KEYS, MONEY_TEMPLATES } from '@/services/ai/onDevice/preprocess';
import { templateForm } from '@/services/evesense/workflowForm';
import type { InferredIntent, QuickTask } from '@/types/evesense';
import type { RouterFieldSpec, RouterTaskSpec } from '../05-route/2-request';

/** The template behind a capture profile (the incident profile files a field report). */
export const profileTemplateId = (profileId: InferredIntent) =>
  profileId === 'incident' ? 'field_report' : profileId;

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
function routerFields(templateId: string, language: string, t: TFunction): RouterFieldSpec[] {
  const form = templateForm(templateId, language);
  const moneyKey = MONEY_TEMPLATES.has(templateId) ? form.find(field => MONEY_KEYS.includes(field.key))?.key : undefined;
  const fields: RouterFieldSpec[] = form
    .filter(field => field.kind === 'text' || field.kind === 'number' || field.kind === 'date')
    .map(field => ({
      key: field.key,
      label: field.label,
      kind: field.kind as RouterFieldSpec['kind'],
      required: Boolean(field.required) || field.key === moneyKey,
    }));
  if (!fields.length && templateId === 'calendar') {
    return [
      { key: 'title', label: t('evesense.cloudRouter.fields.title'), kind: 'text', required: true },
      { key: 'date', label: t('evesense.cloudRouter.fields.date'), kind: 'date', required: true },
      { key: 'time', label: t('evesense.cloudRouter.fields.time'), kind: 'time', required: false },
    ];
  }
  return fields;
}

/**
 * What the router reads to tell tasks apart: the user's "When to use" text,
 * else the template's short summary (tasks saved before the field existed).
 */
export function routerTaskDescription(task: Pick<QuickTask, 'templateId' | 'description'>, t: TFunction): string {
  return task.description?.trim() || t(`evesense.templates.${task.templateId}.summary`, { defaultValue: '' });
}

export function routerTaskSpecs(tasks: QuickTask[], language: string, t: TFunction): RouterTaskSpec[] {
  return tasks.map(task => ({
    id: task.id,
    name: task.name,
    kind: routerTaskKind(task.templateId),
    description: routerTaskDescription(task, t),
    fields: routerFields(task.templateId, language, t),
  }));
}

/** Ids of the built-in capture profiles as the router sees them (the prompt explains the prefix). */
export const PROFILE_TASK_PREFIX = 'profile:';
export type RouterProfile = Exclude<InferredIntent, 'auto'>;
export const ROUTER_PROFILES: RouterProfile[] = ['expense', 'inventory', 'calendar', 'incident'];

export const profileTaskId = (intent: RouterProfile) => `${PROFILE_TASK_PREFIX}${intent}`;

/** The profile behind a router task id, or undefined for one of the user's tasks. */
export function profileOfTaskId(id: string | null | undefined): RouterProfile | undefined {
  if (!id?.startsWith(PROFILE_TASK_PREFIX)) return undefined;
  const intent = id.slice(PROFILE_TASK_PREFIX.length) as RouterProfile;
  return ROUTER_PROFILES.includes(intent) ? intent : undefined;
}

/** The profile chip's hint line (the same keys useSensingProfiles uses). */
export function profileDescription(intent: RouterProfile, t: TFunction): string {
  return t(`evesense.router.${intent}Description`);
}

/** The profile chip label (the same keys the Home chips use). */
export function profileLabel(intent: RouterProfile, t: TFunction): string {
  return intent === 'incident' ? t('evesense.router.incident') : t(`evesense.templates.${intent}.title`);
}

/**
 * Everything the router may pick: the user's tasks first, then the built-in
 * profiles whose template family no task of theirs covers already.
 */
export function routerTaskList(
  tasks: QuickTask[],
  language: string,
  t: TFunction,
  withProfiles: boolean,
): RouterTaskSpec[] {
  const own = routerTaskSpecs(tasks, language, t);
  if (!withProfiles) return own;
  const covered = new Set(own.map(task => task.kind));
  const profiles = ROUTER_PROFILES.flatMap(intent => {
    const templateId = profileTemplateId(intent);
    const kind = routerTaskKind(templateId);
    if (covered.has(kind)) return [];
    return [{ id: profileTaskId(intent), name: profileLabel(intent, t), kind, description: profileDescription(intent, t), fields: routerFields(templateId, language, t) }];
  });
  return [...own, ...profiles];
}
