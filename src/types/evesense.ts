import { PRACTICAL_TEMPLATE_IDS } from '@/constants/practicalTemplates';

export const EVE_SENSE_TEMPLATE_IDS = [
  'expense',
  'inventory',
  'calendar',
  'expense_evidence',
  'ai_invoice',
  'shared_savings',
  'conversation_journal',
  'document_archive',
  'field_report',
  ...PRACTICAL_TEMPLATE_IDS,
] as const;

export type EveSenseTemplateId = (typeof EVE_SENSE_TEMPLATE_IDS)[number];
export type EveSenseInput = 'photo' | 'itemDetails' | 'calendarForm' | 'file' | 'conversation';

export const AUTOMATION_PROVIDERS = [
  'make',
  'n8n',
  'zapier',
  'custom',
  'device',
  'gateway',
] as const;

export type AutomationProvider = (typeof AUTOMATION_PROVIDERS)[number];

export const ROUTING_MODES = ['hybrid_auto', 'cloud_ai', 'edge_local'] as const;
export type RoutingMode = (typeof ROUTING_MODES)[number];
export type InferredIntent = 'auto' | 'expense' | 'inventory' | 'calendar' | 'incident';

export interface IntentDetection {
  intent: InferredIntent;
  confidence: number;
  matchedKeywords: string[];
}

export interface AutomationConnection {
  id: string;
  name: string;
  provider: AutomationProvider;
  webhookUrl: string;
  authHeaderKey?: string;
  authHeaderValue?: string;
  encryptionEnabled?: boolean;
  encryptionKey?: string;
  /** HMAC-SHA256 shared secret for `X-EveSense-Signature` (SRS §7.3). */
  signingSecret?: string;
  /** Request body: JSON (default, matches the bundled workflows) or multipart (SRS §7.1). */
  payloadFormat?: 'json' | 'multipart';
  deviceId?: string;
  /** Name this phone registered under when it claimed a Gateway invite. */
  deviceName?: string;
  /** When the connection was paired from a QR / link (ISO time). */
  pairedAt?: string;
  /** Set when the Gateway refused this paired device (401/403); cleared by a successful test or a new pairing. */
  revokedAt?: string;
  gatewayAccountId?: string;
  gatewaySignedOut?: boolean;
  accountOwner?: { issuer: string; email: string };
  createdAt: string;
  updatedAt: string;
  lastTestedAt?: string;
  lastTestStatus?: 'success' | 'failed';
  /** Language-neutral result of the last "Gửi thử"; translated when shown. */
  lastTestCode?: ConnectionTestCode;
  lastTestHttpStatus?: number;
  /** Legacy: an already-translated sentence kept from older versions. */
  lastTestMessage?: string;
}

/** Outcome of a test ping, rendered with `evesense.delivery.errors.<code>`. */
export const CONNECTION_TEST_CODES = [
  'pingOk',
  'pingHttp',
  'timeout',
  'network',
  'cryptoUnavailable',
  'invalidUrl',
  'publicHttp',
  'deviceReady',
  'gatewaySignedOut',
] as const;
export type ConnectionTestCode = (typeof CONNECTION_TEST_CODES)[number];

export interface SaveConnectionInput {
  id?: string;
  name: string;
  provider: AutomationProvider;
  webhookUrl: string;
  authHeaderKey?: string;
  authHeaderValue?: string;
  encryptionEnabled?: boolean;
  encryptionKey?: string;
  signingSecret?: string;
  payloadFormat?: 'json' | 'multipart';
  deviceId?: string;
  deviceName?: string;
  /** Set by a fresh QR pairing; also clears a previous revocation. */
  pairedAt?: string;
  gatewayAccountId?: string;
}

export interface EvidenceArchiveSettings {
  enabled: boolean;
  destination: 'local' | 'drive' | 'both';
  policyId: 'expense-evidence-v1' | 'conversation-v1' | 'documents-v1' | 'field-evidence-v1';
  includeConversation: boolean;
  includeImages: boolean;
}

/** Metadata only. Bytes, conversation bodies and credentials never belong in this index. */
export interface EvidenceArchiveEntry {
  id: string;
  destination?: 'local' | 'drive' | 'both';
  revisionId: string;
  receiptId?: string;
  attempted?: boolean;
  title: string;
  createdAt: string;
  updatedAt: string;
  status: 'draft' | 'local_saved' | 'cloud_pending' | 'cloud_saved' | 'error';
  bytes: number;
  fileCount: number;
  eventId?: string;
  cloudFileIds?: string[];
}

export interface QuickTaskSettings {
  name: string;
  /** When to use this task, in the user's words. The cloud router reads it to tell similar tasks apart. */
  description?: string;
  pinned: boolean;
  reviewBeforeRun: boolean;
  includeNote: boolean;
  feedbackEnabled: boolean;
  connectionId?: string;
  archive?: EvidenceArchiveSettings;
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

export type GestureTriggerAction =
  | 'quick_capture'
  | 'task_expense'
  | 'task_inventory'
  | 'task_field'
  | 'voice_assistant'
  | 'none';

export type GestureSensitivity = 'low' | 'medium' | 'high';

export type TriggerSource =
  | 'manual_fab'
  | 'shake_gesture'
  | 'double_tap'
  | 'push_to_talk'
  | 'voice_wake'
  | 'quick_chip';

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
  shakeAction: GestureTriggerAction;
  shakeSensitivity: GestureSensitivity;
  doubleTapViewfinder: boolean;
  doubleTapAction: GestureTriggerAction;
  holdToTalk: boolean;
  holdToTalkAction: GestureTriggerAction;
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
  wakeWordEnabled: false,
  wakeWord: 'Hey Eve',
  autoReadResponses: true,
  continuousConversation: true,
  aiVoice: 'female_warm',
  speechRate: 1.0,
  micSensitivity: 'normal',
};

export const DEFAULT_GESTURE_SETTINGS: GestureSettings = {
  shakeToTrigger: true,
  shakeAction: 'task_field',
  shakeSensitivity: 'medium',
  doubleTapViewfinder: true,
  doubleTapAction: 'task_inventory',
  holdToTalk: true,
  holdToTalkAction: 'voice_assistant',
  spatialHaptics: true,
  twoFingerSwipeAssistant: true,
};
