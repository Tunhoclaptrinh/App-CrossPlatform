import React, { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Pin,
  PinOff,
  Plus,
  Settings2,
} from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  ScreenWrapper,
} from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { getEveSenseTemplate } from '@/constants/evesenseTemplates';
import { Spacing } from '@/constants';
import type { EveSenseHomeScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const EveSenseHomeScreen: React.FC<EveSenseHomeScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useThemeMode();
  const styles = createStyles(theme);
  const tasks = useAppStore(state => state.quickTasks);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const language = useAppStore(state => state.language);
  const [busy, setBusy] = useState(false);
  const [writeError, setWriteError] = useState(false);

  const update = async (operation: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setWriteError(false);
    try {
      await operation();
    } catch {
      setWriteError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenWrapper scrollable contentContainerStyle={styles.content}>
      <AppHeader
        title={t('evesense.brand')}
        subtitle={t('evesense.hubTitle')}
        titleAlign="left"
      />
      <View style={styles.section}>
        <AppText style={styles.hero}>{t('evesense.hubHeadline')}</AppText>
        <AppText color={theme.textSecondary}>
          {t('evesense.hubSubtitle')}
        </AppText>
        <AppButton
          title={t('evesense.addTask')}
          leftIcon={<Plus />}
          testID="open-template-library"
          disabled={hydration !== 'ready' || busy}
          onPress={() => navigation.navigate('TemplateLibrary')}
        />
      </View>
      {hydration === 'loading' && (
        <ActivityIndicator
          accessibilityLabel={t('common.loading')}
          color={theme.primary}
        />
      )}
      {hydration === 'error' && (
        <AppCard style={styles.card}>
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </AppCard>
      )}
      {writeError && (
        <AppText accessibilityRole="alert" style={styles.error}>
          {t('evesense.storageError')}
        </AppText>
      )}
      {hydration === 'ready' && tasks.length === 0 && (
        <EmptyState
          title={t('evesense.emptyTitle')}
          description={t('evesense.emptyDescription')}
          icon={<BookOpen size={Spacing.xxxl} color={theme.primary} />}
          actionText={t('evesense.templatesTitle')}
          onActionPress={() => navigation.navigate('TemplateLibrary')}
        />
      )}
      {hydration === 'ready' &&
        [true, false].map(pinned => {
          const group = tasks.filter(task => task.pinned === pinned);
          if (!group.length) return null;
          return (
            <View key={String(pinned)} style={styles.section}>
              <AppText variant="h3">
                {t(pinned ? 'evesense.pinnedTasks' : 'evesense.otherTasks', {
                  count: group.length,
                })}
              </AppText>
              {group.map((task, index) => (
                <AppCard key={task.id} style={styles.card}>
                  <AppText variant="title">{task.name}</AppText>
                  <AppText color={theme.textSecondary}>
                    {t(`evesense.templates.${task.templateId}.title`)}
                  </AppText>
                  <View style={styles.row}>
                    <AppBadge
                      label={t(
                        getEveSenseTemplate(task.templateId)?.handler ===
                          'gateway'
                          ? 'evesense.requiresConnection'
                          : 'evesense.deviceOnly',
                      )}
                      variant="neutral"
                    />
                    <AppBadge
                      label={t('evesense.configurationOnly')}
                      variant="warning"
                    />
                  </View>
                  <AppText color={theme.textSecondary}>
                    {t(`evesense.templates.${task.templateId}.pending`)}
                  </AppText>
                  <AppButton
                    title={t('evesense.editTask')}
                    variant="tonal"
                    leftIcon={<Settings2 />}
                    testID={`edit-task-${task.id}`}
                    disabled={busy}
                    onPress={() =>
                      navigation.navigate('QuickTaskEditor', {
                        templateId: task.templateId,
                        taskId: task.id,
                      })
                    }
                  />
                  <View style={styles.row}>
                    <AppButton
                      title={t(pinned ? 'evesense.unpin' : 'evesense.pin')}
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
                    <AppButton
                      accessibilityLabel={t('evesense.moveUp', {
                        name: task.name,
                      })}
                      leftIcon={<ChevronUp />}
                      variant="ghost"
                      disabled={busy || index === 0}
                      onPress={() =>
                        update(() =>
                          useAppStore.getState().moveQuickTask(task.id, -1),
                        )
                      }
                    />
                    <AppButton
                      accessibilityLabel={t('evesense.moveDown', {
                        name: task.name,
                      })}
                      leftIcon={<ChevronDown />}
                      variant="ghost"
                      disabled={busy || index === group.length - 1}
                      onPress={() =>
                        update(() =>
                          useAppStore.getState().moveQuickTask(task.id, 1),
                        )
                      }
                    />
                  </View>
                </AppCard>
              ))}
            </View>
          );
        })}
      <View style={styles.row}>
        <AppButton
          title={t('evesense.toggleTheme')}
          variant="outline"
          onPress={toggleTheme}
          disabled={hydration !== 'ready' || busy}
        />
        <AppButton
          title={t('evesense.changeLanguage')}
          variant="outline"
          disabled={hydration !== 'ready' || busy}
          onPress={() =>
            useAppStore.getState().setLanguage(language === 'vi' ? 'en' : 'vi')
          }
        />
        {__DEV__ && (
          <AppButton
            title={t('evesense.baseShowcase')}
            variant="ghost"
            disabled={hydration !== 'ready' || busy}
            onPress={() => navigation.navigate('Home')}
          />
        )}
      </View>
    </ScreenWrapper>
  );
};
