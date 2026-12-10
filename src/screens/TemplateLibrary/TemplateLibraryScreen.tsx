import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppChip,
  AppScreenLayout,
  AppText,
  EmptyState,
  AppScrollView,
} from '@/components';
import { BorderRadius } from '@/constants';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { CATEGORY_COLORS, templatePresentation } from './presentation';
import { FeaturedTemplateCard, TemplateTile } from './components/TemplateTile';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import { useTabBarIndicatorInsets } from '@/screens/EveSenseShared';
import type { TemplateLibraryScreenProps } from '@/navigation/types';
import { createStyles } from './styles';


export const TemplateLibraryScreen: React.FC<TemplateLibraryScreenProps> = ({
  navigation,
}) => {
  const tabBarIndicatorInsets = useTabBarIndicatorInsets();
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const quickTasks = useAppStore(state => state.quickTasks);
  // "Suggested for you" = the first template the user has not set up yet,
  // so the card adds something instead of repeating the first grid tile.
  const featured = useMemo(() => {
    const installed = new Set(quickTasks.map(task => task.templateId));
    const template =
      EVE_SENSE_TEMPLATES.find(item => !installed.has(item.id)) ??
      EVE_SENSE_TEMPLATES[0];
    const { Icon, category } = templatePresentation(template.id);
    return { id: template.id, Icon, color: CATEGORY_COLORS[category] };
  }, [quickTasks]);

  const CATEGORY_CHIPS = useMemo(
    () => [
      { id: 'all', label: t('common.all', 'Tất cả') },
      { id: 'expense', label: 'Chi tiêu' },
      { id: 'inventory', label: 'Kiểm kê' },
      { id: 'calendar', label: 'Lịch hẹn' },
      { id: 'archive', label: t('evesense.archive.category') },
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
    if (selectedCategory === 'all') return filteredTemplates;
    return filteredTemplates.filter(
      tpl => templatePresentation(tpl.id).category === selectedCategory,
    );
  }, [filteredTemplates, selectedCategory]);

  return (
    <AppScreenLayout
      floatingHeader
      indicatorInsets={tabBarIndicatorInsets}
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
      <AppScrollView
        horizontal
        indicatorVisible={false}
        removeClippedSubviews={false}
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
      </AppScrollView>

      {selectedCategory === 'all' && !searchQuery.trim() && (
        <FeaturedTemplateCard
          eyebrow={t('evesense.libraryFeatured')}
          title={t(`evesense.templates.${featured.id}.title`)}
          summary={t(`evesense.templates.${featured.id}.summary`)}
          action={t('evesense.seeTemplate')}
          icon={featured.Icon}
          color={featured.color}
          onPress={() =>
            navigation.navigate('TemplateDetails', { templateId: featured.id })
          }
        />
      )}
      <AppText style={styles.libraryIntroText} color={theme.textSecondary}>
        {t('evesense.libraryIntro')}
      </AppText>
      {displayedTemplates.length === 0 ? (
        <EmptyState
          size="sm"
          title={t('evesense.noTemplatesFound')}
          description={t('evesense.tryDifferentSearch')}
          actionText={t('evesense.clearSearch')}
          borderRadius={BorderRadius.pill}
          onActionPress={() => {
            setSearchQuery('');
            setSelectedCategory('all');
          }}
        />
      ) : (
        <View style={styles.templateGrid}>
        {displayedTemplates.map(template => {
          const { Icon, category } = templatePresentation(template.id);
          return (
            <TemplateTile
              key={template.id}
              testID={`view-template-${template.id}`}
              accessibilityLabel={t('evesense.viewNamedTemplate', {
                name: t(`evesense.templates.${template.id}.title`),
              })}
              title={t(`evesense.templates.${template.id}.title`)}
              summary={t(`evesense.templates.${template.id}.summary`)}
              badge={t(
                template.handler === 'gateway'
                  ? 'evesense.automationReady'
                  : 'evesense.deviceOnly',
              )}
              icon={Icon}
              color={CATEGORY_COLORS[category]}
              onPress={() =>
                navigation.navigate('TemplateDetails', {
                  templateId: template.id,
                })
              }
            />
          );
        })}
        </View>
      )}
    </AppScreenLayout>
  );
};
