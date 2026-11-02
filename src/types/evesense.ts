export const EVE_SENSE_TEMPLATE_IDS = [
  'expense',
  'inventory',
  'calendar',
] as const;

export type EveSenseTemplateId = (typeof EVE_SENSE_TEMPLATE_IDS)[number];
export type EveSenseInput = 'photo' | 'itemDetails' | 'calendarForm';

export const AUTOMATION_PROVIDERS = [
  'make',
  'n8n',
  'zapier',
  'custom',
  'device',
  'gateway',
] as const;

export type AutomationProvider = (typeof AUTOMATION_PROVIDERS)[number];

export interface AutomationConnection {
  id: string;
  name: string;
  provider: AutomationProvider;
  webhookUrl: string;
  authHeaderKey?: string;
  authHeaderValue?: string;
  encryptionEnabled?: boolean;
  encryptionKey?: string;
  deviceId?: string;
  createdAt: string;
  updatedAt: string;
  lastTestedAt?: string;
  lastTestStatus?: 'success' | 'failed';
  lastTestMessage?: string;
}

export interface SaveConnectionInput {
  id?: string;
  name: string;
  provider: AutomationProvider;
  webhookUrl: string;
  authHeaderKey?: string;
  authHeaderValue?: string;
  encryptionEnabled?: boolean;
  encryptionKey?: string;
  deviceId?: string;
}

export interface QuickTaskSettings {
  name: string;
  pinned: boolean;
  reviewBeforeRun: boolean;
  includeNote: boolean;
  feedbackEnabled: boolean;
  connectionId?: string;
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

export type AiVoicePersona = 'female_warm' | 'male_deep' | 'synth_modern';

export interface VoiceSettings {
  wakeWordEnabled: boolean;
  wakeWord: string;
  autoReadResponses: boolean;
  continuousConversation: boolean;
  aiVoice: AiVoicePersona;
  speechRate: number;
  micSensitivity: 'low' | 'normal' | 'high';
}

export interface GestureSettings {
  shakeToTrigger: boolean;
  doubleTapViewfinder: boolean;
  holdToTalk: boolean;
  spatialHaptics: boolean;
  twoFingerSwipeAssistant: boolean;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  multimodalType?: 'text' | 'voice' | 'image_ocr' | 'task_result';
  quickReplies?: string[];
  metadata?: {
    extractedAmount?: string;
    extractedVendor?: string;
    confidence?: number;
    destination?: string;
    taskName?: string;
  };
}

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  wakeWordEnabled: true,
  wakeWord: 'Hey Eve',
  autoReadResponses: true,
  continuousConversation: true,
  aiVoice: 'female_warm',
  speechRate: 1.0,
  micSensitivity: 'normal',
};

export const DEFAULT_GESTURE_SETTINGS: GestureSettings = {
  shakeToTrigger: true,
  doubleTapViewfinder: true,
  holdToTalk: true,
  spatialHaptics: true,
  twoFingerSwipeAssistant: true,
};
