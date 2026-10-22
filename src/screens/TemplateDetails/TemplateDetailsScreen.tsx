import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Package, Receipt } from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppText,
  AppScreenLayout,
  AppCard,
  AppDivider,
  CupertinoIconTile,
} from '@/components';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import type { TemplateDetailsScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const TemplateDetailsScreen: React.FC<TemplateDetailsScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const template = getEveSenseTemplate(route.params.templateId);
  const Icon =
    template?.id === 'expense'
      ? Receipt
      : template?.id === 'inventory'
      ? Package
      : CalendarDays;
  return (
    <AppScreenLayout
      surface="solid"
      header={{
        title: t('evesense.templateDetails'),
        showBack: true,
        backTitle: t('common.back'),
        onBack: navigation.goBack,
      }}
      footer={
        template && (
          <>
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
        )
      }
    >
      {!template ? (
        <AppText accessibilityRole="alert">{t('evesense.notFound')}</AppText>
      ) : (
        <>
          <View style={styles.section}>
            <CupertinoIconTile
              icon={Icon}
              size="md"
              baseColor={theme.primary}
            />
            <AppText variant="h2">
              {t(`evesense.templates.${template.id}.title`)}
            </AppText>
            <AppText color={theme.textSecondary}>
              {t(`evesense.templates.${template.id}.summary`)}
            </AppText>
            <View style={styles.row}>
              <AppBadge
                label={t('evesense.templateVersion', {
                  version: template.version,
                })}
                variant="neutral"
              />
              <AppBadge
                label={t('evesense.configurationOnly')}
                variant="warning"
              />
            </View>
          </View>
          <AppCard surface="solid" variant="outlined" shadow="none" gap="md">
            <AppText variant="subtitle">{t('evesense.inputsTitle')}</AppText>
            {template.requiredInputs.map(input => (
              <AppText key={input} color={theme.textSecondary}>
                {t(`evesense.inputs.${input}`)}
              </AppText>
            ))}
            {template.allowsNote && (
              <AppText color={theme.textSecondary}>
                {t('evesense.optionalNote')}
              </AppText>
            )}
          </AppCard>
          <AppCard surface="solid" variant="outlined" shadow="none" gap="md">
            {(['output', 'destination', 'requirements', 'costs'] as const).map(
              (section, index) => (
                <React.Fragment key={section}>
                  {index > 0 && <AppDivider />}
                  <View style={styles.section}>
                    <AppText variant="subtitle">
                      {t(`evesense.sections.${section}`)}
                    </AppText>
                    <AppText color={theme.textSecondary}>
                      {t(`evesense.templates.${template.id}.${section}`)}
                    </AppText>
                  </View>
                </React.Fragment>
              ),
            )}
          </AppCard>
          <AppText variant="caption" color={theme.textSecondary}>
            {t(`evesense.templates.${template.id}.pending`)}
          </AppText>
        </>
      )}
    </AppScreenLayout>
  );
};
