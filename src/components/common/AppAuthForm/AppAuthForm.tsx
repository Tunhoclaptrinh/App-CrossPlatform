import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { BorderRadius } from '@/constants';
import { useThemeMode } from '@/hooks/useThemeMode';
import {
  emailSignInSchema,
  registrationSchema,
  type AuthFormValues,
} from '@/services/auth/validation';
import { AppInput } from '../AppInput';
import { AppButton } from '../AppButton';
import { AppText } from '../AppText';
import type { AppAuthFormProps } from './types';
import { createAuthFormStyles } from './styles';

/** Provider-independent form; async errors/loading and navigation belong to its caller. */
export function AppAuthForm({
  mode,
  busy = false,
  error,
  inputVariant,
  pill = false,
  onSubmit,
}: AppAuthFormProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createAuthFormStyles(theme), [theme]);
  const [values, setValues] = useState<AuthFormValues>({
    name: '',
    email: '',
    password: '',
    confirmation: '',
  });
  const [errors, setErrors] = useState<
    Partial<Record<keyof AuthFormValues, string>>
  >({});
  const change = (field: keyof AuthFormValues, value: string) => {
    setValues(previous => ({ ...previous, [field]: value }));
    setErrors(previous => ({ ...previous, [field]: undefined }));
  };
  const submit = () => {
    if (busy) return;
    const result = (
      mode === 'register' ? registrationSchema : emailSignInSchema
    ).safeParse(values);
    if (!result.success) {
      const next: Partial<Record<keyof AuthFormValues, string>> = {};
      for (const issue of result.error.issues) {
        const field = issue.path[0] as keyof AuthFormValues;
        next[field] = t(`messaging.auth.invalid.${field}`);
      }
      setErrors(next);
      return;
    }
    setErrors({});
    onSubmit({
      ...values,
      email: values.email.trim(),
      name: values.name.trim(),
    });
  };
  return (
    <View style={styles.form}>
      {mode === 'register' && (
        <AppInput
          variant={inputVariant}
          borderRadius={pill ? BorderRadius.pill : undefined}
          label={t('messaging.auth.name')}
          accessibilityLabel={t('messaging.auth.name')}
          value={values.name}
          onChangeText={value => change('name', value)}
          error={errors.name}
          maxLength={80}
          disabled={busy}
          autoComplete="name"
        />
      )}
      <AppInput
        variant={inputVariant}
        borderRadius={pill ? BorderRadius.pill : undefined}
        label={t('messaging.auth.email')}
        accessibilityLabel={t('messaging.auth.email')}
        value={values.email}
        onChangeText={value => change('email', value)}
        error={errors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        disabled={busy}
      />
      <AppInput
        variant={inputVariant}
        borderRadius={pill ? BorderRadius.pill : undefined}
        label={t('messaging.auth.password')}
        accessibilityLabel={t('messaging.auth.password')}
        value={values.password}
        onChangeText={value => change('password', value)}
        error={errors.password}
        isPassword
        autoCapitalize="none"
        autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
        disabled={busy}
      />
      {mode === 'register' && (
        <AppInput
          variant={inputVariant}
          borderRadius={pill ? BorderRadius.pill : undefined}
          label={t('messaging.auth.confirmation')}
          accessibilityLabel={t('messaging.auth.confirmation')}
          value={values.confirmation}
          onChangeText={value => change('confirmation', value)}
          error={errors.confirmation}
          isPassword
          autoComplete="new-password"
          disabled={busy}
        />
      )}
      {!!error && (
        <AppText accessibilityRole="alert" style={styles.error}>
          {error}
        </AppText>
      )}
      <AppButton
        testID="auth-submit"
        title={t(`messaging.auth.${mode}`)}
        borderRadius={pill ? BorderRadius.pill : undefined}
        loading={busy}
        disabled={busy}
        onPress={submit}
      />
    </View>
  );
}
