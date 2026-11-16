import { ChatScreenLayout } from './ChatScreenLayout';
import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppCard, AppText, AppInput, AppButton } from '@/components';
import { BorderRadius } from '@/constants';
import { useThemeMode, useAppStore } from '@/hooks';
import {
  parseChatConfig,
  emulatorChatConfig,
} from '@/features/practiceChat/config';
import { createChatStyles } from './styles';

export function SetupScreen({ error: initialError }: { error?: string }) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createChatStyles(theme), [theme]);
  const [config, setConfig] = useState('');
  const [error, setError] = useState(initialError ?? '');
  return (
    <ChatScreenLayout
      header={{
        title: t('practiceChat.title'),
        subtitle: t('practiceChat.setupTitle'),
      }}
      contentContainerStyle={styles.content}
    >
      <View style={styles.authHeading}>
        <AppText variant="h1" style={styles.centerText}>
          {t('practiceChat.setupHeading')}
        </AppText>
        <AppText style={[styles.muted, styles.centerText]}>
          {t('practiceChat.setupBody')}
        </AppText>
      </View>
      <AppCard gap="md">
        <AppInput
          variant="outline"
          label={t('practiceChat.configLabel')}
          accessibilityLabel={t('practiceChat.configLabel')}
          multiline
          value={config}
          onChangeText={setConfig}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder={
            '{ apiKey: "…", appId: "…", projectId: "…", databaseURL: "https://…" }'
          }
        />
        {!!error && (
          <AppText accessibilityRole="alert" style={styles.error}>
            {error}
          </AppText>
        )}
        <AppButton
          borderRadius={BorderRadius.pill}
          title={t('practiceChat.connect')}
          disabled={!config.trim()}
          onPress={() => {
            try {
              useAppStore
                .getState()
                .setChatFirebaseConfig(parseChatConfig(config));
            } catch {
              setError(t('practiceChat.invalidConfig'));
            }
          }}
        />
      </AppCard>
      {__DEV__ && (
        <AppCard gap="md">
          <AppText variant="subtitle">
            {t('practiceChat.emulatorTitle')}
          </AppText>
          <AppText style={styles.muted}>
            {t('practiceChat.emulatorBody')}
          </AppText>
          <AppButton
            testID="use-local-emulator"
            title={t('practiceChat.useEmulator')}
            variant="outline"
            borderRadius={BorderRadius.pill}
            onPress={() =>
              useAppStore.getState().setChatFirebaseConfig(emulatorChatConfig())
            }
          />
        </AppCard>
      )}
    </ChatScreenLayout>
  );
}
