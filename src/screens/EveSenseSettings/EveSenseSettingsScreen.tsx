import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Mic, ChevronRight } from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppSegmentedControl,
  AppSwitch,
  AppText,
  AppScreenLayout,
  AppCard,
  AppDivider,
  AppListGroup,
  AppListItem,
} from '@/components';
import { AppConfig, BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import type { EveSenseSettingsScreenProps } from '@/navigation/types';
import type { ThemeMode } from '@/hooks/useAppStore';
import { ConnectionManager } from './components/ConnectionManager';
import { createStyles } from './styles';

export const EveSenseSettingsScreen: React.FC<EveSenseSettingsScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const {
    theme,
    mode,
    setThemeMode,
    hapticsEnabled,
    setHapticsEnabled,
    reduceMotion,
    setReduceMotion,
  } = useThemeMode();
  const language = useAppStore(state => state.language);
  const voiceSettings = useAppStore(state => state.voiceSettings);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const disabled = hydration !== 'ready';
  const styles = createStyles(theme);
  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentBottomInset}
      header={{
        title: t('evesense.tabs.settings'),
        subtitle: `${AppConfig.APP_DISPLAY_NAME} • v${AppConfig.VERSION}`,
        rightAction: (
          <AppBadge
            label={t('evesense.deviceOnly', 'Thiết bị')}
            variant="neutral"
            size="sm"
            shape="pill"
          />
        ),
      }}
    >
      {hydration === 'error' && (
        <AppCard surface="theme" variant="glass" shadow="none" gap="md">
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            borderRadius={BorderRadius.pill}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </AppCard>
      )}
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.appearance')}
        </AppText>
        <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
          <AppText variant="subtitle">{t('evesense.settings.theme')}</AppText>
          <AppSegmentedControl<ThemeMode>
            value={mode}
            onChange={setThemeMode}
            variant="pill"
            disabled={disabled}
            fullWidth
            options={(['system', 'light', 'dark'] as const).map(value => ({
              value,
              label: t(`evesense.settings.${value}`),
            }))}
          />
          <AppDivider />
          <AppText variant="subtitle">
            {t('evesense.settings.language')}
          </AppText>
          <AppSegmentedControl<'vi' | 'en'>
            value={language}
            onChange={value => useAppStore.getState().setLanguage(value)}
            variant="pill"
            disabled={disabled}
            fullWidth
            options={[
              { value: 'vi', label: 'Tiếng Việt' },
              { value: 'en', label: 'English' },
            ]}
          />
        </AppCard>
      </View>
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.experience')}
        </AppText>
        <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
          <AppSwitch
            label={t('evesense.settings.haptics')}
            accessibilityLabel={t('evesense.settings.haptics')}
            sublabel={t('evesense.settings.hapticsDescription')}
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
            disabled={disabled}
          />
          <AppDivider />
          <AppSwitch
            label={t('evesense.settings.reduceMotion')}
            accessibilityLabel={t('evesense.settings.reduceMotion')}
            sublabel={t('evesense.settings.reduceMotionDescription')}
            value={reduceMotion}
            onValueChange={setReduceMotion}
            disabled={disabled}
          />
        </AppCard>
      </View>
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.multimodalTitle', 'Tương tác & Cảm biến AI')}
        </AppText>
        <AppCard
          surface="theme"
          variant="glass"
          shadow="sm"
          onPress={() => navigation.navigate('GestureVoiceSettings')}
          accessibilityLabel="Mở cài đặt cử chỉ và giọng nói AI"
        >
          <View style={styles.gestureRow}>
            <View style={styles.gestureIconWrap}>
              <Mic size={22} color="#6366F1" strokeWidth={2.2} />
            </View>
            <View style={styles.gestureTextWrap}>
              <View style={styles.gestureTitleRow}>
                <AppText style={styles.gestureTitle}>Cử chỉ & Giọng nói AI</AppText>
                <AppBadge
                  label={voiceSettings.wakeWordEnabled ? '"Hey Eve" BẬT' : 'Tùy chỉnh'}
                  variant="success"
                  size="sm"
                  shape="pill"
                />
              </View>
              <AppText style={styles.gestureSubtitle} numberOfLines={2}>
                Từ khóa "Hey Eve", Lắc máy để quét, Đối thoại hỏi đáp 2 chiều & Giọng AI Neural
              </AppText>
            </View>
            <ChevronRight size={20} color={theme.textSecondary} />
          </View>
        </AppCard>
      </View>
      <ConnectionManager />
      <AppListGroup title={t('evesense.settings.about')} surface="theme">
        <AppListItem title={t('evesense.brand')} value={AppConfig.VERSION} />
        <AppListItem
          title={t('evesense.settings.localData')}
          numberOfLinesTitle={0}
        />
        <AppListItem
          title={t('evesense.configurationOnly')}
          subtitle={t('evesense.settings.availability')}
          numberOfLinesSubtitle={0}
        />
      </AppListGroup>
      {__DEV__ && (
        <AppButton
          title={t('evesense.baseShowcase')}
          variant="tonal"
          borderRadius={BorderRadius.pill}
          onPress={() => navigation.navigate('Home')}
        />
      )}
    </AppScreenLayout>
  );
};
