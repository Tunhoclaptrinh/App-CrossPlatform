import { ChatScreenLayout } from './ChatScreenLayout';
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { createChatStyles } from './styles';

/** TH5 intentionally keeps sample notifications; TH6 replaces this feed with Firebase. */
export function NoticesScreen() {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createChatStyles(theme), [theme]);
  return (
    <ChatScreenLayout
      header={{ title: t('practiceChat.tabs.Notices') }}
      bottomInset={false}
      contentContainerStyle={styles.content}
    >
      <View style={styles.banner}>
        <AppText>{t('practiceChat.sampleNotices')}</AppText>
      </View>
      <View style={styles.notice}>
        <AppText variant="subtitle">{t('practiceChat.noticeWelcome')}</AppText>
        <AppText style={styles.muted}>
          {t('practiceChat.noticeWelcomeBody')}
        </AppText>
      </View>
      <View style={styles.notice}>
        <AppText variant="subtitle">{t('practiceChat.noticePrivacy')}</AppText>
        <AppText style={styles.muted}>
          {t('practiceChat.noticePrivacyBody')}
        </AppText>
      </View>
    </ChatScreenLayout>
  );
}
