import React from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  ChevronRight,
  Package,
  Receipt,
} from 'lucide-react-native';
import { AppHeader, AppText, ScreenWrapper } from '@/components';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { Colors, Spacing } from '@/constants';
import { useThemeMode } from '@/hooks';
import type { TemplateLibraryScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const TemplateLibraryScreen: React.FC<TemplateLibraryScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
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
          title={t('evesense.templatesTitle')}
          titleAlign="left"
          variant="standard"
          backgroundColor={Colors[isDark ? 'dark' : 'light'].card}
        />
      }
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
          <Pressable
            key={template.id}
            style={styles.card}
            accessibilityRole="button"
            accessibilityLabel={t('evesense.viewNamedTemplate', {
              name: t(`evesense.templates.${template.id}.title`),
            })}
            testID={`view-template-${template.id}`}
            onPress={() =>
              navigation.navigate('TemplateDetails', {
                templateId: template.id,
              })
            }
          >
            <View style={styles.spread}>
              <View style={styles.icon}>
                <Icon color={theme.primary} size={Spacing.xl} />
              </View>
              <ChevronRight color={theme.textTertiary} size={Spacing.lg} />
            </View>
            <View style={styles.grow}>
              <AppText variant="h4">
                {t(`evesense.templates.${template.id}.title`)}
              </AppText>
              <AppText color={theme.textSecondary}>
                {t(`evesense.templates.${template.id}.summary`)}
              </AppText>
            </View>
            <AppText variant="caption" color={theme.primary}>
              {t(
                template.handler === 'gateway'
                  ? 'evesense.requiresConnection'
                  : 'evesense.deviceOnly',
              )}
            </AppText>
          </Pressable>
        );
      })}
    </ScreenWrapper>
  );
};
