import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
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
import { AppConfig } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import type { EveSenseSettingsScreenProps } from '@/navigation/types';
import type { ThemeMode } from '@/hooks/useAppStore';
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
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const disabled = hydration !== 'ready';
  const styles = createStyles(theme);
  return (
    <AppScreenLayout
      surface="solid"
      bottomInset={false}
      header={{ title: t('evesense.tabs.settings') }}
    >
      {hydration === 'error' && (
        <AppCard surface="solid" variant="outlined" shadow="none" gap="md">
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </AppCard>
      )}
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.appearance')}
        </AppText>
        <AppCard surface="solid" variant="outlined" shadow="none" gap="md">
          <AppText variant="subtitle">{t('evesense.settings.theme')}</AppText>
          <AppSegmentedControl<ThemeMode>
            value={mode}
            onChange={setThemeMode}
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
        <AppCard surface="solid" variant="outlined" shadow="none" gap="md">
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
      <AppListGroup title={t('evesense.settings.about')} surface="solid">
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
          variant="ghost"
          onPress={() => navigation.navigate('Home')}
        />
      )}
    </AppScreenLayout>
  );
};
