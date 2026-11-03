import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppButton, AppCard, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { createStyles } from './styles';

export function DispatchHistoryPanel({ refreshKey }: { refreshKey: number }) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const [entries, setEntries] = useState<DispatchHistoryEntry[]>([]);
  const [error, setError] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const focused = useIsFocused();
  useEffect(() => {
    if (!focused) return;
    let active = true;
    dispatchHistory.read().then(value => {
      if (active) { setEntries(value); setError(false); }
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [focused, refreshKey, retryKey]);

  return (
    <AppCard surface="solid" gap="md" testID="dispatch-history">
      <AppText variant="subtitle">{t('evesense.delivery.title')}</AppText>
      <AppText variant="caption" color={theme.textSecondary}>{t('evesense.delivery.description')}</AppText>
      {error ? (
        <>
          <AppText accessibilityRole="alert">{t('evesense.delivery.readError')}</AppText>
          <AppButton title={t('evesense.delivery.retryRead')} variant="outline" onPress={() => setRetryKey(value => value + 1)} />
        </>
      ) : entries.length === 0 ? (
        <AppText color={theme.textSecondary}>{t('evesense.delivery.empty')}</AppText>
      ) : (
        <>
          {(expanded ? entries : entries.slice(0, 3)).map(entry => (
            <View key={entry.eventId} style={styles.entry}>
              <AppText numberOfLines={2}>{entry.taskName}</AppText>
              <View style={styles.metadata}>
                <AppBadge
                  label={t(`evesense.delivery.states.${entry.processingState}`)}
                  variant={entry.processingState === 'completed' ? 'success' : entry.processingState === 'remote_error' ? 'error' : 'neutral'}
                  size="sm"
                />
                {entry.httpStatus !== undefined && <AppText variant="caption">HTTP {entry.httpStatus}</AppText>}
              </View>
              <AppText variant="caption" color={theme.textSecondary}>
                {entry.destination === 'device' ? t('evesense.router.localDestination') : entry.destination} · {new Date(entry.timestamp).toLocaleString()}
              </AppText>
              <AppText selectable variant="caption" color={theme.textSecondary}>{entry.eventId}</AppText>
            </View>
          ))}
          {entries.length > 3 && <AppButton
            title={t(expanded ? 'evesense.delivery.collapse' : 'evesense.delivery.expand', { count: entries.length })}
            variant="outline"
            onPress={() => setExpanded(value => !value)}
          />}
        </>
      )}
    </AppCard>
  );
}
