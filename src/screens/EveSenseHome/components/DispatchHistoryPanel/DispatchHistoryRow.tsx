import React, { useMemo } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppButton, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { historyPresentation } from './presentation';
import { createStyles } from './styles';

export function DispatchHistoryRow({
  entry,
  expanded,
  last,
  onToggle,
}: {
  entry: DispatchHistoryEntry;
  expanded: boolean;
  last: boolean;
  onToggle(): void;
}) {
  const { t, i18n } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const accent = readableAccentColor(theme);
  const { Icon, tone } = historyPresentation[entry.processingState];
  const locale = i18n.resolvedLanguage?.startsWith('vi') ? 'vi-VN' : 'en-US';
  const date = new Date(entry.timestamp);
  const destination =
    entry.destination === 'device'
      ? t('evesense.router.localDestination')
      : entry.destination;
  const name = entry.taskName || t('evesense.delivery.unnamedTask');
  const label = t('evesense.delivery.detailsFor', { name });

  return (
    <View style={[styles.entry, last && styles.lastEntry]}>
      <View style={styles.entryMain}>
        <View style={[styles.statusIcon, styles[tone]]}>
          <Icon
            size={18}
            color={
              tone === 'success'
                ? theme.successText
                : tone === 'error'
                ? theme.errorText
                : tone === 'warning'
                ? theme.warningText
                : accent
            }
          />
        </View>
        <View style={styles.entryContent}>
          <TouchableOpacity
            testID={`history-open-${entry.eventId}`}
            style={styles.entryHeading}
            accessibilityRole="button"
            accessibilityLabel={t('evesense.delivery.openActivity', {
              name,
              destination,
              status: t(
                `evesense.delivery.shortStates.${entry.processingState}`,
              ),
            })}
            accessibilityState={{ expanded }}
            onPress={onToggle}
          >
            <AppText
              style={styles.taskName}
              numberOfLines={expanded ? undefined : 2}
            >
              {name}
            </AppText>
            <AppText variant="caption" color={theme.textSecondary}>
              {destination} ·{' '}
              {date.toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </AppText>
          </TouchableOpacity>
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
                expanded
                  ? 'evesense.delivery.hideDetails'
                  : 'evesense.delivery.showDetails',
              )}
              variant="ghost"
              size="sm"
              style={styles.detailButton}
              accessibilityLabel={label}
              accessibilityState={{ expanded }}
              rightIcon={
                expanded ? (
                  <ChevronUp size={16} color={accent} />
                ) : (
                  <ChevronDown size={16} color={accent} />
                )
              }
              onPress={onToggle}
            />
          </View>
        </View>
      </View>
      {expanded && (
        <View
          style={styles.details}
          testID={`history-receipt-${entry.eventId}`}
        >
          <AppText style={styles.detailTitle}>
            {t('evesense.delivery.activityDetails')}
          </AppText>
          <AppText>
            {t(`evesense.delivery.explanations.${entry.processingState}`)}
          </AppText>
          <AppText variant="caption" color={theme.textSecondary}>
            {t('evesense.delivery.recordedAt', {
              value: date.toLocaleString(locale, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
            })}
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
}
