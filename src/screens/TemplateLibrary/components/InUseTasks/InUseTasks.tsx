import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Link2, Plus, Zap } from 'lucide-react-native';
import { AppBadge, AppButton, AppCard, AppListItem, AppText, EmptyState } from '@/components';
import type { AppBadgeVariant } from '@/components/common/AppBadge/types';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import { BorderRadius } from '@/constants';
import { matchesSettings } from '@/screens/EveSenseSettings/settingsSearch';
import { useAppStore, useThemeMode, useToast } from '@/hooks';
import { ProviderMark, PROVIDERS, webhookHost } from '@/screens/EveSenseSettings/components/ConnectionOverview/ProviderMark';
import { offlineQueue, type QueuedOfflineEvent } from '@/services/evesense';
import { dispatchHistory, type DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { taskUsages, type TaskUsage } from '@/services/evesense/taskUsage';
import type { QuickTask } from '@/types/evesense';
import type { TaskUsageState } from '@/services/evesense/taskUsage';
import { CATEGORY_COLORS, templatePresentation } from '../../presentation';
import { TemplateThumb } from '../TemplateThumb/TemplateThumb';
import { createDotStyles, createStyles } from './styles';

const STATE_BADGE: Record<TaskUsageState, AppBadgeVariant> = {
  ok: 'success',
  queued: 'warning',
  error: 'error',
  revoked: 'error',
  missing: 'error',
  untested: 'neutral',
};

/** The user's saved tasks as routes: what they say, which task picks it up, where it is sent. */
export const InUseTasks: React.FC<{
  onEdit: (task: QuickTask) => void;
  /** Library search text: narrows the list by task name, description or template. */
  query?: string;
  onClear?: () => void;
  /** Opens the library to make another task from a template. */
  onAdd?: () => void;
}> = ({ onEdit, query = '', onClear, onAdd }) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const toast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const dots = useMemo(() => createDotStyles(theme), [theme]);
  const tasks = useAppStore(state => state.quickTasks);
  const connections = useAppStore(state => state.connections);
  const testConnection = useAppStore(state => state.testConnection);
  const [queue, setQueue] = useState<QueuedOfflineEvent[]>([]);
  const [history, setHistory] = useState<DispatchHistoryEntry[]>([]);
  const [testing, setTesting] = useState<string>();

  useFocusEffect(
    useCallback(() => {
      let alive = true;
      Promise.all([offlineQueue.getQueue().catch(() => []), dispatchHistory.read().catch(() => [])]).then(
        ([nextQueue, nextHistory]) => {
          if (!alive) return;
          setQueue(nextQueue);
          setHistory(nextHistory);
        },
      );
      return () => {
        alive = false;
      };
    }, []),
  );

  const usages = useMemo(
    () =>
      taskUsages({ tasks, connections, queue, history }).filter(({ task }) =>
        matchesSettings(query, task.name, task.description ?? '', t(`evesense.templates.${task.templateId}.title`)),
      ),
    [tasks, connections, queue, history, query, t],
  );
  if (tasks.length === 0) return null;
  if (usages.length === 0) {
    return (
      <EmptyState
        size="sm"
        title={t('evesense.inUse.noMatch')}
        description={t('evesense.inUse.noMatchHint')}
        actionText={t('evesense.clearSearch')}
        borderRadius={BorderRadius.pill}
        onActionPress={onClear}
      />
    );
  }

  const test = async (connectionId: string) => {
    if (testing) return;
    setTesting(connectionId);
    try {
      const result = await testConnection(connectionId);
      toast.show(result.success ? 'success' : 'error', result.message);
    } catch {
      toast.show('error', t('evesense.connections.testError'));
    } finally {
      setTesting(undefined);
    }
  };

  const stateText = ({ state, waiting }: TaskUsage) =>
    state === 'missing'
      ? t('evesense.inUse.missing')
      : state === 'revoked'
      ? t('evesense.device.revoked')
      : state === 'queued'
      ? t('evesense.connections.health.queued', { count: waiting })
      : t(`evesense.connections.health.${state}`);

  return (
    <View style={styles.section} testID="in-use-tasks">
      <View style={styles.list}>
        {usages.map(usage => {
          const { task, connection, state } = usage;
          const { Icon, category } = templatePresentation(task.templateId);
          const template = EVE_SENSE_TEMPLATES.find(item => item.id === task.templateId);
          return (
            <AppCard
              key={task.id}
              testID={`in-use-${task.id}`}
              variant="glass"
              surface="theme"
              shadow="sm"
              padding="sm"
              gap="sm"
              accessibilityLabel={`${t('evesense.editTask')} ${task.name}`}
              onPress={() => onEdit(task)}
            >
              <View>
                <TemplateThumb
                  icon={Icon}
                  color={CATEGORY_COLORS[category] ?? theme.primary}
                  input={template?.requiredInputs[0] ?? 'conversation'}
                  onDevice={template?.handler !== 'gateway'}
                />
                <View style={styles.stamp} testID={`in-use-state-${task.id}`}>
                  <AppBadge
                    label={stateText(usage)}
                    variant={STATE_BADGE[state]}
                    size="sm"
                    icon={<View style={[styles.stampDot, dots[state]]} />}
                  />
                </View>
              </View>

              <View style={styles.header}>
                <View style={styles.titleGroup}>
                  <AppText style={styles.name} numberOfLines={1}>{task.name}</AppText>
                  <AppText style={styles.template} numberOfLines={1}>
                    {t('evesense.inUse.template', { name: t(`evesense.templates.${task.templateId}.title`) })}
                  </AppText>
                </View>
                <ChevronRight size={18} color={theme.textTertiary} />
              </View>

              {connection ? (
                <AppListItem
                  testID={`in-use-destination-${task.id}`}
                  variant="card"
                  size="sm"
                  style={styles.route}
                  leading={<ProviderMark provider={connection.provider} />}
                  title={t('evesense.inUse.sendsTo', { name: connection.name })}
                  subtitle={`${(PROVIDERS[connection.provider] ?? PROVIDERS.custom).name}, ${webhookHost(connection.webhookUrl)}`}
                  numberOfLinesTitle={1}
                  numberOfLinesSubtitle={1}
                  showChevron={false}
                  trailing={
                    <AppButton
                      testID={`in-use-test-${task.id}`}
                      title={t('evesense.connections.testPing')}
                      variant="tonal"
                      size="sm"
                      leftIcon={<Zap size={14} color={theme.primary} />}
                      loading={testing === connection.id}
                      disabled={Boolean(testing)}
                      onPress={() => test(connection.id)}
                    />
                  }
                />
              ) : (
                <AppListItem
                  testID={`in-use-missing-${task.id}`}
                  variant="card"
                  size="sm"
                  style={styles.route}
                  leading={<Link2 size={18} color={theme.errorText} />}
                  title={t('evesense.inUse.missingHint')}
                  titleStyle={styles.missingText}
                  numberOfLinesTitle={2}
                  showChevron={false}
                  trailing={
                    <AppButton
                      testID={`in-use-add-webhook-${task.id}`}
                      title={t('evesense.inUse.addWebhook')}
                      variant="tonal"
                      size="sm"
                      onPress={() => onEdit(task)}
                    />
                  }
                />
              )}
            </AppCard>
          );
        })}
        {onAdd && !query.trim() && (
          <AppListItem
            testID="in-use-add"
            variant="glass"
            iconBox
            badgeColor={theme.primary}
            leading={<Plus size={18} color={theme.primary} strokeWidth={2.4} />}
            title={t('evesense.inUse.addTitle')}
            subtitle={t('evesense.inUse.addHint')}
            numberOfLinesSubtitle={2}
            titleStyle={styles.addTitle}
            onPress={onAdd}
          />
        )}
      </View>
    </View>
  );
};
