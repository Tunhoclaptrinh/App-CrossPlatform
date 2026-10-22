import React, { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  CalendarDays,
  Package,
  Receipt,
  LayoutGrid,
  Pin,
  PinOff,
  Plus,
} from 'lucide-react-native';
import { AppButton, AppHeader, AppText, ScreenWrapper } from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { Colors, Spacing } from '@/constants';
import type { EveSenseHomeScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const EveSenseHomeScreen: React.FC<EveSenseHomeScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = createStyles(theme, isDark);
  const tasks = useAppStore(state => state.quickTasks);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const [managing, setManaging] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [writeError, setWriteError] = useState(false);
  const update = async (operation: () => Promise<void>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setWriteError(false);
    try {
      await operation();
    } catch {
      setWriteError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  return (
    <ScreenWrapper
      scrollable
      disableMeshBackground
      backgroundColor={Colors[isDark ? 'dark' : 'light'].background}
      edges={['left', 'right']}
      contentContainerStyle={styles.content}
      header={
        <AppHeader
          title={t('evesense.hubTitle')}
          titleAlign="left"
          variant="standard"
          backgroundColor={Colors[isDark ? 'dark' : 'light'].card}
          rightAction={
            <AppButton
              title={t('evesense.add')}
              size="sm"
              variant="tonal"
              leftIcon={<Plus />}
              testID="open-template-library"
              disabled={hydration !== 'ready' || busy}
              onPress={() => navigation.navigate('TemplateLibrary')}
            />
          }
        />
      }
    >
      {hydration === 'loading' && (
        <ActivityIndicator
          accessibilityLabel={t('common.loading')}
          color={theme.primary}
        />
      )}
      {hydration === 'error' && (
        <View style={styles.card}>
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </View>
      )}
      {writeError && (
        <AppText accessibilityRole="alert" style={styles.error}>
          {t('evesense.storageError')}
        </AppText>
      )}
      {hydration === 'ready' && tasks.length === 0 && (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <LayoutGrid size={Spacing.xxl} color={theme.primary} />
          </View>
          <AppText variant="h3" style={styles.emptyText}>
            {t('evesense.emptyTitle')}
          </AppText>
          <AppText color={theme.textSecondary} style={styles.emptyText}>
            {t('evesense.emptyDescription')}
          </AppText>
          <AppButton
            title={t('evesense.chooseTemplate')}
            onPress={() => navigation.navigate('TemplateLibrary')}
          />
        </View>
      )}
      {hydration === 'ready' && tasks.length > 0 && (
        <>
          <View style={styles.spread}>
            <AppText color={theme.textSecondary}>
              {t('evesense.taskCount', { count: tasks.length })}
            </AppText>
            <AppButton
              title={t(managing ? 'evesense.done' : 'evesense.organize')}
              variant="ghost"
              size="sm"
              onPress={() => setManaging(!managing)}
              disabled={busy}
            />
          </View>
          {[true, false].map(pinned => {
            const group = tasks.filter(task => task.pinned === pinned);
            if (!group.length) return null;
            return (
              <View key={String(pinned)} style={styles.section}>
                <AppText variant="subtitle" color={theme.textSecondary}>
                  {t(pinned ? 'evesense.pinnedTasks' : 'evesense.otherTasks', {
                    count: group.length,
                  })}
                </AppText>
                {group.map((task, index) => {
                  const Icon =
                    task.templateId === 'expense'
                      ? Receipt
                      : task.templateId === 'inventory'
                      ? Package
                      : CalendarDays;
                  return (
                    <View key={task.id} style={styles.card}>
                      <Pressable
                        style={styles.row}
                        accessibilityRole="button"
                        accessibilityLabel={t('evesense.editNamedTask', {
                          name: task.name,
                        })}
                        testID={`edit-task-${task.id}`}
                        disabled={busy}
                        onPress={() =>
                          navigation.navigate('QuickTaskEditor', {
                            templateId: task.templateId,
                            taskId: task.id,
                          })
                        }
                      >
                        <View style={styles.icon}>
                          <Icon size={Spacing.xl} color={theme.primary} />
                        </View>
                        <View style={styles.grow}>
                          <AppText variant="subtitle">{task.name}</AppText>
                          <AppText
                            variant="caption"
                            color={theme.textSecondary}
                          >
                            {t(`evesense.templates.${task.templateId}.title`)}
                          </AppText>
                          <AppText variant="caption" color={theme.textTertiary}>
                            {t('evesense.configurationOnly')}
                          </AppText>
                        </View>
                        <ChevronRight
                          size={Spacing.lg}
                          color={theme.textTertiary}
                        />
                      </Pressable>
                      {managing && (
                        <>
                          <View style={styles.divider} />
                          <View style={styles.spread}>
                            <AppButton
                              title={t(
                                pinned ? 'evesense.unpin' : 'evesense.pin',
                              )}
                              size="sm"
                              variant="ghost"
                              leftIcon={pinned ? <PinOff /> : <Pin />}
                              disabled={busy}
                              onPress={() =>
                                update(() =>
                                  useAppStore
                                    .getState()
                                    .setQuickTaskPinned(task.id, !pinned),
                                )
                              }
                            />
                            <View style={styles.row}>
                              <AppButton
                                accessibilityLabel={t('evesense.moveUp', {
                                  name: task.name,
                                })}
                                leftIcon={<ArrowUp />}
                                size="sm"
                                variant="ghost"
                                disabled={busy || index === 0}
                                onPress={() =>
                                  update(() =>
                                    useAppStore
                                      .getState()
                                      .moveQuickTask(task.id, -1),
                                  )
                                }
                              />
                              <AppButton
                                accessibilityLabel={t('evesense.moveDown', {
                                  name: task.name,
                                })}
                                leftIcon={<ArrowDown />}
                                size="sm"
                                variant="ghost"
                                disabled={busy || index === group.length - 1}
                                onPress={() =>
                                  update(() =>
                                    useAppStore
                                      .getState()
                                      .moveQuickTask(task.id, 1),
                                  )
                                }
                              />
                            </View>
                          </View>
                        </>
                      )}
                    </View>
                  );
                })}
              </View>
            );
          })}
        </>
      )}
    </ScreenWrapper>
  );
};
