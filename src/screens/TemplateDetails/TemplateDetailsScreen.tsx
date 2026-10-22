import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Package, Receipt } from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppHeader,
  AppText,
  ScreenWrapper,
} from '@/components';
import { Colors, Spacing } from '@/constants';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import type { TemplateDetailsScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const TemplateDetailsScreen: React.FC<TemplateDetailsScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = createStyles(theme, isDark);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const template = getEveSenseTemplate(route.params.templateId);
  const Icon =
    template?.id === 'expense'
      ? Receipt
      : template?.id === 'inventory'
      ? Package
      : CalendarDays;
  return (
    <ScreenWrapper
      scrollable
      disableMeshBackground
      backgroundColor={Colors[isDark ? 'dark' : 'light'].background}
      edges={['left', 'right', 'bottom']}
      contentContainerStyle={styles.content}
      header={
        <AppHeader
          title={t('evesense.templateDetails')}
          titleAlign="left"
          variant="standard"
          backgroundColor={Colors[isDark ? 'dark' : 'light'].card}
          showBack
          backTitle={t('common.back')}
          onBack={navigation.goBack}
        />
      }
      footer={
        template && (
          <View style={styles.footer}>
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
          </View>
        )
      }
    >
      {!template ? (
        <AppText accessibilityRole="alert">{t('evesense.notFound')}</AppText>
      ) : (
        <>
          <View style={styles.section}>
            <View style={styles.icon}>
              <Icon color={theme.primary} size={Spacing.xl} />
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
              />
              <AppBadge
                label={t('evesense.configurationOnly')}
                variant="warning"
              />
            </View>
          </View>
          <View style={styles.card}>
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
          </View>
          <View style={styles.card}>
            {(['output', 'destination', 'requirements', 'costs'] as const).map(
              (section, index) => (
                <React.Fragment key={section}>
                  {index > 0 && <View style={styles.divider} />}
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
          </View>
          <AppText variant="caption" color={theme.textSecondary}>
            {t(`evesense.templates.${template.id}.pending`)}
          </AppText>
        </>
      )}
    </ScreenWrapper>
  );
};
