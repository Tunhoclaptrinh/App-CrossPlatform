import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import type { RecentItem } from './recentItems';
import { createRecentRowStyles } from './styles';

/** Enough room for a full failure reason without pushing the panel around. */
export const ERROR_LINES = 3;

export interface RecentRowProps {
  latest?: RecentItem;
  /** Shown instead of the capture when the phone cannot be read. */
  error?: string;
  onOpen: () => void;
}

/** The last line of the capture panel: the newest capture, and the way to all of them. */
export const RecentRow: React.FC<RecentRowProps> = ({ latest, error, onOpen }) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createRecentRowStyles(theme), [theme]);

  const age = (iso: string) => {
    const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));
    if (!Number.isFinite(minutes) || minutes < 1) return t('evesense.home.justNow');
    if (minutes < 60) return t('evesense.home.minutesAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('evesense.home.hoursAgo', { count: hours });
    return t('evesense.home.daysAgo', { count: Math.floor(hours / 24) });
  };
  const detail = latest
    ? `${t(`evesense.home.recentStatus.${latest.status}`)} · ${age(latest.at)}`
    : undefined;

  return (
    <PressableScale
      testID="open-activity"
      accessibilityLabel={[t('evesense.home.seeAll'), latest?.title, detail].filter(Boolean).join('. ')}
      onPress={onOpen}
      style={styles.row}
    >
      {error ? (
        <AppText accessibilityRole="alert" style={styles.error} numberOfLines={ERROR_LINES}>{error}</AppText>
      ) : latest ? (
        <>
          <View style={[styles.dot, styles[latest.status]]} />
          <AppText style={styles.title} numberOfLines={1}>{latest.title}</AppText>
          <AppText style={styles.detail} numberOfLines={1}>{detail}</AppText>
        </>
      ) : (
        <AppText style={styles.detail}>{t('evesense.home.recentTitle')}</AppText>
      )}
      <View style={styles.all}>
        <AppText style={styles.allText}>{t('evesense.home.seeAll')}</AppText>
        <ChevronRight size={14} color={styles.allText.color} />
      </View>
    </PressableScale>
  );
};
