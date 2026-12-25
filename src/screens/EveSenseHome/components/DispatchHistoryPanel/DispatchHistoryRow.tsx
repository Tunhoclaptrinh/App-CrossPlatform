import React, { useMemo } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { historyPresentation } from './presentation';
import { createStyles } from './styles';
import { HistoryIconButton } from './HistoryIconButton';
import { localeTag } from '@/utils/localeTag';

export function DispatchHistoryRow({
  entry,
  expanded,
  divided = false,
  onToggle,
}: {
  entry: DispatchHistoryEntry;
  expanded: boolean;
  divided?: boolean;
  onToggle(): void;
}) {
  const { t, i18n } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const accent = readableAccentColor(theme);
  const { Icon, tone } = historyPresentation[entry.processingState];
  const locale = localeTag(i18n.resolvedLanguage);
  const date = new Date(entry.timestamp);
  const destination =
    entry.destination === 'device'
      ? t('evesense.router.localDestination')
      : entry.destination;
  const name = entry.taskName || t('evesense.delivery.unnamedTask');
  const label = t('evesense.delivery.detailsFor', { name });

  return (
    <View style={[styles.entry, divided && styles.entryDivider]}>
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
            <AppText variant="caption" color={tone === 'error' ? theme.errorText : theme.textSecondary}>
              {destination} ·{' '}
              {date.toLocaleTimeString(locale, {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </AppText>
          </TouchableOpacity>
        </View>
        <AppBadge
          label={t(`evesense.delivery.shortStates.${entry.processingState}`)}
          variant={tone}
          size="sm"
          style={styles.statusBadge}
        />
        <HistoryIconButton
          testID={`history-details-${entry.eventId}`}
          style={styles.detailButton}
          accessibilityLabel={label}
          accessibilityHint={t(
            expanded
              ? 'evesense.delivery.hideDetails'
              : 'evesense.delivery.showDetails',
          )}
          accessibilityState={{ expanded }}
          icon={expanded ? ChevronUp : ChevronDown}
          color={accent}
          onPress={onToggle}
        />
      </View>
      {expanded && (
        <View
          style={styles.details}
          testID={`history-receipt-${entry.eventId}`}
        >
          <AppText style={styles.detailTitle}>
            {t('evesense.delivery.activityDetails')}
          </AppText>
          <AppText style={tone === 'error' ? styles.errorText : undefined}>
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
          {entry.reply ? (
            <View style={styles.replyBox} testID={`history-reply-${entry.eventId}`}>
              <AppText style={styles.detailTitle}>
                {t('evesense.feedback.replyTitle')}
              </AppText>
              <AppText selectable>{entry.reply}</AppText>
              {entry.followUps?.length ? (
                <View style={styles.followUps}>
                  {entry.followUps.map(item => (
                    <AppBadge key={item} label={item} variant="neutral" size="sm" />
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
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
