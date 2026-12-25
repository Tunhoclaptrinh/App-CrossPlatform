import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Package, Receipt, Sparkles, Zap } from 'lucide-react-native';
import type { InferredIntent, QuickTask } from '@/types/evesense';
import type { SensingProfile } from './types';

/** Template a profile chip stands for; the incident chip files field reports. */
export const profileTemplateId = (profileId: InferredIntent) =>
  profileId === 'incident' ? 'field_report' : profileId;

/** The capture modes shown as chips above the composer, auto first. */
export function useSensingProfiles(color: string): SensingProfile[] {
  const { t } = useTranslation();
  return useMemo(
    () => [
      {
        id: 'auto',
        label: t('evesense.router.auto'),
        icon: Sparkles,
        color,
        prompt: t('evesense.router.autoPrompt'),
        subPrompt: t('evesense.router.autoDescription'),
      },
      {
        id: 'expense',
        label: t('evesense.templates.expense.title'),
        icon: Receipt,
        color,
        prompt: t('evesense.router.expensePrompt'),
        subPrompt: t('evesense.router.expenseDescription'),
      },
      {
        id: 'inventory',
        label: t('evesense.templates.inventory.title'),
        icon: Package,
        color,
        prompt: t('evesense.router.inventoryPrompt'),
        subPrompt: t('evesense.router.inventoryDescription'),
      },
      {
        id: 'calendar',
        label: t('evesense.templates.calendar.title'),
        icon: CalendarDays,
        color,
        prompt: t('evesense.router.calendarPrompt'),
        subPrompt: t('evesense.router.calendarDescription'),
      },
      {
        id: 'incident',
        label: t('evesense.router.incident'),
        icon: Zap,
        color,
        prompt: t('evesense.router.incidentPrompt'),
        subPrompt: t('evesense.router.incidentDescription'),
      },
    ],
    [t, color],
  );
}

/**
 * Pinned tasks that a profile chip already represents (same template and
 * name), keyed by profile, so the chip can open the task directly.
 */
export function tasksBehindProfiles(profiles: SensingProfile[], tasks: QuickTask[]) {
  return new Map(
    profiles.flatMap(profile => {
      const task = tasks.find(
        item =>
          item.pinned &&
          item.templateId === profileTemplateId(profile.id) &&
          item.name === profile.label,
      );
      return task ? [[profile.id, task] as const] : [];
    }),
  );
}

/** Pinned tasks for the task row, minus those already shown as profile chips. */
export function pinnedTasksOutsideProfiles(
  tasks: QuickTask[],
  profileTasks: Map<SensingProfile['id'], QuickTask>,
  showProfiles: boolean,
) {
  const shown = new Set([...profileTasks.values()].map(task => task.id));
  return tasks.filter(task => task.pinned && !(showProfiles && shown.has(task.id)));
}
