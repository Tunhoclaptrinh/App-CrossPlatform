import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { CloudUpload, FolderOpen, MessageCircleQuestion, MessagesSquare, RefreshCw, Smartphone, Trash2, TriangleAlert } from 'lucide-react-native';
import {
  AppListGroup,
  AppListItem,
  AppScreenLayout,
  AppSegmentedControl,
  AppText,
  ConfirmDialog,
} from '@/components';
import { Spacing } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { SoftIcon, TextLinkButton, useTabBarIndicatorInsets, useSegmentedLook } from '@/screens/EveSenseShared';
import { SceneBanner } from '@/screens/EveSenseShared/appearance';
import { hitlStore, offlineQueue, onHitlChanged, onOutboxChanged } from '@/services/evesense';
import type { HitlRecord } from '@/services/evesense';
import { HitlSheet } from '@/screens/EveSenseHome/components/HitlSheet';
import { dispatchHistory, onHistoryChanged } from '@/services/evesense/dispatchHistory';
import type { QueuedOfflineEvent } from '@/services/evesense';
import type { ActivityScreenProps } from '@/navigation/types';
import { DispatchHistoryPanel } from '@/screens/EveSenseHome/components/DispatchHistoryPanel';
import { EvidenceArchivePanel } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/EvidenceArchivePanel';
import { LocalQueuePanel } from './components/LocalQueuePanel';
import { createStyles } from './styles';

type ActivitySegment = 'sent' | 'archive' | 'device';

const EMPTY_ILLUSTRATIONS = {
  sent: { source: require('./assets/rabbit-waiting-to-send.png'), testID: 'activity-empty-rabbit' },
  archive: { source: require('./assets/rabbit-holding-folder.png'), testID: 'activity-empty-archive-rabbit' },
  device: { source: require('./assets/rabbit-holding-phone.png'), testID: 'activity-empty-device-rabbit' },
} as const;

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * One home for everything the user has captured: delivery history,
 * saved evidence records and captures still on this device. The banner
 * summarizes the active tab, and the segment badges show the list totals.
 */
export const ActivityScreen: React.FC<ActivityScreenProps> = ({
  navigation,
}) => {
  const tabBarIndicatorInsets = useTabBarIndicatorInsets();
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const segmentedLook = useSegmentedLook();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const [segment, setSegment] = useState<ActivitySegment>('sent');
  const illustration = EMPTY_ILLUSTRATIONS[segment];
  const emptyIllustration = (
    <Image
      testID={illustration.testID}
      accessible={false}
      source={illustration.source}
      resizeMode="contain"
      style={styles.emptyIllustration}
    />
  );
  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [localEvents, setLocalEvents] = useState<QueuedOfflineEvent[]>([]);
  const [localError, setLocalError] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const archiveCount = useAppStore(state => state.evidenceArchiveEntries.length);
  const [sentCount, setSentCount] = useState(0);
  const [weekCount, setWeekCount] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [confirmClear, setConfirmClear] = useState(false);
  const [pendingHitl, setPendingHitl] = useState<HitlRecord[]>([]);
  const [openHitl, setOpenHitl] = useState<HitlRecord | null>(null);
  const refreshHitl = useCallback(async () => {
    setPendingHitl(await hitlStore.pending().catch(() => []));
  }, []);
  useEffect(() => {
    refreshHitl();
    return onHitlChanged(refreshHitl);
  }, [refreshHitl]);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const refreshLocal = useCallback(async () => {
    setHistoryLoading(true);
    try {
      setLocalEvents(await offlineQueue.getQueue());
      setLocalError(false);
    } catch {
      setLocalError(true);
    }
    // Sent count for the segment badge; the panel itself reports read errors.
    try {
      const history = await dispatchHistory.read();
      setSentCount(history.length);
      // "Sent" means it left the phone: local saves are not counted here.
      const since = Date.now() - WEEK_MS;
      setWeekCount(
        history.filter(entry => entry.destination !== 'device' && Date.parse(String(entry.timestamp)) >= since).length,
      );
    } catch {
      setSentCount(0);
      setWeekCount(0);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshLocal();
      setRefreshKey(value => value + 1);
    }, [refreshLocal]),
  );
  useEffect(() => onOutboxChanged(() => refreshLocal()), [refreshLocal]);
  // A background resend rewrites the journal after the outbox entry is gone.
  useEffect(
    () =>
      onHistoryChanged(() => {
        refreshLocal();
        setRefreshKey(value => value + 1);
      }),
    [refreshLocal],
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
      indicatorInsets={tabBarIndicatorInsets}
      scrollRef={scrollRef}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.activity.title'),
        leftAction: <SoftIcon icon={MessagesSquare} />,
        leftContainerStyle: styles.headerLeft,
        rightActions: segment === 'sent' ? [
          ...(sentCount > 0 ? [{
            id: 'history-clear',
            icon: <Trash2 size={20} color={theme.textSecondary} />,
            accessibilityLabel: t('evesense.delivery.clearHistory'),
            disabled: historyLoading,
            onPress: () => setConfirmClear(true),
          }] : []),
          {
            id: 'history-refresh',
            icon: <RefreshCw size={20} color={theme.textSecondary} />,
            accessibilityLabel: t('evesense.delivery.retryRead'),
            disabled: historyLoading,
            onPress: () => {
              refreshLocal();
              setRefreshKey(value => value + 1);
            },
          },
        ] : undefined,
        // Search lives in the header like the template library, on every segment.
        searchable: true,
        isSearching: searching,
        onSearchToggle: (next: boolean) => {
          setSearching(next);
          if (!next) setQuery('');
        },
        searchValue: query,
        onSearchChange: setQuery,
        searchPlaceholder: t(
          segment === 'sent'
            ? 'evesense.delivery.searchPlaceholder'
            : segment === 'archive'
            ? 'evesense.archive.searchPlaceholder'
            : 'evesense.queue.searchPlaceholder',
        ),
      }}
    >
      {/* Each tab counts what it lists; "sent in 7 days" belongs to the Sent tab only. */}
      {segment === 'sent' && <SceneBanner
        testID="activity-banner"
        title={t('evesense.activity.weekTitle', { count: weekCount })}
        subtitle={t('evesense.activity.weekSubtitle')}
      />}
      {segment === 'archive' && <SceneBanner
        testID="activity-banner"
        title={t('evesense.activity.archiveStatTitle', { count: archiveCount })}
        subtitle={t('evesense.activity.archiveStatSubtitle')}
      />}
      {segment === 'device' && <SceneBanner
        testID="activity-banner"
        title={t('evesense.activity.deviceStatTitle', { count: localEvents.length })}
        subtitle={t(
          localEvents.length
            ? 'evesense.activity.deviceStatSubtitle'
            : 'evesense.activity.deviceStatSubtitleEmpty',
        )}
      />}
      <AppSegmentedControl<ActivitySegment>
        value={segment}
        onChange={next => {
          setSegment(next);
          setSearching(false);
          setQuery('');
        }}
        fullWidth
        {...segmentedLook}
        // A plain underline instead of a framed pill bar, on this screen only.
        trackColor="transparent"
        borderColor="transparent"
        activeThumbColor="transparent"
        activeBorderColor={segmentedLook.activeColor}
        activeItemStyle={styles.segmentUnderline}
        badgeStyle={styles.segmentBadge}
        activeBadgeStyle={styles.segmentBadgeActive}
        options={[
          {
            value: 'sent',
            label: t('evesense.activity.sent'),
            icon: <CloudUpload size={14} />,
            badge: sentCount || undefined,
          },
          {
            value: 'archive',
            label: t('evesense.activity.archive'),
            icon: <FolderOpen size={14} />,
            badge: archiveCount || undefined,
          },
          {
            value: 'device',
            label: t('evesense.activity.device'),
            icon: <Smartphone size={14} />,
            badge: localEvents.length || undefined,
          },
        ]}
      />

      {segment === 'sent' && pendingHitl.length > 0 && (
        <AppListGroup
          surface="theme"
          title={t('evesense.hitl.pendingTitle')}
          footer={t('evesense.hitl.pendingHint')}
        >
          {pendingHitl.map((record, index) => (
            <AppListItem
              key={record.eventId}
              testID={`hitl-pending-${record.eventId}`}
              title={record.request.title}
              subtitle={`${record.taskName} · ${t(`evesense.hitl.status.${record.status}`)}`}
              numberOfLinesTitle={1}
              showDivider={index < pendingHitl.length - 1}
              onPress={() => setOpenHitl(record)}
              leading={<SoftIcon icon={MessageCircleQuestion} />}
            />
          ))}
        </AppListGroup>
      )}
      {segment === 'sent' && <DispatchHistoryPanel
          hideHeader
          refreshKey={refreshKey}
          query={query}
          onClearQuery={() => setQuery('')}
          emptyIllustration={emptyIllustration}
        />}

      {segment === 'archive' && (
        <EvidenceArchivePanel
          query={query}
          onClearQuery={() => setQuery('')}
          onOpenTemplates={() => navigation.navigate('TemplateLibrary')}
          onRevealSearch={revealArchiveSearch}
          emptyIllustration={emptyIllustration}
        />
      )}

      {segment === 'device' &&
        (localError ? (
          <View testID="device-read-error" style={styles.errorNotice}>
            <View style={styles.errorHeading}>
              <TriangleAlert size={18} color={theme.errorText} />
              <AppText accessibilityRole="alert" style={styles.error}>
                {t('evesense.storageError')}
              </AppText>
            </View>
            <TextLinkButton
              testID="device-read-retry"
              title={t('common.retry')}
              icon={RefreshCw}
              disabled={historyLoading}
              onPress={() => {
                refreshLocal();
                setRefreshKey(value => value + 1);
              }}
            />
          </View>
        ) : (
          <LocalQueuePanel
            events={localEvents}
            query={query}
            onClearQuery={() => setQuery('')}
            onChanged={async () => {
              await refreshLocal();
              setRefreshKey(value => value + 1);
            }}
            onAddConnection={() => navigation.navigate('AdvancedSettings')}
            emptyIllustration={emptyIllustration}
          />
        ))}
      <HitlSheet record={openHitl} onClose={() => setOpenHitl(null)} />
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
          await refreshLocal();
          setRefreshKey(value => value + 1);
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </AppScreenLayout>
  );
};
