import type { EveSenseTemplate, EveSenseTemplateId } from '@/types/evesense';
import { PRACTICAL_TEMPLATE_IDS, PRACTICAL_TEMPLATE_INFO } from './practicalTemplates';

export const QUICK_TASK_NAME_MAX_LENGTH = 60;
export const QUICK_TASK_DESCRIPTION_MAX_LENGTH = 200;

/** AI-backed templates: nothing is pinned until the user sets one up, and every send is reviewed. */
const PRACTICAL_TEMPLATES: EveSenseTemplate[] = PRACTICAL_TEMPLATE_IDS.map(id => ({
  id,
  version: 1,
  handler: 'gateway',
  requiredInputs: PRACTICAL_TEMPLATE_INFO[id].inputs,
  allowsNote: true,
  requiresReview: true,
  defaults: { pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true },
}));

export const EVE_SENSE_TEMPLATES: readonly EveSenseTemplate[] = [
  {
    // One photo, one workflow: the Make scenario reads the receipt itself.
    id: 'ai_invoice',
    version: 1,
    handler: 'gateway',
    requiredInputs: ['photo'],
    allowsNote: true,
    requiresReview: false,
    defaults: { pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true },
  },
  {
    id: 'shared_savings',
    version: 1,
    handler: 'gateway',
    requiredInputs: ['photo'],
    allowsNote: true,
    requiresReview: false,
    defaults: { pinned: true, reviewBeforeRun: true, includeNote: true, feedbackEnabled: true },
  },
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
  // New archive templates remain OFF until explicitly configured.
  {
    "id": "expense_evidence",
    "version": 1,
    "handler": "gateway",
    "requiredInputs": [
      "photo"
    ],
    "allowsNote": true,
    "requiresReview": true,
    "defaults": {
      "pinned": true,
      "reviewBeforeRun": true,
      "includeNote": true,
      "feedbackEnabled": true,
      "archive": {
        "enabled": false,
        "destination": "both",
        "policyId": "expense-evidence-v1",
        "includeConversation": true,
        "includeImages": true
      }
    }
  },
  {
    "id": "conversation_journal",
    "version": 1,
    "handler": "gateway",
    "requiredInputs": [
      "conversation"
    ],
    "allowsNote": true,
    "requiresReview": true,
    "defaults": {
      "pinned": true,
      "reviewBeforeRun": true,
      "includeNote": true,
      "feedbackEnabled": true,
      "archive": {
        "enabled": false,
        "destination": "both",
        "policyId": "conversation-v1",
        "includeConversation": true,
        "includeImages": true
      }
    }
  },
  {
    "id": "document_archive",
    "version": 1,
    "handler": "gateway",
    "requiredInputs": [
      "file"
    ],
    "allowsNote": true,
    "requiresReview": true,
    "defaults": {
      "pinned": true,
      "reviewBeforeRun": true,
      "includeNote": true,
      "feedbackEnabled": true,
      "archive": {
        "enabled": false,
        "destination": "both",
        "policyId": "documents-v1",
        "includeConversation": true,
        "includeImages": false
      }
    }
  },
  {
    "id": "field_report",
    "version": 1,
    "handler": "gateway",
    "requiredInputs": [
      "photo",
      "itemDetails"
    ],
    "allowsNote": true,
    "requiresReview": true,
    "defaults": {
      "pinned": true,
      "reviewBeforeRun": true,
      "includeNote": true,
      "feedbackEnabled": true,
      "archive": {
        "enabled": false,
        "destination": "both",
        "policyId": "field-evidence-v1",
        "includeConversation": true,
        "includeImages": true
      }
    }
  },
  ...PRACTICAL_TEMPLATES,
];

// Runtime guards also handle unsupported IDs from deep links or stored data.
export function getEveSenseTemplate(
  id: EveSenseTemplateId | string | undefined,
) {
  return EVE_SENSE_TEMPLATES.find(template => template.id === id);
}
