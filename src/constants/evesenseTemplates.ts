import type { EveSenseTemplate, EveSenseTemplateId } from '@/types/evesense';

export const QUICK_TASK_NAME_MAX_LENGTH = 60;

export const EVE_SENSE_TEMPLATES: readonly EveSenseTemplate[] = [
  {
    id: 'expense',
    version: 1,
    handler: 'gateway',
    requiredInputs: ['photo'],
    allowsNote: true,
    requiresReview: false,
    defaults: {
      pinned: true,
      reviewBeforeRun: true,
      includeNote: true,
      feedbackEnabled: true,
    },
  },
  {
    id: 'inventory',
    version: 1,
    handler: 'gateway',
    requiredInputs: ['photo', 'itemDetails'],
    allowsNote: true,
    requiresReview: false,
    defaults: {
      pinned: true,
      reviewBeforeRun: true,
      includeNote: true,
      feedbackEnabled: true,
    },
  },
  {
    id: 'calendar',
    version: 1,
    handler: 'calendarEditor',
    requiredInputs: ['calendarForm'],
    allowsNote: false,
    requiresReview: true,
    defaults: {
      pinned: true,
      reviewBeforeRun: true,
      includeNote: false,
      feedbackEnabled: true,
    },
  },
];

// Runtime guards also handle unsupported IDs from deep links or stored data.
export function getEveSenseTemplate(
  id: EveSenseTemplateId | string | undefined,
) {
  return EVE_SENSE_TEMPLATES.find(template => template.id === id);
}
