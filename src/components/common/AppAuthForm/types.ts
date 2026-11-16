import type { AuthFormValues } from '@/services/auth/validation';
import type { ControlVariant } from '../surfaceUtils';

export interface AppAuthFormProps {
  mode: 'signIn' | 'register';
  busy?: boolean;
  error?: string;
  inputVariant?: ControlVariant;
  /** Pill-shaped inputs and submit button, matching the chat composer. */
  pill?: boolean;
  onSubmit: (values: AuthFormValues) => void;
}
