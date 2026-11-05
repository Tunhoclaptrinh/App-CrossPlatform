import React, { useMemo, useState } from 'react';
import { View, ScrollView } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react-native';
import {
  AppBadge,
  AppCard,
  AppChip,
  AppScreenLayout,
  AppText,
  EmptyState,
} from '@/components';
import { BorderRadius } from '@/constants';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { templatePresentation } from './presentation';
import { useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import type { TemplateLibraryScreenProps } from '@/navigation/types';
import { createStyles } from './styles';
import { WorkflowCatalogPanel } from './components/WorkflowCatalogPanel/WorkflowCatalogPanel';

export const TemplateLibraryScreen: React.FC<TemplateLibraryScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const CATEGORY_CHIPS = useMemo(
    () => [
      { id: 'all', label: t('common.all', 'Tất cả') },
      { id: 'expense', label: 'Chi tiêu' },
      { id: 'inventory', label: 'Kiểm kê' },
      { id: 'calendar', label: 'Lịch hẹn' },
      { id: 'archive', label: t('evesense.archive.category') },
      { id: 'blueprints', label: t('evesense.workflowCatalog.category') },
    ],
    [t],
  );

  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) return EVE_SENSE_TEMPLATES;
    const q = searchQuery.toLowerCase().trim();
    return EVE_SENSE_TEMPLATES.filter(
      template =>
        t(`evesense.templates.${template.id}.title`)
          .toLowerCase()
          .includes(q) ||
        t(`evesense.templates.${template.id}.summary`)
          .toLowerCase()
          .includes(q),
    );
  }, [searchQuery, t]);

  const displayedTemplates = useMemo(() => {
    if (selectedCategory === 'blueprints') return [];
    if (selectedCategory === 'all') return filteredTemplates;
    return filteredTemplates.filter(
      tpl => templatePresentation(tpl.id).category === selectedCategory,
    );
  }, [filteredTemplates, selectedCategory]);

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentBottomInset}
      header={{
        title: t('evesense.templatesTitle'),
        subtitle: `${filteredTemplates.length} ${t(
          'evesense.templatesAvailable',
        )}`,
        searchable: true,
        isSearching,
        onSearchToggle: setIsSearching,
        searchValue: searchQuery,
        onSearchChange: setSearchQuery,
        searchPlaceholder: t('evesense.searchTemplates'),
      }}
    >
      {/* Category Filter Chips */}
      <ScrollView
        horizontal
        style={styles.categoryRail}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryChipsScroll}
      >
        {CATEGORY_CHIPS.map(chip => (
          <AppChip
            key={chip.id}
            label={chip.label}
            selected={selectedCategory === chip.id}
            size="sm"
            onPress={() => {
              haptics.selection();
              setSelectedCategory(chip.id);
            }}
          />
        ))}
      </ScrollView>

      <AppText color={theme.textSecondary}>
        {t('evesense.libraryIntro')}
      </AppText>
      {displayedTemplates.length === 0 &&
      selectedCategory !== 'blueprints' &&
      selectedCategory !== 'all' ? (
        <EmptyState
          size="sm"
          title={t('evesense.noTemplatesFound')}
          description={t('evesense.tryDifferentSearch')}
          actionText={t('evesense.clearSearch')}
          borderRadius={BorderRadius.pill}
          onActionPress={() => setSearchQuery('')}
        />
      ) : (
        displayedTemplates.map(template => {
          const { Icon, category } = templatePresentation(template.id);
          const iconColor = theme.primary;
          const badgeStyle =
            category === 'expense'
              ? styles.flatIconBadgeExpense
              : category === 'inventory'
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
                        template.defaults.archive
                          ? 'evesense.archive.templateBadge'
                          : template.handler === 'gateway'
                          ? 'evesense.automationReady'
                          : 'evesense.deviceOnly',
                      )}
                      variant={
                        template.handler === 'gateway' ? 'primary' : 'neutral'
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

      {(selectedCategory === 'all' || selectedCategory === 'blueprints') && (
        <WorkflowCatalogPanel query={searchQuery} />
      )}
    </AppScreenLayout>
  );
};
