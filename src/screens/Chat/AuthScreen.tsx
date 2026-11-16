import { ChatScreenLayout } from './ChatScreenLayout';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  AppCard,
  AppAuthForm,
  AppText,
  AppButton,
  AppInput,
} from '@/components';
import { BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { authErrorKey } from '@/services/auth/errors';
import { useChatRuntime } from '@/features/practiceChat/runtime';
import type { ChatRootParams } from '@/features/practiceChat/types';
import { createChatStyles } from './styles';

export function ChatAuthScreen({
  route,
  navigation,
}: NativeStackScreenProps<ChatRootParams, 'Login' | 'Register'>) {
  const register = route.name === 'Register';
  const runtime = useChatRuntime();
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createChatStyles(theme), [theme]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <ChatScreenLayout
      header={{
        title: t(
          register ? 'messaging.auth.register' : 'messaging.auth.signIn',
        ),
        showBack: register,
        onBack: () => navigation.goBack(),
      }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.authHeading}>
        <View style={styles.brandMark}>
          <MessageCircle size={32} color={theme.primary} strokeWidth={1.6} />
        </View>
        <AppText variant="h1" style={styles.centerText}>
          {t(
            register
              ? 'practiceChat.registerHeading'
              : 'practiceChat.loginHeading',
          )}
        </AppText>
        <AppText style={[styles.muted, styles.centerText]}>
          {t(register ? 'practiceChat.registerBody' : 'practiceChat.loginBody')}
        </AppText>
      </View>
      <AppCard gap="md">
        <AppAuthForm
          inputVariant="outline"
          pill
          mode={register ? 'register' : 'signIn'}
          busy={busy}
          error={error}
          onSubmit={async values => {
            setBusy(true);
            setError('');
            try {
              if (register) await runtime.auth.register(values);
              else await runtime.auth.signIn(values.email, values.password);
            } catch (failure) {
              setError(t(authErrorKey(failure)));
            } finally {
              setBusy(false);
            }
          }}
        />
      </AppCard>
      <AppButton
        variant="ghost"
        borderRadius={BorderRadius.pill}
        title={t(
          register ? 'practiceChat.haveAccount' : 'practiceChat.needAccount',
        )}
        disabled={busy}
        onPress={() =>
          register ? navigation.goBack() : navigation.navigate('Register')
        }
      />
      {!register && (
        <AppButton
          variant="outline"
          borderRadius={BorderRadius.pill}
          title={t('practiceChat.changeProject')}
          disabled={busy}
          onPress={() => useAppStore.getState().setChatFirebaseConfig(null)}
        />
      )}
    </ChatScreenLayout>
  );
}

export function CompleteProfileScreen() {
  const runtime = useChatRuntime();
  const user = useAppStore(state => state.user);
  const { t } = useTranslation();
  const [name, setName] = useState(user?.name ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <ChatScreenLayout header={{ title: t('practiceChat.completeProfile') }}>
      <AppCard gap="md">
        <AppText>{t('practiceChat.completeProfileBody')}</AppText>
        <AppInput
          variant="outline"
          borderRadius={BorderRadius.pill}
          label={t('messaging.auth.name')}
          value={name}
          onChangeText={setName}
          maxLength={80}
          disabled={busy}
        />
        {!!error && <AppText accessibilityRole="alert">{error}</AppText>}
        <AppButton
          borderRadius={BorderRadius.pill}
          title={t('common.save')}
          disabled={!name.trim() || busy}
          loading={busy}
          onPress={async () => {
            setBusy(true);
            setError('');
            try {
              await runtime.auth.completeProfile(name);
            } catch {
              setError(t('practiceChat.profileError'));
            } finally {
              setBusy(false);
            }
          }}
        />
        <AppButton
          title={t('practiceChat.signOut')}
          borderRadius={BorderRadius.pill}
          variant="ghost"
          disabled={busy}
          onPress={async () => {
            try {
              await runtime.signOut();
            } catch {
              setError(t('practiceChat.connectionError'));
            }
          }}
        />
      </AppCard>
    </ChatScreenLayout>
  );
}
