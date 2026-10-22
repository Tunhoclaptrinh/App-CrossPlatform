import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Package, Receipt } from 'lucide-react-native';
import { AppCard, AppListItem, AppScreenLayout, AppText } from '@/components';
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
    <AppScreenLayout
      surface="solid"
      bottomInset={false}
      header={{ title: t('evesense.templatesTitle') }}
    >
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
          <AppCard
            key={template.id}
            surface="solid"
            variant="outlined"
            shadow="none"
            padding="none"
          >
            <AppListItem
              title={t(`evesense.templates.${template.id}.title`)}
              numberOfLinesTitle={2}
              leading={<Icon size={Spacing.xl} color={theme.primary} />}
              iconBox
              iconBg={theme.primaryLight}
              iconColor={theme.primaryLight}
              subtitle={
                <View style={styles.section}>
                  <AppText color={theme.textSecondary}>
                    {t(`evesense.templates.${template.id}.summary`)}
                  </AppText>
                  <AppText variant="caption" color={theme.primary}>
                    {t(
                      template.handler === 'gateway'
                        ? 'evesense.requiresConnection'
                        : 'evesense.deviceOnly',
                    )}
                  </AppText>
                </View>
              }
              accessibilityLabel={t('evesense.viewNamedTemplate', {
                name: t(`evesense.templates.${template.id}.title`),
              })}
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
    </AppScreenLayout>
  );
};
