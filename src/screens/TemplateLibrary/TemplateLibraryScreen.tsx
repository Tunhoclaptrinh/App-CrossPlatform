import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { CalendarDays, ChevronRight, Package, Receipt } from 'lucide-react-native';
import {
  AppBadge,
  AppCard,
  AppScreenLayout,
  AppText,
  EmptyState,
} from '@/components';
import { BorderRadius } from '@/constants';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { useThemeMode } from '@/hooks';
import type { TemplateLibraryScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const TemplateLibraryScreen: React.FC<TemplateLibraryScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) return EVE_SENSE_TEMPLATES;
    const q = searchQuery.toLowerCase().trim();
    return EVE_SENSE_TEMPLATES.filter(
      template =>
        t(`evesense.templates.${template.id}.title`).toLowerCase().includes(q) ||
        t(`evesense.templates.${template.id}.summary`).toLowerCase().includes(q),
    );
  }, [searchQuery, t]);

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentBottomInset}
      header={{
        title: t('evesense.templatesTitle'),
        subtitle: `${filteredTemplates.length} ${t('evesense.templatesAvailable')}`,
        searchable: true,
        isSearching,
        onSearchToggle: setIsSearching,
        searchValue: searchQuery,
        onSearchChange: setSearchQuery,
        searchPlaceholder: t('evesense.searchTemplates'),
      }}
    >
      <AppText color={theme.textSecondary}>
        {t('evesense.libraryIntro')}
      </AppText>
      {filteredTemplates.length === 0 ? (
        <EmptyState
          size="sm"
          title={t('evesense.noTemplatesFound')}
          description={t('evesense.tryDifferentSearch')}
          actionText={t('evesense.clearSearch')}
          borderRadius={BorderRadius.pill}
          onActionPress={() => setSearchQuery('')}
        />
      ) : (
        filteredTemplates.map(template => {
          const Icon =
            template.id === 'expense'
              ? Receipt
              : template.id === 'inventory'
              ? Package
              : CalendarDays;
          const iconColor =
            template.id === 'expense'
              ? '#2563EB'
              : template.id === 'inventory'
              ? '#059669'
              : '#7C3AED';
          const badgeStyle =
            template.id === 'expense'
              ? styles.flatIconBadgeExpense
              : template.id === 'inventory'
              ? styles.flatIconBadgeInventory
              : styles.flatIconBadgeCalendar;
          return (
            <AppCard
              key={template.id}
              surface="theme"
              variant="glass"
              shadow="sm"
              padding="base"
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
              <View style={styles.templateCardRow}>
                <View style={[styles.flatIconBadge, badgeStyle]}>
                  <Icon size={20} color={iconColor} strokeWidth={2} />
                </View>
                <View style={styles.templateCardContent}>
                  <AppText style={styles.templateCardTitle} numberOfLines={2}>
                    {t(`evesense.templates.${template.id}.title`)}
                  </AppText>
                  <AppText
                    style={styles.templateCardSummary}
                    color={theme.textSecondary}
                    numberOfLines={2}
                  >
                    {t(`evesense.templates.${template.id}.summary`)}
                  </AppText>
                  <View style={styles.badgeRow}>
                    <AppBadge
                      label={t(
                        template.handler === 'gateway'
                          ? 'evesense.automationReady'
                          : 'evesense.deviceOnly',
                      )}
                      variant={
                        template.handler === 'gateway'
                          ? 'primary'
                          : 'neutral'
                      }
                      size="sm"
                      shape="pill"
                    />
                  </View>
                </View>
                <ChevronRight
                  size={18}
                  color={theme.textSecondary}
                  opacity={0.5}
                />
              </View>
            </AppCard>
          );
        })
      )}
    </AppScreenLayout>
  );
};
