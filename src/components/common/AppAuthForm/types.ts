import type { AuthFormValues } from '@/services/auth/validation';

export interface AppAuthFormProps {
  mode: 'signIn' | 'register';
  busy?: boolean;
  error?: string;
  onSubmit: (values: AuthFormValues) => void;
}
