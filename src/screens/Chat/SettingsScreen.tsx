import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  AppScreenLayout,
  AppCard,
  AppText,
  AppButton,
  AppAvatar,
  AppSegmentedControl,
  ThemeStudioModal,
  ConfirmDialog,
} from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { useChatRuntime } from '@/features/practiceChat/runtime';
import { createChatStyles } from './styles';

export function ChatSettingsScreen() {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createChatStyles(theme), [theme]);
  const runtime = useChatRuntime();
  const user = useAppStore(state => state.user);
  const language = useAppStore(state => state.language);
  const config = useAppStore(state => state.chatFirebaseConfig);
  const [studio, setStudio] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <AppScreenLayout
      header={{ title: t('practiceChat.tabs.ChatSettings') }}
      bottomInset={false}
      surface="solid"
      contentContainerStyle={styles.content}
    >
      <AppCard surface="solid" gap="md">
        <AppAvatar name={user?.name} source={user?.avatarUrl} />
        <AppText variant="h2">{user?.name}</AppText>
        <AppText style={styles.muted}>{user?.email}</AppText>
      </AppCard>
      {config?.mode === 'emulator' && (
        <AppText style={styles.banner}>
          {t('practiceChat.emulatorNotice')}
        </AppText>
      )}
      <AppText variant="subtitle">{t('practiceChat.language')}</AppText>
      <AppSegmentedControl
        options={[
          { label: 'Tiếng Việt', value: 'vi' },
          { label: 'English', value: 'en' },
        ]}
        value={language}
        onChange={value =>
          useAppStore.getState().setLanguage(value as 'vi' | 'en')
        }
      />
      <AppButton
        title={t('practiceChat.appearance')}
        variant="outline"
        onPress={() => setStudio(true)}
      />
      {!!error && (
        <AppText accessibilityRole="alert" style={styles.error}>
          {error}
        </AppText>
      )}
      <AppButton
        title={t('practiceChat.signOut')}
        variant="danger"
        onPress={() => setConfirm(true)}
        disabled={busy}
      />
      <ConfirmDialog
        visible={confirm}
        title={t('practiceChat.signOut')}
        message={t('practiceChat.signOutBody')}
        loading={busy}
        onCancel={() => setConfirm(false)}
        onConfirm={async () => {
          setBusy(true);
          setError('');
          try {
            await runtime.signOut();
          } catch {
            setError(t('practiceChat.connectionError'));
          } finally {
            setBusy(false);
            setConfirm(false);
          }
        }}
      />
      <ThemeStudioModal visible={studio} onClose={() => setStudio(false)} />
    </AppScreenLayout>
  );
}
