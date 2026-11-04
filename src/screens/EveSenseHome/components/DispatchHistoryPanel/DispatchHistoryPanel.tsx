import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  ChevronDown,
  ChevronUp,
  History,
  Info,
  RefreshCw,
  Search,
  X,
} from 'lucide-react-native';
import { AppBadge, AppButton, AppCard, AppInput, AppText } from '@/components';
import { BorderRadius, Colors } from '@/constants';
import { useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { createStyles } from './styles';
import { historyPresentation } from './presentation';
import {
  HISTORY_FILTERS,
  HISTORY_PAGE_SIZE,
  HISTORY_PREVIEW_SIZE,
  matchesHistoryFilter,
  matchesHistoryQuery,
} from './historyFilters';
import type { DispatchHistoryPanelProps, HistoryFilter } from './types';

export function DispatchHistoryPanel({
  refreshKey,
}: DispatchHistoryPanelProps) {
  const { t, i18n } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const accentColor = readableAccentColor(theme);
  const [entries, setEntries] = useState<DispatchHistoryEntry[]>([]);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [limit, setLimit] = useState(HISTORY_PREVIEW_SIZE);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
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
  const results = entries.filter(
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
  const resetFilters = () => {
    setQuery('');
    setFilter('all');
    resetSelection();
  };
  const locale = i18n.resolvedLanguage === 'vi' ? 'vi-VN' : 'en-US';

  return (
    <AppCard surface="solid" shadow="none" gap="md" testID="dispatch-history">
      <View style={styles.header}>
        <View style={styles.heading}>
          <View style={styles.iconTile}>
            <History size={20} color={accentColor} />
          </View>
          <View style={styles.headingText}>
            <View style={styles.titleRow}>
              <AppText
                variant="subtitle"
                style={styles.title}
                accessibilityRole="header"
              >
                {t('evesense.delivery.title')}
              </AppText>
              {!loading && !error && (
                <AppText variant="caption" style={styles.total}>
                  {entries.length}
                </AppText>
              )}
            </View>
            <AppText variant="caption" color={theme.textSecondary}>
              {t('evesense.delivery.subtitle')}
            </AppText>
          </View>
        </View>
        <AppButton
          testID="history-refresh"
          accessibilityLabel={t('evesense.delivery.retryRead')}
          variant="ghost"
          size="sm"
          style={styles.iconButton}
          borderRadius={BorderRadius.pill}
          disabled={loading}
          borderColor={theme.borderStrong}
          leftIcon={<RefreshCw size={18} color={theme.textSecondary} />}
          onPress={() => setRetryKey(value => value + 1)}
        />
      </View>
      {loading && (
        <AppText accessibilityLiveRegion="polite" variant="caption">
          {t('evesense.delivery.loading')}
        </AppText>
      )}
      {error ? (
        <>
          <AppText accessibilityRole="alert">
            {t('evesense.delivery.readError')}
          </AppText>
          <AppButton
            title={t('evesense.delivery.retryRead')}
            variant="outline"
            onPress={() => setRetryKey(value => value + 1)}
          />
        </>
      ) : entries.length === 0 ? (
        !loading && (
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <History size={26} color={accentColor} />
            </View>
            <AppText>{t('evesense.delivery.empty')}</AppText>
            <AppText variant="caption" color={theme.textSecondary}>
              {t('evesense.delivery.emptyHint')}
            </AppText>
          </View>
        )
      ) : (
        <>
          <AppInput
            testID="history-search"
            accessibilityLabel={t('evesense.delivery.searchLabel')}
            placeholder={t('evesense.delivery.searchPlaceholder')}
            value={query}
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
                <AppButton
                  testID="history-clear-search"
                  accessibilityLabel={t('evesense.delivery.clearSearch')}
                  variant="ghost"
                  size="sm"
                  style={styles.iconButton}
                  leftIcon={<X size={16} color={theme.textSecondary} />}
                  onPress={() => {
                    setQuery('');
                    resetSelection();
                  }}
                />
              ) : undefined
            }
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filters}
          >
            {HISTORY_FILTERS.map(value => (
              <AppButton
                key={value}
                testID={`history-filter-${value}`}
                title={t(`evesense.delivery.filters.${value}`, {
                  count: entries.filter(entry =>
                    matchesHistoryFilter(entry, value),
                  ).length,
                })}
                variant={filter === value ? 'tonal' : 'ghost'}
                size="sm"
                borderRadius={BorderRadius.pill}
                style={styles.filter}
                borderColor={theme.borderStrong}
                textStyle={
                  filter === value ? undefined : styles.inactiveFilterText
                }
                accessibilityState={{ selected: filter === value }}
                onPress={() => {
                  setFilter(value);
                  resetSelection();
                }}
              />
            ))}
          </ScrollView>
          {(query.trim() ||
            filter !== 'all' ||
            entries.length > HISTORY_PREVIEW_SIZE) && (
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
              <AppButton
                testID="history-reset-filters"
                title={t('evesense.delivery.resetFilters')}
                variant="outline"
                onPress={resetFilters}
              />
            </View>
          )}
          {results.slice(0, limit).map(entry => {
            const { Icon, tone } = historyPresentation[entry.processingState];
            const open = selectedId === entry.eventId;
            return (
              <View key={entry.eventId} style={styles.entry}>
                <View style={styles.entryHeading}>
                  <View style={[styles.statusIcon, styles[tone]]}>
                    <Icon
                      size={20}
                      color={
                        tone === 'success'
                          ? theme.successText
                          : tone === 'error'
                          ? theme.errorText
                          : tone === 'warning'
                          ? theme.warningText
                          : accentColor
                      }
                    />
                  </View>
                  <View style={styles.entryContent}>
                    <AppText
                      style={styles.taskName}
                      numberOfLines={open ? undefined : 2}
                    >
                      {entry.taskName}
                    </AppText>
                    <AppText variant="caption" color={theme.textSecondary}>
                      {destinationLabel(entry)}
                    </AppText>
                    <AppText variant="caption" color={theme.textSecondary}>
                      {new Date(entry.timestamp).toLocaleString(locale, {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </AppText>
                  </View>
                </View>
                <View style={styles.metadata}>
                  <AppBadge
                    label={t(
                      `evesense.delivery.shortStates.${entry.processingState}`,
                    )}
                    variant={tone}
                    size="sm"
                    style={styles.statusBadge}
                  />
                  <AppButton
                    testID={`history-details-${entry.eventId}`}
                    title={t(
                      selectedId === entry.eventId
                        ? 'evesense.delivery.hideDetails'
                        : 'evesense.delivery.showDetails',
                    )}
                    variant="ghost"
                    size="sm"
                    style={styles.detailButton}
                    accessibilityLabel={t('evesense.delivery.detailsFor', {
                      name: entry.taskName,
                    })}
                    accessibilityState={{
                      expanded: selectedId === entry.eventId,
                    }}
                    rightIcon={
                      selectedId === entry.eventId ? (
                        <ChevronUp size={16} color={accentColor} />
                      ) : (
                        <ChevronDown size={16} color={accentColor} />
                      )
                    }
                    onPress={() =>
                      setSelectedId(current =>
                        current === entry.eventId ? null : entry.eventId,
                      )
                    }
                  />
                </View>
                {selectedId === entry.eventId && (
                  <View
                    style={styles.details}
                    testID={`history-receipt-${entry.eventId}`}
                  >
                    <AppText>
                      {t(
                        `evesense.delivery.explanations.${entry.processingState}`,
                      )}
                    </AppText>
                    {entry.httpStatus !== undefined && (
                      <AppText variant="caption" color={theme.textSecondary}>
                        HTTP {entry.httpStatus}
                      </AppText>
                    )}
                    <AppText variant="caption" color={theme.textSecondary}>
                      {t('evesense.delivery.eventId')}
                    </AppText>
                    <AppText selectable variant="caption">
                      {entry.eventId}
                    </AppText>
                  </View>
                )}
              </View>
            );
          })}
          {results.length > limit && (
            <AppButton
              testID="history-show-more"
              title={t('evesense.delivery.showMore', {
                count: Math.min(HISTORY_PAGE_SIZE, results.length - limit),
              })}
              variant="outline"
              onPress={() => setLimit(value => value + HISTORY_PAGE_SIZE)}
            />
          )}
          {limit > HISTORY_PREVIEW_SIZE && (
            <AppButton
              testID="history-collapse"
              title={t('evesense.delivery.collapse')}
              variant="ghost"
              onPress={resetSelection}
            />
          )}
          <AppButton
            testID="history-info"
            title={t('evesense.delivery.aboutHistory')}
            variant="ghost"
            size="sm"
            style={styles.infoButton}
            textStyle={styles.inactiveFilterText}
            leftIcon={<Info size={15} color={theme.textSecondary} />}
            accessibilityState={{ expanded: showInfo }}
            onPress={() => setShowInfo(value => !value)}
          />
          {showInfo && (
            <AppText variant="caption" color={theme.textSecondary}>
              {t('evesense.delivery.description')}
            </AppText>
          )}
        </>
      )}
    </AppCard>
  );
}
