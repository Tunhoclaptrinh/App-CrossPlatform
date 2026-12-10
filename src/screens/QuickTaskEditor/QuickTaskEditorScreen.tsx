import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import type { NavigationAction } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Eye, RotateCcw, Trash2 } from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppInput,
  AppSelect,
  AppSwitch,
  AppText,
  ConfirmDialog,
  AppScreenLayout,
  AppCard,
  AppDivider,
  AppListGroup,
  AppListItem,
} from '@/components';
import { BorderRadius } from '@/constants';
import {
  getEveSenseTemplate,
  QUICK_TASK_NAME_MAX_LENGTH,
} from '@/constants/evesenseTemplates';
import { useAppStore, useThemeMode } from '@/hooks';
import type { QuickTaskSettings } from '@/types/evesense';
import { QuickTaskError, quickTaskSettingsSchema } from '@/utils/evesense';
import type { QuickTaskEditorScreenProps } from '@/navigation/types';
import { TaskChip } from '@/screens/EveSenseHome/components/TaskChip';
import {
  CATEGORY_COLORS,
  templatePresentation,
} from '@/screens/TemplateLibrary/presentation';
import { Disclosure, SectionLabel, SoftIcon } from '@/screens/EveSenseShared';
import { createStyles } from './styles';
import { ArchiveSettings } from './ArchiveSettings';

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
  const connections = useAppStore(state => state.connections);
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
  const boundConn = connections.find(c => c.id === draft?.connectionId);

  useEffect(() => {
    if (hydration !== 'ready' || !template || missingTask || draft) return;
    const initial: QuickTaskSettings = existing
      ? {
          name: existing.name,
          pinned: existing.pinned,
          reviewBeforeRun: existing.reviewBeforeRun,
          includeNote: existing.includeNote,
          feedbackEnabled: existing.feedbackEnabled,
          connectionId: existing.connectionId,
          archive: existing.archive,
        }
      : {
          name: t(`evesense.templates.${template.id}.title`),
          ...template.defaults,
          connectionId: undefined,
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

  const { Icon: PreviewIcon, category: previewCategory } = templatePresentation(
    template?.id ?? 'expense',
  );
  return (
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.content}
      header={{
        title: t(taskId ? 'evesense.editTask' : 'evesense.newTask'),
        subtitle: template
          ? t(`evesense.templates.${template.id}.title`)
          : undefined,
        showBack: true,
        backStyle: 'circle',
        backTitle: t('common.back'),
        onBack: navigation.goBack,
        rightAction: draft?.pinned ? (
          <AppBadge
            label={t('evesense.pin')}
            variant="warning"
            size="sm"
            shape="pill"
          />
        ) : undefined,
      }}
      footer={
        hydration === 'ready' &&
        template &&
        !missingTask &&
        draft && (
          <>
            {error && (
              <AppText accessibilityRole="alert" style={styles.error}>
                {t(`evesense.${error}`)}
              </AppText>
            )}
            <AppButton
              title={t(taskId ? 'evesense.saveChanges' : 'evesense.saveTask')}
              testID="save-quick-task"
              borderRadius={BorderRadius.pill}
              loading={saving}
              onPress={save}
            />
          </>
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
          <View style={styles.previewRow}>
            <AppText style={styles.previewEyebrow}>
              {t('evesense.editor.previewEyebrow')}
            </AppText>
            <TaskChip
              testID="quick-task-preview"
              title={
                draft.name.trim() ||
                t(`evesense.templates.${template.id}.title`)
              }
              icon={PreviewIcon}
              color={CATEGORY_COLORS[previewCategory] ?? theme.primary}
              accessibilityLabel={t('evesense.editor.previewEyebrow')}
            />
            <View style={styles.previewInfo}>
              <AppText style={styles.previewHint}>
                {t('evesense.editor.previewHint')}
              </AppText>
              <AppBadge
                label={
                  boundConn
                    ? `${boundConn.name} (${boundConn.provider.toUpperCase()})`
                    : t('evesense.deviceOnly', 'Trên thiết bị')
                }
                variant={boundConn ? 'info' : 'neutral'}
                size="sm"
                shape="pill"
              />
            </View>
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
          <AppSelect<string>
            label={t('evesense.connections.destination', 'Đích tự động hóa')}
            placeholder={t(
              'evesense.connections.defaultDestination',
              'Mặc định (Trên thiết bị)',
            )}
            value={draft.connectionId || ''}
            options={[
              {
                value: '',
                label: t(
                  'evesense.connections.defaultDestination',
                  'Mặc định (Trên thiết bị)',
                ),
                sublabel: t('evesense.deviceOnly', 'Trên thiết bị'),
              },
              ...connections.map(c => ({
                value: c.id,
                label: `[${c.provider.toUpperCase()}] ${c.name}`,
                sublabel: c.webhookUrl,
              })),
            ]}
            disabled={saving}
            onSelect={value =>
              setDraft({ ...draft, connectionId: value || undefined })
            }
          />
          <SectionLabel>{t('evesense.editor.whenRun')}</SectionLabel>
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
            <AppSwitch
              label={t('evesense.pinLabel')}
              sublabel={t('evesense.pinDescription')}
              accessibilityLabel={t('evesense.pinLabel')}
              value={draft.pinned}
              disabled={saving}
              onValueChange={pinned => setDraft({ ...draft, pinned })}
            />
            <AppDivider />
            <AppSwitch
              label={t('evesense.reviewLabel')}
              sublabel={t(
                template.requiresReview
                  ? template.defaults.archive
                    ? 'evesense.archive.reviewRequired'
                    : 'evesense.reviewRequired'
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
                <AppDivider />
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
            <AppDivider />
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
          </AppCard>
          {draft.archive && <ArchiveSettings value={draft.archive} disabled={saving}
            onChange={archive => setDraft({ ...draft, archive })} />}
          <SectionLabel>{t('evesense.editor.configuration')}</SectionLabel>
          <Disclosure testID="toggle-config-preview" icon={Eye} title={t('evesense.previewTitle')}>
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
            <View style={styles.spread}>
              <AppText variant="subtitle">{t('evesense.previewTitle')}</AppText>
              <AppBadge
                label={
                  boundConn
                    ? boundConn.provider.toUpperCase()
                    : t('evesense.deviceOnly', 'Thiết bị')
                }
                variant={boundConn ? 'info' : 'neutral'}
                size="sm"
                shape="pill"
              />
            </View>
            <AppText variant="h3">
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
            <AppText
              variant="caption"
              color={boundConn ? theme.primary : theme.textSecondary}
            >
              {boundConn
                ? `${t('evesense.connections.destination', 'Đích gửi')}: ${boundConn.name} (${boundConn.webhookUrl})`
                : t('evesense.deviceProcessNotice')}
            </AppText>
          </AppCard>
          </Disclosure>
          <AppListGroup surface="theme">
            <AppListItem
              testID="reset-quick-task"
              title={t('evesense.resetDefaults')}
              disabled={saving}
              showChevron={false}
              showDivider={Boolean(taskId)}
              leading={<SoftIcon icon={RotateCcw} />}
              onPress={() => {
                setDraft({
                  name: t(`evesense.templates.${template.id}.title`),
                  ...template.defaults,
                });
                setNameError(false);
              }}
            />
            {taskId ? (
              <AppListItem
                testID="delete-quick-task"
                title={t('evesense.deleteTask')}
                destructive
                disabled={saving}
                showChevron={false}
                showDivider={false}
                leading={<SoftIcon icon={Trash2} />}
                onPress={() => setDialog('delete')}
              />
            ) : null}
          </AppListGroup>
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
    </AppScreenLayout>
  );
};
