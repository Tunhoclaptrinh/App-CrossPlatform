import React, { useCallback, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { CloudUpload, FolderOpen, NotebookPen, Smartphone } from 'lucide-react-native';
import {
  AppBadge,
  AppListGroup,
  AppListItem,
  AppScreenLayout,
  AppSegmentedControl,
  AppText,
  CupertinoIconTile,
  EmptyState,
} from '@/components';
import { Palette, Spacing } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { FadeInView, StatHero } from '@/screens/EveSenseShared';
import { offlineQueue } from '@/services/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import type { ActivityScreenProps } from '@/navigation/types';
import { DispatchHistoryPanel } from '@/screens/EveSenseHome/components/DispatchHistoryPanel';
import { EvidenceArchivePanel } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/EvidenceArchivePanel';
import { createStyles } from './styles';

type ActivitySegment = 'sent' | 'archive' | 'device';

/**
 * One home for everything the user has captured: delivery history,
 * saved evidence records and captures still waiting on this device.
 */
export const ActivityScreen: React.FC<ActivityScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [segment, setSegment] = useState<ActivitySegment>('sent');
  const [localEvents, setLocalEvents] = useState<QueuedOfflineEvent[]>([]);
  const [localError, setLocalError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const archiveCount = useAppStore(state => state.evidenceArchiveEntries.length);
  const taskCount = useAppStore(state => state.quickTasks.length);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const refreshLocal = useCallback(async () => {
    try {
      setLocalEvents(await offlineQueue.getQueue());
      setLocalError(false);
    } catch {
      setLocalError(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshLocal();
      setRefreshKey(value => value + 1);
    }, [refreshLocal]),
  );

  const revealArchiveSearch = useCallback(
    (target: React.ComponentRef<typeof View>) => {
      const scroll = scrollRef.current;
      scroll?.measureInWindow((_x, viewportTop) => {
        scroll.scrollResponderScrollNativeHandleToKeyboard(
          target,
          viewportTop + Spacing.lg,
          true,
        );
      });
    },
    [],
  );

  return (
    <AppScreenLayout
      scrollRef={scrollRef}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.activity.title'),
        subtitle: t('evesense.activity.subtitle'),
      }}
    >
      <FadeInView>
        <StatHero
          title={t('evesense.activity.heroTitle')}
          subtitle={t('evesense.activity.heroSubtitle')}
          icon={NotebookPen}
          colors={[Palette.primary[600], Palette.violet[600]]}
          stats={[
            { value: archiveCount, label: t('evesense.activity.statRecords') },
            { value: localEvents.length, label: t('evesense.activity.statWaiting') },
            { value: taskCount, label: t('evesense.activity.statTasks') },
          ]}
        />
      </FadeInView>
      <AppSegmentedControl<ActivitySegment>
        value={segment}
        onChange={setSegment}
        variant="pill"
        fullWidth
        options={[
          {
            value: 'sent',
            label: t('evesense.activity.sent'),
            icon: <CloudUpload size={14} />,
          },
          {
            value: 'archive',
            label: t('evesense.activity.archive'),
            icon: <FolderOpen size={14} />,
          },
          {
            value: 'device',
            label: t('evesense.activity.device'),
            icon: <Smartphone size={14} />,
            badge: localEvents.length || undefined,
          },
        ]}
      />

      {segment === 'sent' && <DispatchHistoryPanel refreshKey={refreshKey} />}

      {segment === 'archive' && (
        <EvidenceArchivePanel
          onOpenTemplates={() => navigation.navigate('TemplateLibrary')}
          onRevealSearch={revealArchiveSearch}
        />
      )}

      {segment === 'device' &&
        (localError ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {t('evesense.storageError')}
          </AppText>
        ) : localEvents.length === 0 ? (
          <EmptyState
            size="sm"
            icon={<Smartphone size={28} color={theme.primary} />}
            title={t('evesense.activity.deviceEmptyTitle')}
            description={t('evesense.activity.deviceEmptyHint')}
          />
        ) : (
          <AppListGroup surface="theme">
            {localEvents.map((event, index) => (
              <AppListItem
                key={event.id}
                testID={`local-event-${event.id}`}
                title={event.payload.note || event.taskName}
                subtitle={t(
                  event.localResult?.localOnly
                    ? 'evesense.router.savedLocally'
                    : 'evesense.router.queuedLocally',
                )}
                numberOfLinesTitle={1}
                showDivider={index < localEvents.length - 1}
                leading={
                  <CupertinoIconTile
                    icon={Smartphone}
                    baseColor={
                      event.localResult?.localOnly
                        ? Palette.emerald[600]
                        : Palette.amber[600]
                    }
                    size="sm"
                  />
                }
                trailing={
                  <AppBadge
                    label={t(
                      `evesense.router.intents.${
                        event.payload.inferredIntent ?? 'auto'
                      }`,
                    )}
                    variant="neutral"
                    size="sm"
                    shape="pill"
                  />
                }
              />
            ))}
          </AppListGroup>
        ))}
    </AppScreenLayout>
  );
};
