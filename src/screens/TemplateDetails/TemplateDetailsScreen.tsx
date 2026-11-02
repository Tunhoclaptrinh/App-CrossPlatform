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
} from '@/components';
import { BorderRadius } from '@/constants';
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
  const iconColor =
    template?.id === 'expense'
      ? '#2563EB'
      : template?.id === 'inventory'
      ? '#059669'
      : '#7C3AED';
  const badgeStyle =
    template?.id === 'expense'
      ? styles.flatIconBadgeExpense
      : template?.id === 'inventory'
      ? styles.flatIconBadgeInventory
      : styles.flatIconBadgeCalendar;

  return (
    <AppScreenLayout
      surface="theme"
      header={{
        title: template
          ? t(`evesense.templates.${template.id}.title`)
          : t('evesense.templateDetails'),
        subtitle: t('evesense.templateDetails'),
        showBack: true,
        backStyle: 'circle',
        backTitle: t('common.back'),
        onBack: navigation.goBack,
        rightAction: (
          <AppBadge
            label={t('evesense.officialTemplate')}
            variant="primary"
            size="sm"
            shape="pill"
          />
        ),
      }}
      footer={
        template && (
          <>
            <AppButton
              title={t('evesense.installTemplate')}
              testID="install-template"
              borderRadius={BorderRadius.pill}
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
            <View style={[styles.flatIconBadge, badgeStyle]}>
              <Icon size={22} color={iconColor} strokeWidth={2} />
            </View>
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
                size="sm"
                shape="pill"
              />
              <AppBadge
                label={t(
                  template.handler === 'gateway'
                    ? 'evesense.universalAutomation'
                    : 'evesense.deviceOnly',
                )}
                variant={template.handler === 'gateway' ? 'primary' : 'neutral'}
                size="sm"
                shape="pill"
              />
            </View>
          </View>
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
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
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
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
            {t('evesense.templateOfficialNotice')}
          </AppText>
        </>
      )}
    </AppScreenLayout>
  );
};
