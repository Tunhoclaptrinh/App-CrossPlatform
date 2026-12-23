import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import type { NavigationAction } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  Eye,
  FileText,
  ListChecks,
  Pin,
  RotateCcw,
  Trash2,
  MessageSquareText,
} from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppInput,
  AppSelect,
  AppText,
  ConfirmDialog,
  AppScreenLayout,
  AppCard,
  AppListGroup,
  AppListItem,
} from '@/components';
import { BorderRadius } from '@/constants';
import {
  getEveSenseTemplate,
  QUICK_TASK_DESCRIPTION_MAX_LENGTH,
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
import {
  Disclosure,
  SectionLabel,
  SoftIcon,
  TextLinkButton,
} from '@/screens/EveSenseShared';
import {
  PROVIDERS,
  webhookHost,
} from '@/screens/EveSenseSettings/components/ConnectionOverview/ProviderMark';
import { classifyEndpoint } from '@/services/security/endpoint';
import { templateProviders } from '@/screens/TemplateDetails/TemplateDetailsScreen';
import { defaultAiConnection, isAiTemplate } from './aiDestination';
import { webhookProviderFor } from './destinationByTemplate';
import type { WebhookProvider } from './destinationByTemplate';
import { createStyles } from './styles';
import { ArchiveSettings } from './ArchiveSettings';
import { SwitchRow } from './SwitchRow';

/** A new task starts with the template's short summary as its "When to use"; the user can rewrite it. */
const templateSummary = (t: TFunction, id: string) =>
  t(`evesense.templates.${id}.summary`, { defaultValue: '' }).slice(0, QUICK_TASK_DESCRIPTION_MAX_LENGTH);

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
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [completed, setCompleted] = useState(false);
  const [nameError, setNameError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [webhook, setWebhook] = useState('');
  const [webhookError, setWebhookError] = useState(false);
  const [askProvider, setAskProvider] = useState(false);
  const [dialog, setDialog] = useState<'discard' | 'delete' | 'saveLocal' | null>(null);
  const [leaveAction, setLeaveAction] = useState<NavigationAction | null>(null);
  const missingTask =
    !!taskId && (!existing || existing.templateId !== templateId);
  const dirty = !!draft && (JSON.stringify(draft) !== JSON.stringify(original) || Boolean(webhook.trim()));
  const boundConn = connections.find(c => c.id === draft?.connectionId);
  const needsAiDestination = Boolean(template && (
    isAiTemplate(template.id) || template.id === 'ai_invoice' || template.id === 'shared_savings'
  ));
  const missingAiDestination = needsAiDestination && !webhook.trim() && (
    !boundConn || boundConn.provider === 'device' || !boundConn.webhookUrl.trim()
  );
  const providerName = (provider: keyof typeof PROVIDERS) =>
    (PROVIDERS[provider] ?? PROVIDERS.custom).name;

  useEffect(() => {
    if (hydration !== 'ready' || !template || missingTask || draft) return;
    const initial: QuickTaskSettings = existing
      ? {
          name: existing.name,
          description: existing.description,
          pinned: existing.pinned,
          reviewBeforeRun: existing.reviewBeforeRun,
          includeNote: existing.includeNote,
          feedbackEnabled: existing.feedbackEnabled,
          connectionId: existing.connectionId,
          archive: existing.archive,
        }
      : {
          name: t(`evesense.templates.${template.id}.title`),
          description: templateSummary(t, template.id),
          ...template.defaults,
          connectionId: defaultAiConnection(template.id, connections),
        };
    setDraft(initial);
    setOriginal(initial);
  }, [connections, draft, existing, hydration, missingTask, t, template]);

  usePreventRemove(!completed && (dirty || saving), ({ data }) => {
    if (saving) return;
    setLeaveAction(data.action);
    setDialog('discard');
  });

  useEffect(() => {
    if (completed) navigation.popTo('MainTabs', { screen: 'EveSenseHome' });
  }, [completed, navigation]);

  const save = async (chosen?: WebhookProvider, allowLocal = false) => {
    if (!draft || submitting.current) return;
    const parsed = quickTaskSettingsSchema.safeParse(draft);
    if (!parsed.success) {
      setNameError(true);
      return;
    }
    setNameError(false);
    setError(null);
    const url = webhook.trim();
    if (url && classifyEndpoint(url) !== 'https') {
      setWebhookError(true);
      return;
    }
    if (missingAiDestination && !allowLocal) {
      setDialog('saveLocal');
      return;
    }
    setDialog(null);
    const provider = url
      ? chosen ?? webhookProviderFor(templateProviders(templateId), url)
      : undefined;
    if (url && !provider) {
      setAskProvider(true);
      return;
    }
    setAskProvider(false);
    submitting.current = true;
    setSaving(true);
    try {
      // A pasted webhook becomes this task's own connection, so installing takes one step.
      const connectionId = url
        ? await useAppStore.getState().saveConnection({ name: parsed.data.name, provider: provider ?? 'make', webhookUrl: url })
        : parsed.data.connectionId;
      await useAppStore
        .getState()
        .saveQuickTask({ templateId, taskId, settings: { ...parsed.data, connectionId } });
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
      scrollRef={scrollRef}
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
              onPress={() => save()}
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
          <View style={styles.descriptionField}>
            <AppInput
              label={t('evesense.editor.descriptionLabel')}
              accessibilityLabel={t('evesense.editor.descriptionLabel')}
              accessibilityHint={t('evesense.editor.descriptionHint')}
              testID="task-description"
              placeholder={t('evesense.editor.descriptionPlaceholder')}
              value={draft.description ?? ''}
              maxLength={QUICK_TASK_DESCRIPTION_MAX_LENGTH}
              multiline
              disabled={saving}
              onChangeText={description => setDraft({ ...draft, description })}
            />
            <AppText style={styles.descriptionHint}>
              {t('evesense.editor.descriptionHint')}
            </AppText>
          </View>
          <AppSelect<string>
            label={t('evesense.connections.destination')}
            placeholder={t('evesense.connections.defaultDestination')}
            value={draft.connectionId || ''}
            options={[
              {
                value: '',
                label: t('evesense.connections.defaultDestination'),
                sublabel: t('evesense.deviceOnly'),
              },
              ...connections.map(c => ({
                value: c.id,
                label: c.name,
                sublabel: `${providerName(c.provider)} · ${webhookHost(
                  c.webhookUrl,
                )}`,
              })),
            ]}
            disabled={saving}
            onSelect={value =>
              setDraft({ ...draft, connectionId: value || undefined })
            }
          />
          {template.handler === 'gateway' && (!boundConn || boundConn.provider === 'device' || !boundConn.webhookUrl.trim()) && (
            <AppInput
              label={t('evesense.confirm.webhook')}
              accessibilityLabel={t('evesense.confirm.webhook')}
              testID="quick-task-webhook"
              placeholder="https://hook.eu1.make.com/…"
              value={webhook}
              autoCapitalize="none"
              autoCorrect={false}
              disabled={saving}
              error={webhookError ? t('evesense.connections.urlInvalid') : undefined}
              onChangeText={value => {
                setWebhook(value);
                setWebhookError(false);
                setAskProvider(false);
              }}
            />
          )}
          {askProvider && (
            <View style={styles.providerAsk} testID="webhook-provider-ask">
              <AppText style={styles.providerAskText}>
                {t('evesense.editor.pickProvider')}
              </AppText>
              <TextLinkButton
                title="Make"
                testID="webhook-provider-make"
                onPress={() => save('make')}
              />
              <TextLinkButton
                title="n8n"
                testID="webhook-provider-n8n"
                onPress={() => save('n8n')}
              />
            </View>
          )}
          {missingAiDestination && (
            <View style={styles.aiNotice} testID="ai-needs-connection">
              <AppText accessibilityRole="alert" style={styles.aiNoticeText}>
                {t('evesense.editor.aiNeedsConnection')}
              </AppText>
              {connections.length === 0 && (
                <TextLinkButton
                  title={t('evesense.settings.addConnection')}
                  onPress={() => navigation.navigate('AdvancedSettings')}
                />
              )}
            </View>
          )}
          {/* A slim strip under the inputs: the task button and one line on where it appears. */}
          <View style={styles.previewRow}>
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
            <AppText style={styles.previewHint} numberOfLines={2}>
              {t('evesense.editor.previewHint')}
            </AppText>
          </View>
          <SectionLabel>{t('evesense.editor.whenRun')}</SectionLabel>
          <AppListGroup surface="theme" style={styles.group}>
            <SwitchRow
              icon={Pin}
              title={t('evesense.pinLabel')}
              subtitle={t('evesense.pinDescription')}
              value={draft.pinned}
              disabled={saving}
              onValueChange={pinned => setDraft({ ...draft, pinned })}
            />
            <SwitchRow
              icon={ListChecks}
              title={t('evesense.reviewLabel')}
              subtitle={t(
                template.requiresReview
                  ? template.handler === 'calendarEditor'
                    ? 'evesense.reviewRequired'
                    : 'evesense.archive.reviewRequired'
                  : 'evesense.reviewDescription',
              )}
              value={draft.reviewBeforeRun}
              disabled={saving || template.requiresReview}
              onValueChange={reviewBeforeRun =>
                setDraft({ ...draft, reviewBeforeRun })
              }
            />
            {template.allowsNote && (
              <SwitchRow
                icon={FileText}
                title={t('evesense.noteLabel')}
                subtitle={t('evesense.noteDescription')}
                value={draft.includeNote}
                disabled={saving}
                onValueChange={includeNote =>
                  setDraft({ ...draft, includeNote })
                }
              />
            )}
            <SwitchRow
              testID="task-feedback-switch"
              icon={MessageSquareText}
              title={t('evesense.feedback.taskLabel')}
              subtitle={t('evesense.feedback.taskHint')}
              value={draft.feedbackEnabled}
              disabled={saving}
              onValueChange={feedbackEnabled =>
                setDraft({ ...draft, feedbackEnabled })
              }
            />
          </AppListGroup>
          {draft.archive && <ArchiveSettings value={draft.archive} disabled={saving}
            onChange={archive => setDraft({ ...draft, archive })} />}
          <SectionLabel>{t('evesense.editor.configuration')}</SectionLabel>
          <Disclosure testID="toggle-config-preview" icon={Eye} title={t('evesense.previewTitle')}>
          <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
            <View style={styles.spread}>
              <AppText variant="h3" style={styles.configName}>
                {draft.name.trim() ||
                  t(`evesense.templates.${template.id}.title`)}
              </AppText>
              <AppBadge
                label={
                  boundConn
                    ? providerName(boundConn.provider)
                    : t('evesense.deviceOnly')
                }
                variant={boundConn ? 'info' : 'neutral'}
                size="sm"
                shape="pill"
              />
            </View>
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
                ? `${t('evesense.connections.destination')}: ${
                    boundConn.name
                  } (${webhookHost(boundConn.webhookUrl)})`
                : t('evesense.deviceProcessNotice')}
            </AppText>
          </AppCard>
          </Disclosure>
          <AppListGroup surface="theme" style={styles.group}>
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
                  description: templateSummary(t, template.id),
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
          dialog === 'saveLocal'
            ? 'evesense.editor.noDestinationTitle'
            : dialog === 'delete'
            ? 'evesense.deleteTitle'
            : 'evesense.discardTitle',
        )}
        message={t(
          dialog === 'saveLocal'
            ? 'evesense.editor.saveWithoutDestination'
            : dialog === 'delete'
            ? 'evesense.deleteMessage'
            : 'evesense.discardMessage',
        )}
        confirmText={t(
          dialog === 'saveLocal' ? 'evesense.editor.saveAnyway' : dialog === 'delete' ? 'evesense.deleteTask' : 'evesense.discard',
        )}
        cancelText={t(dialog === 'saveLocal' ? 'evesense.editor.addDestination' : 'evesense.keepEditing')}
        destructive={dialog !== 'saveLocal'}
        loading={saving}
        onCancel={() => {
          if (dialog === 'saveLocal') scrollRef.current?.scrollTo({ y: 0, animated: true });
          setDialog(null);
        }}
        onConfirm={() => {
          if (dialog === 'saveLocal') return save(undefined, true);
          else if (dialog === 'delete') return remove();
          else if (leaveAction) {
            setDialog(null);
            navigation.dispatch(leaveAction);
          }
        }}
      />
    </AppScreenLayout>
  );
};
