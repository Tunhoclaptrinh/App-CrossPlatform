import type { ControlVariant } from '../surfaceUtils';
export interface AppMessageComposerProps {
  inputVariant?: ControlVariant;
  value: string;
  onChangeText: (text: string) => void;
  onSend: (text: string) => void;
  onImagePress?: () => void;
  onLocationPress?: () => void;
  busy?: boolean;
  error?: string;
}
