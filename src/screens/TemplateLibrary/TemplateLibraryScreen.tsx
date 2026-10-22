import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Package, Receipt } from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  ScreenWrapper,
} from '@/components';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { Spacing } from '@/constants';
import { useThemeMode } from '@/hooks';
import type { TemplateLibraryScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const TemplateLibraryScreen: React.FC<TemplateLibraryScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.content}>
      <AppHeader
        title={t('evesense.templatesTitle')}
        showBack
        backTitle={t('common.back')}
        onBack={navigation.goBack}
      />
      <AppText color={theme.textSecondary}>
        {t('evesense.libraryIntro')}
      </AppText>
      {EVE_SENSE_TEMPLATES.map(template => {
        const Icon =
          template.id === 'expense'
            ? Receipt
            : template.id === 'inventory'
            ? Package
            : CalendarDays;
        return (
          <AppCard key={template.id} style={styles.card}>
            <View style={styles.icon}>
              <Icon color={theme.primary} size={Spacing.xl} />
            </View>
            <AppText variant="h3">
              {t(`evesense.templates.${template.id}.title`)}
            </AppText>
            <AppText>{t(`evesense.templates.${template.id}.summary`)}</AppText>
            <View style={styles.row}>
              <AppBadge
                label={t(
                  template.handler === 'gateway'
                    ? 'evesense.requiresConnection'
                    : 'evesense.deviceOnly',
                )}
                variant="neutral"
              />
              <AppBadge
                label={t('evesense.templateVersion', {
                  version: template.version,
                })}
                variant="info"
              />
            </View>
            <AppButton
              title={t('evesense.seeTemplate')}
              variant="tonal"
              testID={`view-template-${template.id}`}
              onPress={() =>
                navigation.navigate('TemplateDetails', {
                  templateId: template.id,
                })
              }
            />
          </AppCard>
        );
      })}
    </ScreenWrapper>
  );
};
