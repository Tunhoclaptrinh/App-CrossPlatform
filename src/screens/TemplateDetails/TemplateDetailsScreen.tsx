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
import {
  CATEGORY_COLORS,
  templatePresentation,
} from '../TemplateLibrary/presentation';
import { FadeInView, StatHero, tint } from '@/screens/EveSenseShared';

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
  const heroColor = CATEGORY_COLORS[category] ?? theme.primary;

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
          <FadeInView>
            <StatHero
              title={t(`evesense.templates.${template.id}.title`)}
              subtitle={t(`evesense.templates.${template.id}.summary`)}
              icon={Icon}
              colors={[heroColor, tint(heroColor, -0.45)]}
              stats={[
                {
                  value: `v${template.version}`,
                  label: t('evesense.details.statVersion'),
                },
                {
                  value: template.requiredInputs.length,
                  label: t('evesense.details.statInputs'),
                },
                {
                  value: t(
                    template.handler === 'gateway'
                      ? 'evesense.details.modeAuto'
                      : 'evesense.details.modeDevice',
                  ),
                  label: t('evesense.details.statMode'),
                },
              ]}
            />
          </FadeInView>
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
