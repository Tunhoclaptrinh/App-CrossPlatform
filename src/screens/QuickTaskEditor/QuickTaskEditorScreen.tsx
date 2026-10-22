import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import type { NavigationAction } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  AppBadge,
  AppButton,
  AppHeader,
  AppInput,
  AppSwitch,
  AppText,
  ConfirmDialog,
  ScreenWrapper,
} from '@/components';
import {
  getEveSenseTemplate,
  QUICK_TASK_NAME_MAX_LENGTH,
} from '@/constants/evesenseTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import { Colors } from '@/constants';
import type { QuickTaskSettings } from '@/types/evesense';
import { QuickTaskError, quickTaskSettingsSchema } from '@/utils/evesense';
import type { QuickTaskEditorScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const QuickTaskEditorScreen: React.FC<QuickTaskEditorScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = createStyles(theme, isDark);
  const { templateId, taskId } = route.params;
  const template = getEveSenseTemplate(templateId);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const existing = useAppStore(state =>
    state.quickTasks.find(task => task.id === taskId),
  );
  const [draft, setDraft] = useState<QuickTaskSettings | null>(null);
  const [original, setOriginal] = useState<QuickTaskSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);
  const [completed, setCompleted] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'discard' | 'delete' | null>(null);
  const [leaveAction, setLeaveAction] = useState<NavigationAction | null>(null);
  const missingTask =
    !!taskId && (!existing || existing.templateId !== templateId);
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(original);

  useEffect(() => {
    if (hydration !== 'ready' || !template || missingTask || draft) return;
    const initial: QuickTaskSettings = existing
      ? {
          name: existing.name,
          pinned: existing.pinned,
          reviewBeforeRun: existing.reviewBeforeRun,
          includeNote: existing.includeNote,
          feedbackEnabled: existing.feedbackEnabled,
        }
      : {
          name: t(`evesense.templates.${template.id}.title`),
          ...template.defaults,
        };
    setDraft(initial);
    setOriginal(initial);
  }, [draft, existing, hydration, missingTask, t, template]);

  usePreventRemove(!completed && (dirty || saving), ({ data }) => {
    if (saving) return;
    setLeaveAction(data.action);
    setDialog('discard');
  });

  useEffect(() => {
    if (completed) navigation.popTo('MainTabs', { screen: 'EveSenseHome' });
  }, [completed, navigation]);

  const save = async () => {
    if (!draft || submitting.current) return;
    const parsed = quickTaskSettingsSchema.safeParse(draft);
    if (!parsed.success) {
      setNameError(true);
      return;
    }
    setNameError(false);
    setError(null);
    submitting.current = true;
    setSaving(true);
    try {
      await useAppStore
        .getState()
        .saveQuickTask({ templateId, taskId, settings: parsed.data });
      setCompleted(true);
    } catch (cause) {
      setError(
        cause instanceof QuickTaskError && cause.code === 'notFound'
          ? 'notFound'
          : 'storageError',
      );
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!taskId || submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError(null);
    try {
      await useAppStore.getState().removeQuickTask(taskId);
      setDialog(null);
      setCompleted(true);
    } catch {
      setDialog(null);
      setError('storageError');
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  };

  return (
    <ScreenWrapper
      scrollable
      disableMeshBackground
      backgroundColor={Colors[isDark ? 'dark' : 'light'].background}
      edges={['left', 'right', 'bottom']}
      contentContainerStyle={styles.content}
      header={
        <AppHeader
          title={t(taskId ? 'evesense.editTask' : 'evesense.newTask')}
          titleAlign="left"
          variant="standard"
          backgroundColor={Colors[isDark ? 'dark' : 'light'].card}
          showBack
          backTitle={t('common.back')}
          onBack={navigation.goBack}
        />
      }
      footer={
        hydration === 'ready' &&
        template &&
        !missingTask &&
        draft && (
          <View style={styles.footer}>
            {error && (
              <AppText accessibilityRole="alert" style={styles.error}>
                {t(`evesense.${error}`)}
              </AppText>
            )}
            <AppButton
              title={t(taskId ? 'evesense.saveChanges' : 'evesense.saveTask')}
              testID="save-quick-task"
              loading={saving}
              onPress={save}
            />
          </View>
        )
      }
    >
      {hydration === 'loading' && (
        <ActivityIndicator
          accessibilityLabel={t('common.loading')}
          color={theme.primary}
        />
      )}
      {hydration === 'error' && (
        <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
      )}
      {hydration === 'ready' && (!template || missingTask) && (
        <AppText accessibilityRole="alert">{t('evesense.notFound')}</AppText>
      )}
      {hydration === 'ready' && template && !missingTask && draft && (
        <>
          <View style={styles.row}>
            <AppText variant="subtitle" color={theme.textSecondary}>
              {t(`evesense.templates.${template.id}.title`)}
            </AppText>
            <AppBadge
              label={t('evesense.configurationOnly')}
              variant="neutral"
            />
          </View>
          <AppInput
            label={t('evesense.nameLabel')}
            accessibilityLabel={t('evesense.nameLabel')}
            testID="quick-task-name"
            value={draft.name}
            maxLength={QUICK_TASK_NAME_MAX_LENGTH}
            disabled={saving}
            error={
              nameError
                ? t('evesense.nameError', { max: QUICK_TASK_NAME_MAX_LENGTH })
                : undefined
            }
            onChangeText={name => {
              setDraft({ ...draft, name });
              setNameError(false);
            }}
          />
          <View style={styles.card}>
            <AppSwitch
              label={t('evesense.pinLabel')}
              sublabel={t('evesense.pinDescription')}
              accessibilityLabel={t('evesense.pinLabel')}
              value={draft.pinned}
              disabled={saving}
              onValueChange={pinned => setDraft({ ...draft, pinned })}
            />
            <View style={styles.divider} />
            <AppSwitch
              label={t('evesense.reviewLabel')}
              sublabel={t(
                template.requiresReview
                  ? 'evesense.reviewRequired'
                  : 'evesense.reviewDescription',
              )}
              accessibilityLabel={t('evesense.reviewLabel')}
              value={draft.reviewBeforeRun}
              disabled={saving || template.requiresReview}
              onValueChange={reviewBeforeRun =>
                setDraft({ ...draft, reviewBeforeRun })
              }
            />
            {template.allowsNote && (
              <>
                <View style={styles.divider} />
                <AppSwitch
                  label={t('evesense.noteLabel')}
                  sublabel={t('evesense.noteDescription')}
                  accessibilityLabel={t('evesense.noteLabel')}
                  value={draft.includeNote}
                  disabled={saving}
                  onValueChange={includeNote =>
                    setDraft({ ...draft, includeNote })
                  }
                />
              </>
            )}
            <View style={styles.divider} />
            <AppSwitch
              label={t('evesense.feedbackLabel')}
              sublabel={t('evesense.feedbackDescription')}
              accessibilityLabel={t('evesense.feedbackLabel')}
              value={draft.feedbackEnabled}
              disabled={saving}
              onValueChange={feedbackEnabled =>
                setDraft({ ...draft, feedbackEnabled })
              }
            />
          </View>
          <View style={styles.card}>
            <AppText variant="subtitle">{t('evesense.previewTitle')}</AppText>
            <AppText>
              {draft.name.trim() ||
                t(`evesense.templates.${template.id}.title`)}
            </AppText>
            <AppText color={theme.textSecondary}>
              {t(
                draft.reviewBeforeRun
                  ? 'evesense.previewReviewOn'
                  : 'evesense.previewReviewOff',
              )}
            </AppText>
            <AppText variant="caption" color={theme.textSecondary}>
              {t(`evesense.templates.${template.id}.pending`)}
            </AppText>
          </View>
          <AppButton
            title={t('evesense.resetDefaults')}
            variant="ghost"
            disabled={saving}
            onPress={() => {
              setDraft({
                name: t(`evesense.templates.${template.id}.title`),
                ...template.defaults,
              });
              setNameError(false);
            }}
          />
          {taskId && (
            <AppButton
              title={t('evesense.deleteTask')}
              variant="outline"
              disabled={saving}
              onPress={() => setDialog('delete')}
            />
          )}
        </>
      )}
      <ConfirmDialog
        visible={dialog !== null}
        title={t(
          dialog === 'delete'
            ? 'evesense.deleteTitle'
            : 'evesense.discardTitle',
        )}
        message={t(
          dialog === 'delete'
            ? 'evesense.deleteMessage'
            : 'evesense.discardMessage',
        )}
        confirmText={t(
          dialog === 'delete' ? 'evesense.deleteTask' : 'evesense.discard',
        )}
        cancelText={t('evesense.keepEditing')}
        destructive
        loading={saving}
        onCancel={() => setDialog(null)}
        onConfirm={() => {
          if (dialog === 'delete') return remove();
          else if (leaveAction) {
            setDialog(null);
            navigation.dispatch(leaveAction);
          }
        }}
      />
    </ScreenWrapper>
  );
};
