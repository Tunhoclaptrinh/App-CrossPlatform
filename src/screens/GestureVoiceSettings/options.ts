import type {
  AiVoicePersona,
  GestureSensitivity,
  GestureTriggerAction,
} from '@/types/evesense';

export const ACTION_OPTIONS: GestureTriggerAction[] = [
  'task_field',
  'task_expense',
  'task_inventory',
  'voice_assistant',
  'quick_capture',
  'none',
];

export const SENSITIVITY_OPTIONS: GestureSensitivity[] = [
  'low',
  'medium',
  'high',
];

/** The system voice with a different pitch and speed (see VOICE_TUNING). */
export const VOICE_OPTIONS: AiVoicePersona[] = [
  'female_warm',
  'male_deep',
  'synth_modern',
];
