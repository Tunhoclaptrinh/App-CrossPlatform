import type { AuthFormValues } from '@/services/auth/validation';
import type { ControlVariant } from '../surfaceUtils';

export interface AppAuthFormProps {
  mode: 'signIn' | 'register';
  busy?: boolean;
  error?: string;
  inputVariant?: ControlVariant;
  onSubmit: (values: AuthFormValues) => void;
}
