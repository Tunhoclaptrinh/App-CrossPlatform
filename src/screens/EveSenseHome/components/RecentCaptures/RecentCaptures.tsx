import React, { useMemo } from 'react';
import { Image, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Sparkles } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import {
  CATEGORY_COLORS,
  templatePresentation,
} from '@/screens/TemplateLibrary/presentation';
import type { QueuedOfflineEvent } from '@/services/evesense';
import { EVE_SENSE_TEMPLATE_IDS } from '@/types/evesense';
import type { EveSenseTemplateId } from '@/types/evesense';
import { createRecentStyles } from './styles';

export interface RecentCapturesProps {
  events: QueuedOfflineEvent[];
  onOpen: () => void;
  /** `grid`: square tiles, three per row. `strip`: one row of small thumbnails. */
  variant?: 'grid' | 'strip';
}

function isTemplateId(id: string): id is EveSenseTemplateId {
  return (EVE_SENSE_TEMPLATE_IDS as readonly string[]).includes(id);
}

/** Short relative age: "Vừa xong", "5 phút", "2 giờ", "3 ngày". */
function useAge() {
  const { t } = useTranslation();
  return (iso: string) => {
    const minutes = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));
    if (!Number.isFinite(minutes) || minutes < 1) return t('evesense.home.justNow');
    if (minutes < 60) return t('evesense.home.minutesAgo', { count: minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t('evesense.home.hoursAgo', { count: hours });
    return t('evesense.home.daysAgo', { count: Math.floor(hours / 24) });
  };
}

/**
 * Locket-style history: recent captures as square tiles, three per row, or a
 * single row of small thumbnails (`strip`) for the one-screen Home.
 * Photo captures show their picture; others show the template colour and icon.
 */
export const RecentCaptures: React.FC<RecentCapturesProps> = ({
  events,
  onOpen,
  variant = 'grid',
}) => {
  const strip = variant === 'strip';
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createRecentStyles(theme, isDark), [theme, isDark]);
  const age = useAge();
  const tileStylesFor = useMemo(() => {
    const cache = new Map<string, ReturnType<typeof createRecentStyles>>();
    return (color: string) => {
      const cached = cache.get(color);
      if (cached) return cached;
      const created = createRecentStyles(theme, isDark, color);
      cache.set(color, created);
      return created;
    };
  }, [theme, isDark]);

  return (
    <View style={strip ? styles.strip : styles.grid}>
      {events.map(event => {
        const presentation = isTemplateId(event.templateId)
          ? templatePresentation(event.templateId)
          : undefined;
        const Icon = presentation?.Icon ?? Sparkles;
        const color =
          (presentation && CATEGORY_COLORS[presentation.category]) || theme.primary;
        const localOnly = Boolean(event.localResult?.localOnly);
        const title = event.payload.note || event.taskName;
        const status = t(
          localOnly ? 'evesense.router.savedLocally' : 'evesense.router.queuedLocally',
        );
        const tileStyles = tileStylesFor(color);
        return (
          <PressableScale
            key={event.id}
            testID={`recent-capture-${event.id}`}
            accessibilityLabel={`${title}. ${status}. ${age(event.queuedAt)}`}
            onPress={onOpen}
            containerStyle={strip ? undefined : styles.cell}
            style={strip ? tileStyles.stripTile : tileStyles.tile}
          >
            {event.payload.imageUri ? (
              <Image
                source={{ uri: event.payload.imageUri }}
                style={styles.photo}
                resizeMode="cover"
              />
            ) : (
              <View style={strip ? styles.stripPlaceholder : styles.placeholder}>
                <Icon size={strip ? 18 : 22} color={tileStyles.icon.color} strokeWidth={2} />
                {!strip && (
                  <AppText style={styles.note} numberOfLines={2}>
                    {title}
                  </AppText>
                )}
              </View>
            )}
            {strip ? (
              <View
                style={[styles.stripDot, localOnly ? styles.dotSaved : styles.dotQueued]}
              />
            ) : (
              <View style={styles.footer}>
                <View style={[styles.dot, localOnly ? styles.dotSaved : styles.dotQueued]} />
                <AppText style={styles.age} numberOfLines={1}>
                  {age(event.queuedAt)}
                </AppText>
              </View>
            )}
          </PressableScale>
        );
      })}
    </View>
  );
};
