import React, { useEffect, useMemo, useState } from 'react';
import { TouchableOpacity, ScrollView, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { plannedSend } from '@/services/evesense/captureText';
import { CloudUpload, Plus, Smartphone } from 'lucide-react-native';
import {
  AppCard,
  AppListGroup,
  AppListItem,
  AppText,
  ConfirmDialog,
  EmptyState,
} from '@/components';
import { Spacing } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import {
  MAX_AUTO_ATTEMPTS,
  offlineQueue,
  pickResendConnection,
  resendAllQueued,
  resendQueuedEvent,
} from '@/services/evesense';
import type { QueuedOfflineEvent, ResendOutcome } from '@/services/evesense';
import { haptics } from '@/utils/haptics';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { cancelReminder, getReminders, remindersSupported } from '@/services/device/reminders';
import type { Reminder } from '@/services/device/reminders';
import { matchesQueued, queuedFields, queuedText, queuedTime } from '@/services/evesense/queueSearch';
import type { InferredIntent } from '@/types/evesense';
import { LocalItemDetail } from '../LocalItemDetail';
import { UpcomingReminders } from './UpcomingReminders';
import { formatMoment } from '../LocalItemDetail/format';
import { createStyles } from './styles';
import { localeTag } from '@/utils/localeTag';

export interface LocalQueuePanelProps {
  events: QueuedOfflineEvent[];
  /** Re-read the queue after a send or delete. */
  onChanged: () => void | Promise<void>;
  onAddConnection: () => void;
  /** Header search text. */
  query?: string;
  onClearQuery?: () => void;
  emptyIllustration?: React.ReactNode;
}

/**
 * Captures still on this device: open one to read or edit it, send one or all to
 * the cloud, or delete one. Sending never duplicates an item; deleting asks
 * first because it is permanent.
 */
export const LocalQueuePanel: React.FC<LocalQueuePanelProps> = ({
  events,
  onChanged,
  onAddConnection,
  query = '',
  onClearQuery,
  emptyIllustration,
}) => {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const tasks = useAppStore(state => state.quickTasks);
  const connections = useAppStore(state => state.connections);
  const cloud = pickResendConnection(connections);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [category, setCategory] = useState<InferredIntent | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  // The detail view reads the live entry, so edits and sends show at once.
  const openItem = events.find(event => event.id === openId) ?? null;
  useEffect(() => {
    if (!remindersSupported() || openId !== null) return;
    let active = true;
    getReminders()
      .then(value => {
        if (active) setReminders(value);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [events, openId]);
  const [deleteItem, setDeleteItem] = useState<QueuedOfflineEvent | null>(null);

  const describe = (item: QueuedOfflineEvent, outcome: ResendOutcome) => {
    switch (outcome.status) {
      case 'sent': {
        const task = tasks.find(entry => entry.id === item.taskId);
        const destination = pickResendConnection(connections, task)?.name ?? '';
        return t('evesense.queue.sent', { destination });
      }
      case 'failed':
        return t('evesense.queue.failed', { message: outcome.result.message });
      case 'skipped':
        return '';
      default:
        return t('evesense.queue.noConnection');
    }
  };

  const resendOne = async (item: QueuedOfflineEvent) => {
    setOpenId(null);
    setBusy(item.id);
    setMessage('');
    try {
      const outcome = await resendQueuedEvent(item, tasks, connections);
      if (outcome.status === 'sent') haptics.success();
      setMessage(describe(item, outcome));
    } catch {
      setMessage(t('evesense.storageError'));
    } finally {
      setBusy(null);
      await onChanged();
    }
  };

  const resendAll = async () => {
    setBusy('all');
    setMessage('');
    try {
      const summary = await resendAllQueued(events, tasks, connections);
      if (summary.sent > 0) haptics.success();
      setMessage(t('evesense.queue.summary', { ...summary }));
    } catch {
      setMessage(t('evesense.storageError'));
    } finally {
      setBusy(null);
      await onChanged();
    }
  };

  const confirmDelete = async () => {
    const item = deleteItem;
    setDeleteItem(null);
    if (!item) return;
    try {
      await offlineQueue.remove(item.id);
      await cancelReminder(item.id).catch(() => undefined);
      setReminders(list => list.filter(entry => entry.id !== item.id));
      setMessage(t('evesense.queue.deleted'));
    } catch {
      setMessage(t('evesense.queue.deleteError'));
    }
    await onChanged();
  };

  const intentOf = (event: QueuedOfflineEvent): InferredIntent =>
    event.payload.inferredIntent ?? 'auto';
  const timeLabel = (value: string) =>
    new Date(value).toLocaleTimeString(localeTag(i18n.language), {
      hour: '2-digit',
      minute: '2-digit',
    });
  const statusOf = (event: QueuedOfflineEvent) => {
    const localOnly = Boolean(event.localResult?.localOnly);
    if (event.status === 'syncing') return t('evesense.queue.syncing');
    if (event.status === 'failed')
      return event.lastHttpStatus
        ? t('evesense.queue.failedHttp', { status: event.lastHttpStatus })
        : t('evesense.queue.failedTimes', { count: event.retryCount });
    if (event.status === 'pending' && !localOnly && event.nextAttemptAt) {
      // A send the user planned has not failed yet, so it is not a "retry".
      const waiting = plannedSend(event);
      const planned = waiting && (waiting === 'scheduled' ? 'evesense.queue.scheduledAt' : 'evesense.queue.waitingWifi');
      return t(planned ?? 'evesense.queue.autoRetry', {
        time: timeLabel(event.nextAttemptAt),
        attempt: (event.autoAttempts ?? 0) + 1,
        max: MAX_AUTO_ATTEMPTS,
      });
    }
    return t(localOnly ? 'evesense.router.savedLocally' : 'evesense.router.queuedLocally');
  };
  const categories = [...new Set(events.map(intentOf))];
  const activeCategory = category && categories.includes(category) ? category : null;
  const visible = events.filter(
    event =>
      (!activeCategory || intentOf(event) === activeCategory) &&
      matchesQueued(event, query, t(`evesense.router.intents.${intentOf(event)}`)),
  );

  const cancelUpcoming = async (id: string) => {
    try {
      await cancelReminder(id);
      setReminders(list => list.filter(entry => entry.id !== id));
      setMessage(t('evesense.localItem.reminder.cancelled'));
    } catch {
      setMessage(t('evesense.localItem.reminder.error'));
    }
  };
  const upcoming = <UpcomingReminders reminders={reminders} onCancel={cancelUpcoming} />;

  const messageLine =
    message !== '' ? (
      <AppText
        accessibilityLiveRegion="polite"
        style={styles.message}
        testID="local-queue-message"
      >
        {message}
      </AppText>
    ) : null;

  if (events.length === 0) {
    // Empty state lives here so a "sent" message stays visible after the last item.
    return (
      <View style={styles.root}>
        <View style={styles.empty} testID="device-empty">
          <EmptyState
            size="sm"
            icon={emptyIllustration ?? <Smartphone size={28} color={theme.primary} />}
            title={t('evesense.activity.deviceEmptyTitle')}
            description={t('evesense.activity.deviceEmptyHint')}
          />
          {messageLine}
        </View>
        {upcoming}
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View testID="local-queue-bar">
        <View style={styles.bar}>
          <AppText style={styles.barText}>
            {t('evesense.queue.pendingCount', { count: events.length })}
          </AppText>
          {cloud ? (
            <TextLinkButton
              testID="resend-all-local"
              title={t('evesense.queue.sendAll')}
              icon={CloudUpload}
              loading={busy === 'all'}
              disabled={busy !== null}
              onPress={resendAll}
            />
          ) : (
            <TextLinkButton
              testID="queue-add-connection"
              title={t('evesense.queue.addConnection')}
              icon={Plus}
              onPress={onAddConnection}
            />
          )}
        </View>
        {!cloud && (
          <AppText style={styles.hint}>{t('evesense.queue.noConnectionHint')}</AppText>
        )}
        {messageLine}
      </View>

      {upcoming}

      {categories.length > 1 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
          {[null, ...categories].map(value => (
            <TouchableOpacity
              key={value ?? 'all'}
              testID={`queue-filter-${value ?? 'all'}`}
              style={styles.filter}
              hitSlop={{ top: Spacing.xs, bottom: Spacing.xs }}
              accessibilityRole="button"
              accessibilityState={{ selected: activeCategory === value }}
              onPress={() => setCategory(value)}
            >
              <AppText style={[styles.filterText, activeCategory === value && styles.filterSelected]}>
                {value === null
                  ? t('evesense.queue.filterAll', { count: events.length })
                  : t('evesense.queue.filterIntent', {
                      label: t(`evesense.router.intents.${value}`),
                      count: events.filter(event => intentOf(event) === value).length,
                    })}
              </AppText>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {visible.length === 0 ? (
        <AppCard surface="theme" shadow="none" gap="sm" testID="queue-no-results">
          <AppText style={styles.message}>{t('evesense.queue.noResults')}</AppText>
          <TextLinkButton
            testID="queue-clear-search"
            title={t('evesense.queue.clearSearch')}
            onPress={() => {
              setCategory(null);
              onClearQuery?.();
            }}
          />
        </AppCard>
      ) : (
        <AppListGroup surface="theme">
          {visible.map((event, index) => {
            const failed = event.status === 'failed';
            const reminder = reminders.find(entry => entry.id === event.id && entry.at > Date.now());
            // The default "saved on this device" state is what this whole tab means.
            const status = busy === event.id ? t('evesense.queue.syncing') : statusOf(event);
            const attempts =
              failed && event.lastHttpStatus && event.retryCount
                ? t('evesense.queue.failedTimes', { count: event.retryCount })
                : '';
            return (
              <AppListItem
                key={event.id}
                testID={`local-event-${event.id}`}
                title={queuedText(event) || queuedFields(event).vendor || event.taskName}
                subtitle={[
                  t(`evesense.router.intents.${intentOf(event)}`),
                  formatMoment(queuedTime(event), i18n.language),
                  status === t('evesense.router.savedLocally') ? '' : status,
                  attempts,
                  reminder
                    ? t('evesense.queue.reminderAt', { time: formatMoment(reminder.at, i18n.language) })
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ')}
                subtitleStyle={failed ? styles.failedText : undefined}
                numberOfLinesTitle={1}
                showDivider={index < visible.length - 1}
                disabled={busy !== null}
                onPress={() => setOpenId(event.id)}
                leading={
                  <View style={styles.rowIcon}>
                    <Smartphone size={18} color={failed ? theme.errorText : theme.textSecondary} />
                  </View>
                }
              />
            );
          })}
        </AppListGroup>
      )}

      <LocalItemDetail
        item={openItem}
        status={openItem ? statusOf(openItem) : ''}
        cloudName={cloud?.name}
        busy={busy !== null}
        onClose={() => setOpenId(null)}
        onResend={resendOne}
        onDelete={item => {
          setDeleteItem(item);
          setOpenId(null);
        }}
        onAddConnection={() => {
          setOpenId(null);
          onAddConnection();
        }}
        onSaved={onChanged}
      />
      <ConfirmDialog
        visible={deleteItem !== null}
        title={t('evesense.queue.deleteTitle')}
        message={t('evesense.queue.deleteMessage')}
        confirmText={t('evesense.queue.delete')}
        cancelText={t('common.cancel')}
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setDeleteItem(null)}
      />
    </View>
  );
};
