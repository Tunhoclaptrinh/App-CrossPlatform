import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  ScreenWrapper,
} from '@/components';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import type { TemplateDetailsScreenProps } from '@/navigation/types';
import { styles } from './styles';

export const TemplateDetailsScreen: React.FC<TemplateDetailsScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const template = getEveSenseTemplate(route.params.templateId);
  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.content}>
      <AppHeader
        title={t('evesense.templateDetails')}
        showBack
        backTitle={t('common.back')}
        onBack={navigation.goBack}
      />
      {!template ? (
        <AppText accessibilityRole="alert">{t('evesense.notFound')}</AppText>
      ) : (
        <>
          <AppText variant="h1">
            {t(`evesense.templates.${template.id}.title`)}
          </AppText>
          <AppBadge
            label={t('evesense.templateVersion', { version: template.version })}
            variant="info"
          />
          <AppText>{t(`evesense.templates.${template.id}.summary`)}</AppText>
          <AppCard style={styles.card}>
            <AppText variant="h3">{t('evesense.inputsTitle')}</AppText>
            {template.requiredInputs.map(input => (
              <AppText key={input}>{t(`evesense.inputs.${input}`)}</AppText>
            ))}
            {template.allowsNote && (
              <AppText>{t('evesense.optionalNote')}</AppText>
            )}
          </AppCard>
          {(['output', 'destination', 'requirements', 'costs'] as const).map(
            section => (
              <View key={section} style={styles.section}>
                <AppText variant="h3">
                  {t(`evesense.sections.${section}`)}
                </AppText>
                <AppText color={theme.textSecondary}>
                  {t(`evesense.templates.${template.id}.${section}`)}
                </AppText>
              </View>
            ),
          )}
          <AppCard style={styles.card}>
            <AppBadge
              label={t('evesense.configurationOnly')}
              variant="warning"
            />
            <AppText>{t(`evesense.templates.${template.id}.pending`)}</AppText>
          </AppCard>
          <AppButton
            title={t('evesense.installTemplate')}
            testID="install-template"
            disabled={hydration !== 'ready'}
            onPress={() =>
              navigation.navigate('QuickTaskEditor', {
                templateId: template.id,
              })
            }
          />
        </>
      )}
    </ScreenWrapper>
  );
};
