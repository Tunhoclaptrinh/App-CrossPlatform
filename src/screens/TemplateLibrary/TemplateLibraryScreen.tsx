import React, { useMemo, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { LayoutGrid } from 'lucide-react-native';
import {
  AppText,
  AppScreenLayout,
  EmptyState,
  AppScrollView,
} from '@/components';
import { BorderRadius, HitSlop } from '@/constants';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { CATEGORY_COLORS, templatePresentation } from './presentation';
import { TemplateTile } from './components/TemplateTile';
import { WorkflowTemplates } from './components/WorkflowTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import {
  SoftIcon,
  useTabBarIndicatorInsets,
} from '@/screens/EveSenseShared';
import { matchesSettings } from '@/screens/EveSenseSettings/settingsSearch';
import { SceneBanner } from '@/screens/EveSenseShared/appearance';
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
    return template.id;
  }, [quickTasks]);

  const CATEGORY_CHIPS = useMemo(
    () => [
      { id: 'all', label: t('evesense.categories.all') },
      { id: 'expense', label: t('evesense.categories.expense') },
      { id: 'inventory', label: t('evesense.categories.inventory') },
      { id: 'calendar', label: t('evesense.categories.calendar') },
      { id: 'work', label: t('evesense.categories.work') },
      { id: 'field', label: t('evesense.categories.field') },
      { id: 'docs', label: t('evesense.categories.docs') },
      { id: 'archive', label: t('evesense.archive.category') },
    ],
    [t],
  );

  const filteredTemplates = useMemo(() => {
    // Accent-insensitive, like the other searches: "hoa don" finds "Hóa đơn".
    return EVE_SENSE_TEMPLATES.filter(template =>
      matchesSettings(
        searchQuery,
        t(`evesense.templates.${template.id}.title`),
        t(`evesense.templates.${template.id}.summary`),
      ),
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
      indicatorInsets={tabBarIndicatorInsets}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={[styles.content, styles.contentBottomInset]}
      header={{
        title: t('evesense.templatesTitle'),
        subtitle: `${filteredTemplates.length} ${t(
          'evesense.templatesAvailable',
        )}`,
        leftAction: <SoftIcon icon={LayoutGrid} />,
        leftContainerStyle: styles.headerLeft,
        searchable: true,
        isSearching,
        onSearchToggle: setIsSearching,
        searchValue: searchQuery,
        onSearchChange: setSearchQuery,
        searchPlaceholder: t('evesense.searchTemplates'),
      }}
    >
      {/* Plain, horizontally scrollable categories match Activity filters. */}
      <AppScrollView
        horizontal
        indicatorVisible={false}
        removeClippedSubviews={false}
        style={styles.categoryRail}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryChipsScroll}
      >
        {CATEGORY_CHIPS.map(chip => (
          <TouchableOpacity
            key={chip.id}
            testID={`library-filter-${chip.id}`}
            accessibilityRole="button"
            accessibilityLabel={chip.label}
            accessibilityState={{ selected: selectedCategory === chip.id }}
            hitSlop={HitSlop.xs}
            style={[styles.filter, selectedCategory === chip.id && styles.activeFilter]}
            onPress={() => {
              haptics.selection();
              setSelectedCategory(chip.id);
            }}
          >
            <AppText style={[styles.filterText, selectedCategory === chip.id && styles.activeFilterText]}>
              {chip.label}
            </AppText>
          </TouchableOpacity>
        ))}
      </AppScrollView>

      {selectedCategory === 'all' && !searchQuery.trim() && <WorkflowTemplates />}
      {selectedCategory === 'all' && !searchQuery.trim() && (
        <SceneBanner
          testID="featured-template"
          eyebrow={t('evesense.libraryFeatured')}
          title={t(`evesense.templates.${featured}.title`)}
          subtitle={t(`evesense.templates.${featured}.summary`)}
          link={t('evesense.seeTemplate')}
          onPress={() => navigation.navigate('TemplateDetails', { templateId: featured })}
        />
      )}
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
              badge={template.handler === 'gateway' ? undefined : t('evesense.deviceOnly')}
              icon={Icon}
              color={CATEGORY_COLORS[category]}
              input={template.requiredInputs[0]}
              onDevice={template.handler !== 'gateway'}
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
