import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import type { NavigationAction } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  AppBadge,
  AppButton,
  AppCard,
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
import type { QuickTaskSettings } from '@/types/evesense';
import { QuickTaskError, quickTaskSettingsSchema } from '@/utils/evesense';
import type { QuickTaskEditorScreenProps } from '@/navigation/types';
import { createStyles } from './styles';

export const QuickTaskEditorScreen: React.FC<QuickTaskEditorScreenProps> = ({
  navigation,
  route,
}) => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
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
    if (completed) navigation.popTo('EveSenseHome');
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
    <ScreenWrapper scrollable contentContainerStyle={styles.content}>
      <AppHeader
        title={t(taskId ? 'evesense.editTask' : 'evesense.newTask')}
        showBack
        backTitle={t('common.back')}
        onBack={navigation.goBack}
      />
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
          <AppText color={theme.textSecondary}>
            {t(`evesense.templates.${template.id}.summary`)}
          </AppText>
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
          <View style={styles.section}>
            <AppSwitch
              label={t('evesense.pinLabel')}
              sublabel={t('evesense.pinDescription')}
              accessibilityLabel={t('evesense.pinLabel')}
              value={draft.pinned}
              disabled={saving}
              onValueChange={pinned => setDraft({ ...draft, pinned })}
            />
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
            )}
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
          <AppCard style={styles.card}>
            <AppText variant="h3">{t('evesense.previewTitle')}</AppText>
            <AppText variant="title">
              {draft.name.trim() ||
                t(`evesense.templates.${template.id}.title`)}
            </AppText>
            {template.requiredInputs.map(input => (
              <AppText key={input}>{t(`evesense.inputs.${input}`)}</AppText>
            ))}
            {draft.includeNote && (
              <AppText>{t('evesense.optionalNote')}</AppText>
            )}
            <AppText>
              {t(
                draft.reviewBeforeRun
                  ? 'evesense.previewReviewOn'
                  : 'evesense.previewReviewOff',
              )}
            </AppText>
            <AppText color={theme.textSecondary}>
              {t(`evesense.templates.${template.id}.destination`)}
            </AppText>
            <AppBadge
              label={t('evesense.configurationOnly')}
              variant="warning"
            />
            <AppText color={theme.textSecondary}>
              {t(`evesense.templates.${template.id}.pending`)}
            </AppText>
          </AppCard>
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
          <AppButton
            title={t('evesense.resetDefaults')}
            variant="outline"
            disabled={saving}
            onPress={() => {
              setDraft({
                name: t(`evesense.templates.${template.id}.title`),
                ...template.defaults,
              });
              setNameError(false);
            }}
          />
          <AppButton
            title={t('common.cancel')}
            variant="ghost"
            disabled={saving}
            onPress={navigation.goBack}
          />
          {taskId && (
            <AppButton
              title={t('evesense.deleteTask')}
              variant="danger"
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
