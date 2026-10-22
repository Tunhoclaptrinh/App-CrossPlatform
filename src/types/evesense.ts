export const EVE_SENSE_TEMPLATE_IDS = [
  'expense',
  'inventory',
  'calendar',
] as const;

export type EveSenseTemplateId = (typeof EVE_SENSE_TEMPLATE_IDS)[number];
export type EveSenseInput = 'photo' | 'itemDetails' | 'calendarForm';

export interface QuickTaskSettings {
  name: string;
  pinned: boolean;
  reviewBeforeRun: boolean;
  includeNote: boolean;
  feedbackEnabled: boolean;
}

export interface EveSenseTemplate {
  id: EveSenseTemplateId;
  version: 1;
  handler: 'gateway' | 'calendarEditor';
  requiredInputs: readonly EveSenseInput[];
  allowsNote: boolean;
  requiresReview: boolean;
  defaults: Omit<QuickTaskSettings, 'name'>;
}

/** Local configuration only. Credentials and captured content belong elsewhere. */
export interface QuickTask extends QuickTaskSettings {
  id: string;
  templateId: EveSenseTemplateId;
  templateVersion: 1;
  createdAt: string;
  updatedAt: string;
}

export interface SaveQuickTaskInput {
  templateId: EveSenseTemplateId;
  taskId?: string;
  settings: QuickTaskSettings;
}

export type QuickTaskErrorCode =
  | 'invalidSettings'
  | 'notFound'
  | 'storageUnavailable';
