import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { plannedSend } from '@/services/evesense/captureText';
import { CloudUpload, Plus, Smartphone, Trash2 } from 'lucide-react-native';
import {
  AppActionSheet,
  AppBadge,
  AppCard,
  AppListGroup,
  AppListItem,
  AppText,
  ConfirmDialog,
  CupertinoIconTile,
  EmptyState,
} from '@/components';
import { Palette } from '@/constants';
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
import { createStyles } from './styles';

export interface LocalQueuePanelProps {
  events: QueuedOfflineEvent[];
  /** Re-read the queue after a send or delete. */
  onChanged: () => void | Promise<void>;
  onAddConnection: () => void;
}

/**
 * Captures still on this device: send one or all to the cloud, or delete one.
 * Sending never duplicates an item; deleting asks first because it is permanent.
 */
export const LocalQueuePanel: React.FC<LocalQueuePanelProps> = ({
  events,
  onChanged,
  onAddConnection,
}) => {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const tasks = useAppStore(state => state.quickTasks);
  const connections = useAppStore(state => state.connections);
  const cloud = pickResendConnection(connections);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [sheetItem, setSheetItem] = useState<QueuedOfflineEvent | null>(null);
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
      default:
        return t('evesense.queue.noConnection');
    }
  };

  const resendOne = async (item: QueuedOfflineEvent) => {
    setSheetItem(null);
    setBusy(item.id);
    setMessage('');
    try {
      const outcome = await resendQueuedEvent(item, tasks, connections);
      if (outcome.status === 'sent') haptics.success();
      setMessage(describe(item, outcome));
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
      setMessage(t('evesense.queue.deleted'));
    } catch {
      setMessage(t('evesense.queue.deleteError'));
    }
    await onChanged();
  };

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
      <AppCard surface="theme" shadow="none" gap="sm" testID="device-empty">
        <EmptyState
          size="sm"
          icon={<Smartphone size={28} color={theme.primary} />}
          title={t('evesense.activity.deviceEmptyTitle')}
          description={t('evesense.activity.deviceEmptyHint')}
        />
        {messageLine}
      </AppCard>
    );
  }

  return (
    <View style={styles.root}>
      <AppCard surface="theme" shadow="none" gap="sm" testID="local-queue-bar">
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
      </AppCard>

      <AppListGroup surface="theme">
        {events.map((event, index) => {
          const localOnly = Boolean(event.localResult?.localOnly);
          const failed = event.status === 'failed';
          const autoRetry = event.status === 'pending' && !localOnly && Boolean(event.nextAttemptAt);
          // A send the user planned has not failed yet, so it is not a "retry".
          const waiting = autoRetry ? plannedSend(event) : null;
          const planned = waiting && (waiting === 'scheduled' ? 'evesense.queue.scheduledAt' : 'evesense.queue.waitingWifi');
          return (
            <AppListItem
              key={event.id}
              testID={`local-event-${event.id}`}
              title={event.payload.note || event.taskName}
              subtitle={
                event.status === 'syncing'
                  ? t('evesense.queue.syncing')
                  : failed
                  ? event.lastHttpStatus
                    ? t('evesense.queue.failedHttp', { status: event.lastHttpStatus })
                    : t('evesense.queue.failedTimes', { count: event.retryCount })
                  : autoRetry
                  ? t(planned ?? 'evesense.queue.autoRetry', {
                      time: new Date(event.nextAttemptAt!).toLocaleTimeString(i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' }),
                      attempt: (event.autoAttempts ?? 0) + 1,
                      max: MAX_AUTO_ATTEMPTS,
                    })
                  : t(localOnly ? 'evesense.router.savedLocally' : 'evesense.router.queuedLocally')
              }
              numberOfLinesTitle={1}
              showDivider={index < events.length - 1}
              disabled={busy !== null}
              onPress={() => setSheetItem(event)}
              leading={
                <CupertinoIconTile
                  icon={Smartphone}
                  baseColor={
                    failed ? Palette.rose[500] : localOnly ? Palette.emerald[600] : Palette.amber[600]
                  }
                  size="sm"
                />
              }
              trailing={
                <AppBadge
                  label={
                    busy === event.id
                      ? '…'
                      : t(`evesense.router.intents.${event.payload.inferredIntent ?? 'auto'}`)
                  }
                  variant="neutral"
                  size="sm"
                  shape="pill"
                />
              }
            />
          );
        })}
      </AppListGroup>

      <AppActionSheet
        visible={sheetItem !== null}
        onClose={() => setSheetItem(null)}
        title={t('evesense.queue.actionsTitle')}
        message={sheetItem ? sheetItem.payload.note || sheetItem.taskName : undefined}
        cancelLabel={t('common.cancel')}
        actions={[
          {
            id: 'resend',
            label: t('evesense.queue.resend'),
            description: cloud ? cloud.name : t('evesense.queue.noConnection'),
            icon: <CloudUpload size={18} color={theme.primary} />,
            disabled: !cloud,
            onPress: () => sheetItem && resendOne(sheetItem),
          },
          {
            id: 'delete',
            label: t('evesense.queue.delete'),
            icon: <Trash2 size={18} color={theme.error} />,
            destructive: true,
            onPress: () => {
              setDeleteItem(sheetItem);
              setSheetItem(null);
            },
          },
        ]}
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
