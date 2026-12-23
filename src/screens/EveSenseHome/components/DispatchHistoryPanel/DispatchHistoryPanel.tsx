import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  History,
  Info,
  RefreshCw,
  Search,
  Trash2,
  X,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import {
  AppInput,
  AppScrollView,
  AppText,
  ConfirmDialog,
} from '@/components';
import { BorderRadius, Colors, HitSlop } from '@/constants';
import { useThemeMode } from '@/hooks';
import { haptics, readableAccentColor } from '@/utils';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { createStyles } from './styles';
import { DispatchHistoryRow } from './DispatchHistoryRow';
import { HistoryIconButton } from './HistoryIconButton';
import { groupHistoryByDay, newestHistoryFirst } from './historyDates';
import {
  HISTORY_FILTERS,
  HISTORY_PAGE_SIZE,
  HISTORY_PREVIEW_SIZE,
  matchesHistoryFilter,
  matchesHistoryQuery,
} from './historyFilters';
import type { DispatchHistoryPanelProps, HistoryFilter } from './types';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { localeTag } from '@/utils/localeTag';

export function DispatchHistoryPanel({
  refreshKey,
  query: headerQuery,
  onClearQuery,
  hideHeader = false,
  emptyIllustration,
}: DispatchHistoryPanelProps) {
  const { t, i18n } = useTranslation();
  const { theme, isDark, fontScale } = useThemeMode();
  const window = useWindowDimensions();
  const stackHeader =
    window.fontScale > 1.1 || fontScale === 'large' || window.width < 360;
  const styles = useMemo(
    () => createStyles(theme, isDark, stackHeader),
    [theme, isDark, stackHeader],
  );
  const accentColor = readableAccentColor(theme);
  const [entries, setEntries] = useState<DispatchHistoryEntry[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ownQuery, setQuery] = useState('');
  const headerSearch = headerQuery !== undefined;
  const query = headerQuery ?? ownQuery;
  const [searchVisible, setSearchVisible] = useState(false);
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [limit, setLimit] = useState(HISTORY_PREVIEW_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const filtersRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let active = true;
    setLoading(true);
    dispatchHistory
      .read()
      .then(value => {
        if (active) {
          setEntries(value);
          setSelectedId(current =>
            value.some(entry => entry.eventId === current) ? current : null,
          );
          setError(false);
        }
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [focused, refreshKey, retryKey]);

  const destinationLabel = (entry: DispatchHistoryEntry) =>
    entry.destination === 'device'
      ? t('evesense.router.localDestination')
      : entry.destination;
  const orderedEntries = useMemo(() => newestHistoryFirst(entries), [entries]);
  const results = orderedEntries.filter(
    entry =>
      matchesHistoryFilter(entry, filter) &&
      matchesHistoryQuery(
        entry,
        query,
        `${destinationLabel(entry)} ${t(
          `evesense.delivery.states.${entry.processingState}`,
        )} ${t(`evesense.delivery.shortStates.${entry.processingState}`)}`,
      ),
  );
  const resetSelection = () => {
    setLimit(HISTORY_PREVIEW_SIZE);
    setSelectedId(null);
  };
  // A new header search starts again from the first page.
  useEffect(() => {
    setLimit(HISTORY_PREVIEW_SIZE);
    setSelectedId(null);
  }, [headerQuery]);
  const resetFilters = () => {
    setQuery('');
    onClearQuery?.();
    setSearchVisible(false);
    setFilter('all');
    filtersRef.current?.scrollTo({ x: 0, animated: false });
    resetSelection();
  };
  const locale = localeTag(i18n.resolvedLanguage);
  const groups = groupHistoryByDay(results.slice(0, limit), locale, {
    today: t('evesense.delivery.today'),
    yesterday: t('evesense.delivery.yesterday'),
  });

  return (
    // No outer card: each record is already a tile, so a frame would only nest boxes.
    <View style={styles.panel} testID="dispatch-history">
      {!hideHeader && <View style={styles.header}>
        <View style={styles.heading}>
          <View style={styles.headingText}>
            <View style={styles.titleRow}>
              <AppText
                variant="subtitle"
                style={styles.title}
                accessibilityRole="header"
              >
                {t('evesense.delivery.title')}
              </AppText>
              {entries.length > 0 && (
                <AppText variant="caption" style={styles.total}>
                  {entries.length}
                </AppText>
              )}
            </View>
          </View>
        </View>
        <View style={styles.headerActions}>
          {entries.length > 0 && !headerSearch && (
            <HistoryIconButton
              testID="history-toggle-search"
              accessibilityLabel={t(
                searchVisible
                  ? 'evesense.delivery.closeSearch'
                  : 'evesense.delivery.searchLabel',
              )}
              accessibilityState={{ expanded: searchVisible }}
              style={styles.iconButton}
              icon={searchVisible ? X : Search}
              color={searchVisible ? accentColor : theme.textSecondary}
              onPress={() => {
                if (searchVisible) {
                  setQuery('');
                  resetSelection();
                }
                setSearchVisible(value => !value);
              }}
            />
          )}
          {entries.length > 0 && (
            <HistoryIconButton
              testID="history-clear"
              accessibilityLabel={t('evesense.delivery.clearHistory')}
              style={styles.iconButton}
              disabled={loading}
              icon={Trash2}
              color={theme.textSecondary}
              onPress={() => setConfirmClear(true)}
            />
          )}
          <HistoryIconButton
            testID="history-refresh"
            accessibilityLabel={t('evesense.delivery.retryRead')}
            style={styles.iconButton}
            disabled={loading}
            icon={RefreshCw}
            color={theme.textSecondary}
            onPress={() => setRetryKey(value => value + 1)}
          />
        </View>
      </View>}
      {loading && (
        <AppText accessibilityLiveRegion="polite" variant="caption">
          {t('evesense.delivery.loading')}
        </AppText>
      )}
      {error && (
        <View style={styles.errorNotice}>
          <AppText accessibilityRole="alert" style={styles.errorText}>
            {t('evesense.delivery.readError')}
          </AppText>
          <TextLinkButton
            title={t('evesense.delivery.retryRead')}
            icon={RefreshCw}
            disabled={loading}
            onPress={() => setRetryKey(value => value + 1)}
          />
        </View>
      )}
      {entries.length === 0 ? (
        !loading &&
        !error && (
          <View style={styles.empty}>
            {emptyIllustration ?? (
              <View style={styles.emptyIcon}>
                <History size={26} color={accentColor} />
              </View>
            )}
            <AppText>{t('evesense.delivery.empty')}</AppText>
            <AppText variant="caption" color={theme.textSecondary}>
              {t('evesense.delivery.emptyHint')}
            </AppText>
          </View>
        )
      ) : (
        <>
          {searchVisible && !headerSearch && (
            <AppInput
              testID="history-search"
              accessibilityLabel={t('evesense.delivery.searchLabel')}
              placeholder={t('evesense.delivery.searchPlaceholder')}
              value={query}
              autoFocus
              size="md"
              returnKeyType="search"
              variant="filled"
              shadow="none"
              borderRadius={BorderRadius.md}
              borderWidth={0}
              backgroundColor={
                isDark ? theme.surfaceSubtle : Colors.light.background
              }
              containerStyle={styles.searchContainer}
              autoCorrect={false}
              autoCapitalize="none"
              leftIcon={<Search size={18} color={theme.textSecondary} />}
              onChangeText={value => {
                setQuery(value);
                resetSelection();
              }}
              rightIcon={
                query ? (
                  <HistoryIconButton
                    testID="history-clear-search"
                    accessibilityLabel={t('evesense.delivery.clearSearch')}
                    style={styles.iconButton}
                    icon={X}
                    size={16}
                    color={theme.textSecondary}
                    onPress={() => {
                      setQuery('');
                      resetSelection();
                    }}
                  />
                ) : undefined
              }
            />
          )}
          <AppScrollView
            ref={filtersRef}
            horizontal
            indicatorVisible={false}
            removeClippedSubviews={false}
            showsHorizontalScrollIndicator={false}
            style={styles.filterRail}
            contentContainerStyle={styles.filters}
          >
            {HISTORY_FILTERS.map(value => (
              <TouchableOpacity
                key={value}
                testID={`history-filter-${value}`}
                style={[styles.filter, filter === value && styles.activeFilter]}
                hitSlop={HitSlop.xs}
                accessibilityRole="button"
                accessibilityState={{ selected: filter === value }}
                onPress={() => {
                  haptics.light();
                  setFilter(value);
                  resetSelection();
                }}
              >
                <AppText style={[styles.filterText, filter === value && styles.activeFilterText]}>
                  {t(`evesense.delivery.filters.${value}`, {
                    count: entries.filter(entry => matchesHistoryFilter(entry, value)).length,
                  })}
                </AppText>
              </TouchableOpacity>
            ))}
          </AppScrollView>
          {/* Only while narrowing: otherwise the tab badge and "show more" say it. */}
          {(query.trim() !== '' || filter !== 'all') && (
            <AppText
              testID="history-result-count"
              variant="caption"
              color={theme.textSecondary}
              accessibilityLiveRegion="polite"
            >
              {t('evesense.delivery.resultCount', {
                shown: Math.min(limit, results.length),
                count: results.length,
                total: entries.length,
              })}
            </AppText>
          )}
          {results.length === 0 && (
            <View style={styles.empty}>
              <AppText>{t('evesense.delivery.noResults')}</AppText>
              <TextLinkButton
                testID="history-reset-filters"
                title={t('evesense.delivery.resetFilters')}
                onPress={resetFilters}
              />
            </View>
          )}
          {groups.map(group => (
            <View
              key={group.key}
              style={styles.dayGroup}
              testID={`history-day-${group.key}`}
            >
              <AppText
                variant="caption"
                style={styles.dayTitle}
                accessibilityRole="header"
              >
                {group.title}
              </AppText>
              <View style={styles.entries}>
                {group.entries.map((entry, index) => (
                  <DispatchHistoryRow
                    key={entry.eventId}
                    entry={entry}
                    expanded={selectedId === entry.eventId}
                    divided={index < group.entries.length - 1}
                    onToggle={() =>
                      setSelectedId(current =>
                        current === entry.eventId ? null : entry.eventId,
                      )
                    }
                  />
                ))}
              </View>
            </View>
          ))}
          {/* One quiet row: open more downwards on the left, about on the right. */}
          <View style={styles.footer}>
            {results.length > limit && (
              <TextLinkButton
                testID="history-show-more"
                title={t('evesense.delivery.showMore', {
                  count: Math.min(HISTORY_PAGE_SIZE, results.length - limit),
                })}
                trailingIcon={ChevronDown}
                onPress={() => setLimit(value => value + HISTORY_PAGE_SIZE)}
              />
            )}
            {limit > HISTORY_PREVIEW_SIZE && (
              <TextLinkButton
                testID="history-collapse"
                title={t('evesense.delivery.collapse')}
                trailingIcon={ChevronUp}
                onPress={resetSelection}
              />
            )}
            <View style={styles.footerSpacer} />
            <HistoryIconButton
              testID="history-info"
              accessibilityLabel={t('evesense.delivery.aboutHistory')}
              style={styles.iconButton}
              icon={Info}
              color={theme.textSecondary}
              accessibilityState={{ expanded: showInfo }}
              onPress={() => setShowInfo(value => !value)}
            />
          </View>
          {showInfo && (
            <AppText variant="caption" color={theme.textSecondary}>
              {t('evesense.delivery.description')}
            </AppText>
          )}
        </>
      )}
      <ConfirmDialog
        visible={confirmClear}
        title={t('evesense.delivery.clearHistoryTitle')}
        message={t('evesense.delivery.clearHistoryMessage')}
        confirmText={t('evesense.delivery.clearHistory')}
        cancelText={t('common.cancel')}
        destructive
        onConfirm={async () => {
          setConfirmClear(false);
          await dispatchHistory.clear().catch(() => undefined);
          setRetryKey(value => value + 1);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </View>
  );
}
