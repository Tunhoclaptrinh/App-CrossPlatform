import React, {
  useState,
  useRef,
  useMemo,
  useCallback,
  useEffect,
} from 'react';
import {
  View,
  ScrollView,
  LayoutAnimation,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  ChevronRight,
  CloudOff,
  Package,
  Plus,
  Receipt,
  Settings2,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppListGroup,
  AppListItem,
  AppScreenLayout,
  AppText,
  CupertinoIconTile,
} from '@/components';
import { Palette } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { offlineQueue, resolveIntent } from '@/services/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import type {
  QuickTask,
  GestureTriggerAction,
  TriggerSource,
  InferredIntent,
} from '@/types/evesense';
import { haptics, generateId, readableAccentColor } from '@/utils';
import type { EveSenseHomeScreenProps } from '@/navigation/types';
import { MultimodalDialogueSheet } from './components/MultimodalDialogueSheet';
import { createStyles } from './styles';
import { CaptureHero } from './components/CaptureHero';
import { StoryBubble } from './components/StoryBubble';
import { EmptyTaskWidget, TaskWidget } from './components/TaskWidget';
import { FadeInView, PressableScale } from '@/screens/EveSenseShared';
import {
  CATEGORY_COLORS,
  templatePresentation,
} from '@/screens/TemplateLibrary/presentation';
import { dispatchTrackedTask } from '@/services/evesense/dispatchHistory';
import { dispatchWithArchive } from '@/services/evesense/archiveDispatch';
import type { DispatchTaskPayload } from '@/services/evesense/dispatcher';
import type { ProcessingState } from '@/services/evesense/deliveryStatus';
import { missingCaptureInput } from './captureRequirements';
import type { SensingProfile, CaptureDraft } from './types';


export const EveSenseHomeScreen: React.FC<EveSenseHomeScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme, reduceMotion, hapticsEnabled } = useThemeMode();
  const accentColor = readableAccentColor(theme);
  const tasks = useAppStore(state => state.quickTasks);
  const gestureSettings = useAppStore(state => state.gestureSettings);
  const connections = useAppStore(state => state.connections);
  const routingMode = useAppStore(state => state.routingMode);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const [activeProfile, setActiveProfile] = useState<InferredIntent>('auto');
  const [draft, setDraft] = useState<CaptureDraft>({ note: '' });
  const [currentTriggerSource, setCurrentTriggerSource] =
    useState<TriggerSource>('manual_fab');
  const [isRecording, setIsRecording] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [selectedTask, setSelectedTask] = useState<QuickTask | null>(null);
  const captureEventId = useRef<string | undefined>(undefined);
  const [localEvents, setLocalEvents] = useState<QueuedOfflineEvent[]>([]);
  const [historyError, setHistoryError] = useState(false);
  const [transmissionFeedback, setTransmissionFeedback] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
    processingState?: ProcessingState;
  }>({ type: 'idle', message: '' });
  const lastTapRef = useRef(0);
  const profileScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const contentScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const profileLayouts = useRef(
    new Map<InferredIntent, { x: number; width: number }>(),
  );
  const profileViewportWidth = useRef(0);
  const sendingRef = useRef(false);
  const profiles: SensingProfile[] = useMemo(
    () => [
      {
        id: 'auto',
        label: t('evesense.router.auto'),
        icon: Sparkles,
        color: theme.primary,
        prompt: t('evesense.router.autoPrompt'),
        subPrompt: t('evesense.router.autoDescription'),
      },
      {
        id: 'expense',
        label: t('evesense.templates.expense.title'),
        icon: Receipt,
        color: Palette.primary[600],
        prompt: t('evesense.router.expensePrompt'),
        subPrompt: t('evesense.router.expenseDescription'),
      },
      {
        id: 'inventory',
        label: t('evesense.templates.inventory.title'),
        icon: Package,
        color: Palette.emerald[700],
        prompt: t('evesense.router.inventoryPrompt'),
        subPrompt: t('evesense.router.inventoryDescription'),
      },
      {
        id: 'calendar',
        label: t('evesense.templates.calendar.title'),
        icon: CalendarDays,
        color: Palette.violet[600],
        prompt: t('evesense.router.calendarPrompt'),
        subPrompt: t('evesense.router.calendarDescription'),
      },
      {
        id: 'incident',
        label: t('evesense.router.incident'),
        icon: Zap,
        color: Palette.amber[700],
        prompt: t('evesense.router.incidentPrompt'),
        subPrompt: t('evesense.router.incidentDescription'),
      },
    ],
    [t, theme.primary],
  );
  const detection = useMemo(
    () => resolveIntent(routingMode, activeProfile, draft.note),
    [routingMode, activeProfile, draft.note],
  );
  const currentProfile =
    profiles.find(profile => profile.id === detection.intent) ?? profiles[0];
  const styles = useMemo(
    () => createStyles(theme),
    [theme],
  );
  const boundConnection = useMemo(() => {
    if (routingMode === 'edge_local') return undefined;
    if (selectedTask && tasks.some(task => task.id === selectedTask.id)) {
      return connections.find(connection => connection.id === selectedTask.connectionId);
    }
    return (
      connections.find(connection => connection.provider === 'make') ??
      connections.find(connection => connection.provider !== 'device')
    );
  }, [connections, routingMode, selectedTask, tasks]);
  const destinationLabel =
    routingMode === 'edge_local' ||
    (routingMode === 'hybrid_auto' && (!boundConnection || boundConnection.provider === 'device'))
      ? t('evesense.router.localDestination')
      : boundConnection?.name ?? t('evesense.router.connectionRequired');
  const disabled = hydration !== 'ready' || isTransmitting;
  const revealSelectedProfile = useCallback(() => {
    const selected = profileLayouts.current.get(detection.intent);
    if (!selected || !profileViewportWidth.current) return;
    profileScrollRef.current?.scrollTo({
      x: Math.max(
        0,
        selected.x - (profileViewportWidth.current - selected.width) / 2,
      ),
      animated: !reduceMotion,
    });
  }, [detection.intent, reduceMotion]);
  useEffect(revealSelectedProfile, [revealSelectedProfile]);

  const refreshHistory = useCallback(async () => {
    try {
      setLocalEvents(await offlineQueue.getQueue());
      setHistoryError(false);
    } catch {
      setHistoryError(true);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      refreshHistory();
    }, [refreshHistory]),
  );
  const handleDraftChange = useCallback(
    (next: CaptureDraft) => {
      const nextIntent = resolveIntent(
        routingMode,
        activeProfile,
        next.note,
      ).intent;
      if (!reduceMotion && nextIntent !== detection.intent) {
        LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      }
      setDraft(next);
    },
    [routingMode, activeProfile, detection.intent, reduceMotion],
  );

  const triggerActionNode = useCallback(
    (
      action: GestureTriggerAction | InferredIntent,
      source: TriggerSource = 'manual_fab',
    ) => {
      if (disabled || action === 'none') return;
      const matchedMode: InferredIntent =
        action === 'task_field'
          ? 'incident'
          : action === 'task_expense'
          ? 'expense'
          : action === 'task_inventory'
          ? 'inventory'
          : action === 'quick_capture' || action === 'voice_assistant'
          ? activeProfile
          : action;
      const profile =
        profiles.find(item => item.id === matchedMode) ?? profiles[0];
      setActiveProfile(matchedMode);
      setDraft({ note: '' });
      setCurrentTriggerSource(source);
      const now = new Date().toISOString();
      const eventId = generateId();
      captureEventId.current = eventId;
      setSelectedTask({
        id: eventId,
        templateId:
          matchedMode === 'calendar' || matchedMode === 'inventory'
            ? matchedMode
            : 'expense',
        templateVersion: 1,
        name: profile.label,
        pinned: false,
        reviewBeforeRun: true,
        includeNote: true,
        feedbackEnabled: true,
        createdAt: now,
        updatedAt: now,
      });
      setTransmissionFeedback({ type: 'idle', message: '' });
      setConfirmationVisible(true);
    },
    [disabled, activeProfile, profiles],
  );

  const openSavedTask = (task: QuickTask) => {
    if (disabled) return;
    captureEventId.current = generateId();
    setSelectedTask(task);
    setActiveProfile(task.templateId === 'expense' || task.templateId === 'expense_evidence' ? 'expense'
      : task.templateId === 'inventory' ? 'inventory' : task.templateId === 'calendar' ? 'calendar'
      : task.templateId === 'field_report' ? 'incident' : 'auto');
    setDraft({ note: '' });
    setCurrentTriggerSource('quick_chip');
    setTransmissionFeedback({ type: 'idle', message: '' });
    setConfirmationVisible(true);
  };

  const handleDoubleTapViewfinder = useCallback(() => {
    if (!gestureSettings.doubleTapViewfinder) return;
    const now = Date.now();
    if (now - lastTapRef.current < 350) {
      lastTapRef.current = 0;
      triggerActionNode(gestureSettings.doubleTapAction, 'double_tap');
    } else {
      lastTapRef.current = now;
    }
  }, [gestureSettings, triggerActionNode]);

  const handleConfirmTransmission = useCallback(
    async (capture: CaptureDraft, archiveOnly = false) => {
      if (!selectedTask || sendingRef.current || hydration !== 'ready') return;
      const missing = missingCaptureInput(selectedTask.templateId, capture);
      if (missing) {
        setTransmissionFeedback({ type: 'error', message: t(`evesense.archive.required.${missing}`) });
        return;
      }
      if (
        !capture.note.trim() &&
        !capture.imageBase64 &&
        !capture.files?.length
      ) {
        setTransmissionFeedback({
          type: 'error',
          message: t('evesense.router.emptyInput'),
        });
        return;
      }
      sendingRef.current = true;
      setIsTransmitting(true);
      setTransmissionFeedback({ type: 'idle', message: '' });
      try {
        const inferred = resolveIntent(
          routingMode,
          activeProfile,
          capture.note,
        );
        const payload: DispatchTaskPayload = {
            ...capture,
            eventId: captureEventId.current ?? selectedTask.id,
            routingMode,
            inferredIntent: inferred.intent,
            confidenceScore: inferred.confidence,
            transcript: capture.note,
            triggerSource: currentTriggerSource,
            sensorContext: {
              motion:
                currentTriggerSource === 'shake_gesture'
                  ? 'shake_detected'
                  : currentTriggerSource === 'double_tap'
                  ? 'double_tap'
                  : 'stationary',
              hapticFeedback: hapticsEnabled,
            },
            data: { profileId: activeProfile, destination: destinationLabel },
          };
        const saveLocally = archiveOnly || (selectedTask.archive?.enabled &&
          (routingMode === 'edge_local' || !boundConnection || boundConnection.provider === 'device'));
        const result = saveLocally
          ? await dispatchWithArchive(undefined, selectedTask, { ...payload, routingMode: 'edge_local' },
              async () => ({ success: true, delivery: 'local', processingState: 'local', message: t('evesense.archive.localSaved') }))
          : await dispatchTrackedTask(boundConnection, selectedTask, payload);
        const cloudReply =
          (result.processingState === 'accepted' ||
            result.processingState === 'completed' ||
            result.processingState === 'review_required') &&
          result.data &&
          typeof result.data === 'object' &&
          'aiReply' in result.data &&
          typeof result.data.aiReply === 'string'
            ? result.data.aiReply
            : undefined;
        setTransmissionFeedback({
          type: result.success ? 'success' : 'error',
          message: `${
            cloudReply ? `${result.message}\n${cloudReply}` : result.message
          }${
            result.historySaved === false
              ? `\n${t('evesense.delivery.notRecorded')}`
              : ''
          }`,
          processingState: result.processingState,
        });
        if (hapticsEnabled) {
          if (result.success) haptics.success();
          else haptics.warning();
        }
        await refreshHistory();
      } catch {
        setTransmissionFeedback({
          type: 'error',
          message: t('evesense.storageError'),
        });
      } finally {
        sendingRef.current = false;
        setIsTransmitting(false);
      }
    },
    [
      selectedTask,
      hydration,
      routingMode,
      activeProfile,
      boundConnection,
      currentTriggerSource,
      hapticsEnabled,
      destinationLabel,
      t,
      refreshHistory,
    ],
  );

  const recentEvents = localEvents.slice(0, 3);
  const hour = new Date().getHours();
  const greeting = t(
    hour < 11
      ? 'evesense.home.greetingMorning'
      : hour < 18
      ? 'evesense.home.greetingAfternoon'
      : 'evesense.home.greetingEvening',
  );
  return (
    <AppScreenLayout
      scrollRef={contentScrollRef}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentContainer}
      header={{
        title: t('evesense.brand'),
        leftAction: (
          <View style={styles.headerBrandBadge}>
            <Sparkles size={18} color={accentColor} />
          </View>
        ),
        rightAction: (
          <PressableScale
            accessibilityLabel={t('evesense.router.settings')}
            onPress={() => navigation.navigate('AdvancedSettings')}
            style={styles.routingChip}
          >
            <Settings2 size={13} color={theme.textSecondary} />
            <AppText style={styles.routingChipText}>
              {t(`evesense.router.modes.${routingMode}.short`)}
            </AppText>
          </PressableScale>
        ),
      }}
    >
      {hydration === 'error' && (
        <AppCard surface="theme" gap="sm">
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </AppCard>
      )}

      <FadeInView index={0} style={styles.greeting}>
        <AppText style={styles.greetingCaption}>
          {t('evesense.home.subtitle')}
        </AppText>
        <AppText style={styles.greetingTitle} accessibilityRole="header">
          {greeting}
        </AppText>
      </FadeInView>

      {/* Story-style profile rail */}
      <FadeInView index={1}>
        <ScrollView
          ref={profileScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.storyRail}
          contentContainerStyle={styles.storyScroll}
          onLayout={event => {
            profileViewportWidth.current = event.nativeEvent.layout.width;
            revealSelectedProfile();
          }}
        >
          <StoryBubble
            testID="open-template-library"
            label={t('evesense.home.newTemplate')}
            icon={Plus}
            color={theme.primary}
            onPress={() => navigation.navigate('TemplateLibrary')}
          />
          {profiles.map(profile => (
            <StoryBubble
              key={profile.id}
              testID={`profile-${profile.id}`}
              label={profile.label}
              icon={profile.icon}
              color={profile.color}
              accessibilityState={{
                selected: detection.intent === profile.id,
                disabled,
              }}
              locked={activeProfile === profile.id && activeProfile !== 'auto'}
              disabled={disabled}
              onLayout={event => {
                profileLayouts.current.set(profile.id, event.nativeEvent.layout);
                if (profile.id === detection.intent) revealSelectedProfile();
              }}
              onPress={() => {
                if (hapticsEnabled) haptics.selection();
                setActiveProfile(profile.id);
                setDraft({ note: '' });
              }}
            />
          ))}
        </ScrollView>
      </FadeInView>

      <FadeInView index={2}>
        <CaptureHero
          profile={currentProfile}
          automatic={activeProfile === 'auto'}
          subPrompt={
            routingMode === 'edge_local' && activeProfile === 'auto'
              ? t('evesense.router.edgeHint')
              : currentProfile.subPrompt
          }
          destinationLabel={destinationLabel}
          disabled={disabled}
          recordDisabled={disabled || !gestureSettings.holdToTalk}
          isRecording={isRecording}
          onViewfinderPress={handleDoubleTapViewfinder}
          onCapture={() => triggerActionNode(activeProfile, 'manual_fab')}
          onRecordPressIn={() => setIsRecording(true)}
          onRecordPressOut={() => setIsRecording(false)}
          onRecord={() =>
            triggerActionNode(gestureSettings.holdToTalkAction, 'push_to_talk')
          }
          onWrite={() => triggerActionNode(activeProfile, 'quick_chip')}
        />
      </FadeInView>
      {activeProfile === 'auto' && detection.intent !== 'auto' && (
        <AppText accessibilityLiveRegion="polite" style={styles.detectionText}>
          {t('evesense.router.detected', { intent: currentProfile.label })}
        </AppText>
      )}

      {!boundConnection && routingMode !== 'edge_local' && (
        <FadeInView index={3}>
          <AppListGroup surface="theme">
            <AppListItem
              title={t('evesense.home.connectTitle')}
              subtitle={t('evesense.home.connectHint')}
              accessibilityLabel={t('evesense.router.connect')}
              numberOfLinesSubtitle={2}
              showDivider={false}
              onPress={() => navigation.navigate('AdvancedSettings')}
              leading={
                <CupertinoIconTile
                  icon={CloudOff}
                  baseColor={Palette.amber[600]}
                  size="sm"
                />
              }
            />
          </AppListGroup>
        </FadeInView>
      )}

      {/* Saved quick tasks as widgets */}
      <FadeInView index={4} style={styles.section}>
        <View style={styles.sectionHeader}>
          <AppText style={styles.sectionTitle}>{t('evesense.hubTitle')}</AppText>
          {tasks.length > 0 && (
            <PressableScale
              accessibilityLabel={t('evesense.home.add')}
              onPress={() => navigation.navigate('TemplateLibrary')}
              style={styles.seeAll}
            >
              <Plus size={14} color={accentColor} />
              <AppText style={styles.seeAllText}>{t('evesense.home.add')}</AppText>
            </PressableScale>
          )}
        </View>
        {tasks.length === 0 ? (
          <EmptyTaskWidget
            title={t('evesense.home.emptyWidgetTitle')}
            hint={t('evesense.home.emptyWidgetHint')}
            action={t('evesense.home.emptyWidgetAction')}
            color={Palette.primary[600]}
            onPress={() => navigation.navigate('TemplateLibrary')}
          />
        ) : (
          <View style={styles.widgetGrid}>
            {tasks.map(task => {
              const { Icon, category } = templatePresentation(task.templateId);
              return (
                <View key={task.id} style={styles.widgetCell}>
                  <TaskWidget
                    testID={`run-task-${task.id}`}
                    editTestID={`edit-task-${task.id}`}
                    title={task.name}
                    subtitle={t(`evesense.templates.${task.templateId}.title`)}
                    icon={Icon}
                    color={CATEGORY_COLORS[category] ?? Palette.primary[600]}
                    disabled={disabled}
                    accessibilityLabel={t('evesense.home.runTask', {
                      name: task.name,
                    })}
                    editLabel={t('evesense.editTask')}
                    onRun={() => openSavedTask(task)}
                    onEdit={() =>
                      navigation.navigate('QuickTaskEditor', {
                        templateId: task.templateId,
                        taskId: task.id,
                      })
                    }
                  />
                </View>
              );
            })}
          </View>
        )}
      </FadeInView>

      {/* Recent captures waiting on this device */}
      {(recentEvents.length > 0 || historyError) && (
        <FadeInView index={5} style={styles.section}>
          <View style={styles.sectionHeader}>
            <AppText style={styles.sectionTitle}>
              {t('evesense.home.recentTitle')}
            </AppText>
            <PressableScale
              testID="open-activity"
              accessibilityLabel={t('evesense.home.seeAll')}
              onPress={() => navigation.navigate('Activity')}
              style={styles.seeAll}
            >
              <AppText style={styles.seeAllText}>
                {t('evesense.home.seeAll')}
              </AppText>
              <ChevronRight size={14} color={accentColor} />
            </PressableScale>
          </View>
          {historyError ? (
            <AppText accessibilityRole="alert">
              {t('evesense.storageError')}
            </AppText>
          ) : (
            <AppListGroup surface="theme">
              {recentEvents.map((event, index) => (
                <AppListItem
                  key={event.id}
                  title={event.payload.note || event.taskName}
                  subtitle={t(
                    event.localResult?.localOnly
                      ? 'evesense.router.savedLocally'
                      : 'evesense.router.queuedLocally',
                  )}
                  numberOfLinesTitle={1}
                  showDivider={index < recentEvents.length - 1}
                  leading={
                    <CupertinoIconTile
                      icon={Smartphone}
                      baseColor={
                        event.localResult?.localOnly
                          ? Palette.emerald[600]
                          : Palette.amber[600]
                      }
                      size="sm"
                    />
                  }
                  trailing={
                    <AppBadge
                      label={t(
                        `evesense.router.intents.${
                          event.payload.inferredIntent ?? 'auto'
                        }`,
                      )}
                      variant="neutral"
                      size="sm"
                      shape="pill"
                    />
                  }
                />
              ))}
            </AppListGroup>
          )}
        </FadeInView>
      )}

      <MultimodalDialogueSheet
        visible={confirmationVisible}
        onClose={() => {
          if (!sendingRef.current) setConfirmationVisible(false);
        }}
        selectedTask={selectedTask}
        activeProfileLabel={currentProfile.label}
        activeProfileColor={currentProfile.color}
        boundConnection={boundConnection}
        destinationLabel={destinationLabel}
        triggerSource={currentTriggerSource}
        routingMode={routingMode}
        inferredIntent={detection.intent}
        onDraftChange={handleDraftChange}
        onConfirmDispatch={handleConfirmTransmission}
        onSaveArchive={capture => handleConfirmTransmission(capture, true)}
        isTransmitting={isTransmitting}
        transmissionFeedback={transmissionFeedback}
      />
    </AppScreenLayout>
  );
};
