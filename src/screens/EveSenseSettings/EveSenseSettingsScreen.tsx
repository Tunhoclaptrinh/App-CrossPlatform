import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppButton,
  AppHeader,
  AppSegmentedControl,
  AppSwitch,
  AppText,
  ScreenWrapper,
} from '@/components';
import { AppConfig, Colors } from '@/constants';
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
    isDark,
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
  const styles = createStyles(theme, isDark);
  return (
    <ScreenWrapper
      scrollable
      disableMeshBackground
      backgroundColor={Colors[isDark ? 'dark' : 'light'].background}
      edges={['left', 'right']}
      contentContainerStyle={styles.content}
      header={
        <AppHeader
          title={t('evesense.tabs.settings')}
          titleAlign="left"
          variant="standard"
          backgroundColor={Colors[isDark ? 'dark' : 'light'].card}
        />
      }
    >
      {hydration === 'error' && (
        <View style={styles.card}>
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </View>
      )}
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.appearance')}
        </AppText>
        <View style={styles.card}>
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
          <View style={styles.divider} />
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
        </View>
      </View>
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.experience')}
        </AppText>
        <View style={styles.card}>
          <AppSwitch
            label={t('evesense.settings.haptics')}
            accessibilityLabel={t('evesense.settings.haptics')}
            sublabel={t('evesense.settings.hapticsDescription')}
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
            disabled={disabled}
          />
          <View style={styles.divider} />
          <AppSwitch
            label={t('evesense.settings.reduceMotion')}
            accessibilityLabel={t('evesense.settings.reduceMotion')}
            sublabel={t('evesense.settings.reduceMotionDescription')}
            value={reduceMotion}
            onValueChange={setReduceMotion}
            disabled={disabled}
          />
        </View>
      </View>
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.about')}
        </AppText>
        <View style={styles.card}>
          <View style={styles.spread}>
            <AppText variant="subtitle">{t('evesense.brand')}</AppText>
            <AppText variant="caption" color={theme.textSecondary}>
              {AppConfig.VERSION}
            </AppText>
          </View>
          <AppText color={theme.textSecondary}>
            {t('evesense.settings.localData')}
          </AppText>
          <View style={styles.divider} />
          <AppText variant="caption" color={theme.textSecondary}>
            {t('evesense.settings.availability')}
          </AppText>
        </View>
      </View>
      {__DEV__ && (
        <AppButton
          title={t('evesense.baseShowcase')}
          variant="ghost"
          onPress={() => navigation.navigate('Home')}
        />
      )}
    </ScreenWrapper>
  );
};
