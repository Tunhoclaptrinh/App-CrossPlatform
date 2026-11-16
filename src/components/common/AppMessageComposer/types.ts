import type { ControlVariant } from '../surfaceUtils';
export interface AppMessageComposerProps {
  inputVariant?: ControlVariant;
  /** One-row toolbar with accessible icon actions and a growing draft. */
  compact?: boolean;
  value: string;
  onChangeText: (text: string) => void;
  onSend: (text: string) => void;
  onImagePress?: () => void;
  onLocationPress?: () => void;
  busy?: boolean;
  error?: string;
}
