import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Plus, Camera, FileText, MessageSquare } from 'lucide-react-native';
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
import { templatePresentation } from '../TemplateLibrary/presentation';

export const TemplateDetailsScreen: React.FC<TemplateDetailsScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const template = getEveSenseTemplate(route.params.templateId);
  const { Icon, category } = templatePresentation(template?.id ?? 'expense');
  const iconColor = theme.primary;
  const badgeStyle =
    category === 'expense'
      ? styles.flatIconBadgeExpense
      : category === 'inventory'
      ? styles.flatIconBadgeInventory
      : styles.flatIconBadgeCalendar;

  return (
    <AppScreenLayout
      surface="theme"
      header={{
        title: t('evesense.templateDetails', 'Chi tiết mẫu'),
        subtitle: template
          ? t(`evesense.templates.${template.id}.title`)
          : undefined,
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
          <AppButton
            title={t('evesense.installTemplate')}
            testID="install-template"
            borderRadius={BorderRadius.pill}
            disabled={hydration !== 'ready'}
            leftIcon={<Plus size={18} color="#FFFFFF" strokeWidth={2.5} />}
            textStyle={styles.installTemplateBtnText}
            onPress={() =>
              navigation.navigate('QuickTaskEditor', {
                templateId: template.id,
              })
            }
          />
        )
      }
    >
      {!template ? (
        <AppText accessibilityRole="alert">{t('evesense.notFound')}</AppText>
      ) : (
        <>
          <View style={styles.templateHeroCard}>
            <View style={styles.templateHeroTopRow}>
              <View style={[styles.flatIconBadge, badgeStyle, styles.templateHeroIcon]}>
                <Icon size={24} color={iconColor} strokeWidth={2.2} />
              </View>
              <View style={styles.templateHeroTextCol}>
                <AppText variant="h2" style={styles.templateHeroTitle}>
                  {t(`evesense.templates.${template.id}.title`)}
                </AppText>
                <View style={styles.templateHeroBadges}>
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
            </View>
            <AppText color={theme.textSecondary} style={styles.templateHeroSummary}>
              {t(`evesense.templates.${template.id}.summary`)}
            </AppText>
          </View>
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
            <AppText variant="subtitle">{t('evesense.inputsTitle')}</AppText>
            {template.requiredInputs.map(input => (
              <View key={input} style={styles.inputItemRow}>
                <View style={styles.inputItemIconWrap}>
                  {input === 'file' ? <FileText size={15} color={theme.primary} strokeWidth={2.2} />
                    : input === 'conversation' ? <MessageSquare size={15} color={theme.primary} strokeWidth={2.2} />
                    : <Camera size={15} color={theme.primary} strokeWidth={2.2} />}
                </View>
                <AppText color={theme.text} style={styles.inputItemText}>
                  {t(`evesense.inputs.${input}`)}
                </AppText>
                <AppBadge
                  label={t('common.required', 'Bắt buộc')}
                  variant="neutral"
                  size="sm"
                  shape="pill"
                />
              </View>
            ))}
            {template.allowsNote && (
              <View style={styles.inputItemRow}>
                <View style={styles.inputItemIconWrap}>
                  <FileText size={15} color={theme.textSecondary} strokeWidth={2.2} />
                </View>
                <AppText color={theme.textSecondary} style={styles.inputItemText}>
                  {t('evesense.optionalNote')}
                </AppText>
                <AppBadge
                  label={t('common.optional', 'Tùy chọn')}
                  variant="neutral"
                  size="sm"
                  shape="pill"
                />
              </View>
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
