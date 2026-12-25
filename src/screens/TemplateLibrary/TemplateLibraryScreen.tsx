import React, { useEffect, useMemo, useState } from 'react';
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
import { InUseTasks } from './components/InUseTasks';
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


/** Chip id of the user's own tasks, shown first in the category rail. */
const MINE = 'mine';

export const TemplateLibraryScreen: React.FC<TemplateLibraryScreenProps> = ({
  navigation,
}) => {
  const tabBarIndicatorInsets = useTabBarIndicatorInsets();
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const quickTasks = useAppStore(state => state.quickTasks);
  // The tab opens on the user's own tasks once there are any; the library is one chip away.
  const [selectedCategory, setSelectedCategory] = useState<string>(() =>
    useAppStore.getState().quickTasks.length > 0 ? MINE : 'all',
  );
  const hasTasks = quickTasks.length > 0;
  useEffect(() => {
    if (!hasTasks && selectedCategory === MINE) setSelectedCategory('all');
  }, [hasTasks, selectedCategory]);
  const showMine = selectedCategory === MINE;
  const usageByTemplate = useMemo(() => {
    const counts = new Map<string, number>();
    quickTasks.forEach(task => counts.set(task.templateId, (counts.get(task.templateId) ?? 0) + 1));
    return counts;
  }, [quickTasks]);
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
      ...(hasTasks ? [{ id: MINE, label: t('evesense.inUse.title', { count: quickTasks.length }) }] : []),
      { id: 'all', label: t('evesense.categories.all') },
      { id: 'expense', label: t('evesense.categories.expense') },
      { id: 'inventory', label: t('evesense.categories.inventory') },
      { id: 'calendar', label: t('evesense.categories.calendar') },
      { id: 'work', label: t('evesense.categories.work') },
      { id: 'field', label: t('evesense.categories.field') },
      { id: 'docs', label: t('evesense.categories.docs') },
      { id: 'archive', label: t('evesense.archive.category') },
    ],
    [t, hasTasks, quickTasks.length],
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

      {showMine && (
        <InUseTasks
          query={searchQuery}
          onEdit={task =>
            navigation.navigate('QuickTaskEditor', { templateId: task.templateId, taskId: task.id })
          }
          onClear={() => setSearchQuery('')}
          onAdd={() => setSelectedCategory('all')}
        />
      )}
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
      {showMine ? null : displayedTemplates.length === 0 ? (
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
          const used = usageByTemplate.get(template.id) ?? 0;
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
              usage={used ? t('evesense.inUse.title', { count: used }) : undefined}
              onUsagePress={() => setSelectedCategory(MINE)}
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
