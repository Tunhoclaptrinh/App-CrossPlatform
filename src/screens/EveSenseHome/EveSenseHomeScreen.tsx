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
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  ChevronRight,
  Package,
  Plus,
  Receipt,
  Settings2,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppScreenLayout,
  AppText,
  AppScrollView,
} from '@/components';
import { Palette, Spacing } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { offlineQueue, onOutboxChanged, resolveIntent } from '@/services/evesense';
import type { HitlRecord } from '@/services/evesense';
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
import { RecentCaptures } from './components/RecentCaptures';
import { StoryBubble } from './components/StoryBubble';
import { TaskChip } from './components/TaskChip';
import { HitlSheet } from './components/HitlSheet';
import { PairingSheet } from '@/screens/EveSenseSettings/components/PairingSheet';
import {
  FadeInView,
  PressableScale,
  TextLinkButton,
  useConnectionSecretMigration,
  useOutboxAutoSync,
  usePairingLinks,
  usePairingState,
  useTabBarIndicatorInsets,
} from '@/screens/EveSenseShared';
import {
  CATEGORY_COLORS,
  templatePresentation,
} from '@/screens/TemplateLibrary/presentation';
import { dispatchTrackedTask } from '@/services/evesense/dispatchHistory';
import { speak, subscribeShake } from '@/services/device';
import { generateLocalReply } from '@/services/ai/onDevice/localModel';
import { dispatchWithArchive } from '@/services/evesense/archiveDispatch';
import type { DispatchTaskPayload } from '@/services/evesense/dispatcher';
import type { ProcessingState } from '@/services/evesense/deliveryStatus';
import { missingCaptureInput } from './captureRequirements';
import type { SensingProfile, CaptureDraft } from './types';


export const EveSenseHomeScreen: React.FC<EveSenseHomeScreenProps> = ({
  navigation,
}) => {
  const tabBarIndicatorInsets = useTabBarIndicatorInsets();
  useConnectionSecretMigration();
  useOutboxAutoSync();
  const pairing = usePairingState();
  usePairingLinks(pairing.open);
  const { t } = useTranslation();
  const { theme, reduceMotion, hapticsEnabled } = useThemeMode();
  const accentColor = readableAccentColor(theme);
  const tasks = useAppStore(state => state.quickTasks);
  const gestureSettings = useAppStore(state => state.gestureSettings);
  const voiceSettings = useAppStore(state => state.voiceSettings);
  const focused = useIsFocused();
  const connections = useAppStore(state => state.connections);
  const routingMode = useAppStore(state => state.routingMode);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const [activeProfile, setActiveProfile] = useState<InferredIntent>('auto');
  const [draft, setDraft] = useState<CaptureDraft>({ note: '' });
  const [currentTriggerSource, setCurrentTriggerSource] =
    useState<TriggerSource>('manual_fab');
  const [isRecording, setIsRecording] = useState(false);
  const [hitlLive, setHitlLive] = useState<HitlRecord | null>(null);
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
  const contentScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const profileScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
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
    () => createStyles(theme, tabBarIndicatorInsets.bottom + Spacing.sm),
    [theme, tabBarIndicatorInsets.bottom],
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
  useEffect(() => onOutboxChanged(() => refreshHistory()), [refreshHistory]);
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
        // Saved on the device: let an installed on-device model reply (nothing leaves the phone).
        const localReply =
          !cloudReply && result.success && result.delivery === 'local'
            ? await generateLocalReply(capture.note ?? '')
            : undefined;
        const reply = cloudReply ?? localReply?.text;
        setTransmissionFeedback({
          type: result.success ? 'success' : 'error',
          message: `${
            reply ? `${result.message}\n${reply}` : result.message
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
        if (result.hitl) {
          // The workflow asks the user to choose (SRS §7.4): swap to the confirmation sheet.
          setConfirmationVisible(false);
          setHitlLive(result.hitl);
        }
        if (voiceSettings.autoReadResponses) {
          // Read the AI reply when there is one, otherwise the save/send result.
          speak(
            reply ?? result.message,
            voiceSettings.aiVoice,
            voiceSettings.speechRate,
            cloudReply ? 'vi-VN' : localReply?.language ?? 'vi-VN',
          );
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
      voiceSettings,
    ],
  );

  // Real shake: only while Capture is on screen and no capture sheet is open.
  const triggerRef = useRef(triggerActionNode);
  triggerRef.current = triggerActionNode;
  const shakeArmed =
    gestureSettings.shakeToTrigger &&
    gestureSettings.shakeAction !== 'none' &&
    focused &&
    !confirmationVisible &&
    !disabled;
  useEffect(() => {
    if (!shakeArmed) return;
    return subscribeShake(gestureSettings.shakeSensitivity, () => {
      if (hapticsEnabled) haptics.heavy();
      triggerRef.current(gestureSettings.shakeAction, 'shake_gesture');
    });
  }, [shakeArmed, gestureSettings.shakeSensitivity, gestureSettings.shakeAction, hapticsEnabled]);

  const recentEvents = localEvents.slice(0, 6);
  const needsConnection = !boundConnection && routingMode !== 'edge_local';
  return (
    <AppScreenLayout
      floatingHeader
      indicatorInsets={tabBarIndicatorInsets}
      scrollRef={contentScrollRef}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentContainer}
      header={{
        title: t('evesense.brand'),
        leftContainerStyle: styles.headerLeft,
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

      {/* Story-style profile rail */}
      <FadeInView index={1}>
        <AppScrollView
          ref={profileScrollRef}
          horizontal
          indicatorVisible={false}
          removeClippedSubviews={false}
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
        </AppScrollView>
      </FadeInView>

      <FadeInView index={2} style={styles.captureArea}>
        <CaptureHero
          profile={currentProfile}
          automatic={activeProfile === 'auto'}
          subPrompt={
            routingMode === 'edge_local' && activeProfile === 'auto'
              ? t('evesense.router.edgeHint')
              : currentProfile.subPrompt
          }
          destinationLabel={
            needsConnection ? t('evesense.home.noCloud') : destinationLabel
          }
          destinationWarning={needsConnection}
          destinationAccessibilityLabel={
            needsConnection ? t('evesense.router.connect') : undefined
          }
          onDestinationPress={
            needsConnection
              ? () => navigation.navigate('AdvancedSettings')
              : undefined
          }
          statusText={
            activeProfile === 'auto' && detection.intent !== 'auto'
              ? t('evesense.router.detected', { intent: currentProfile.label })
              : undefined
          }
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

      {/* Dock: quick tasks and recent captures, one compact row each */}
      <FadeInView index={3} style={styles.dock}>
        <View style={styles.dockGroup}>
          <AppText style={styles.dockLabel}>{t('evesense.hubTitle')}</AppText>
          <AppScrollView
            horizontal
            indicatorVisible={false}
            removeClippedSubviews={false}
            showsHorizontalScrollIndicator={false}
            style={styles.dockRail}
            contentContainerStyle={styles.dockRow}
          >
            {tasks.length === 0 ? (
              <PressableScale
                accessibilityLabel={t('evesense.home.emptyWidgetAction')}
                onPress={() => navigation.navigate('TemplateLibrary')}
                style={styles.dockEmpty}
              >
                <Sparkles size={15} color={accentColor} />
                <AppText style={styles.dockEmptyText}>
                  {t('evesense.home.emptyWidgetTitle')}
                </AppText>
              </PressableScale>
            ) : (
              tasks.map(task => {
                const { Icon, category } = templatePresentation(
                  task.templateId,
                );
                return (
                  <TaskChip
                    key={task.id}
                    testID={`run-task-${task.id}`}
                    editTestID={`edit-task-${task.id}`}
                    title={task.name}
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
                );
              })
            )}
            <PressableScale
              accessibilityLabel={t('evesense.home.add')}
              onPress={() => navigation.navigate('TemplateLibrary')}
              style={styles.dockAdd}
            >
              <Plus size={18} color={accentColor} />
            </PressableScale>
          </AppScrollView>
        </View>

        {(recentEvents.length > 0 || historyError) && (
          <View style={styles.dockGroup}>
            <AppText style={styles.dockLabel}>
              {t('evesense.home.recentTitle')}
            </AppText>
            <AppScrollView
              horizontal
              indicatorVisible={false}
              removeClippedSubviews={false}
              showsHorizontalScrollIndicator={false}
              style={styles.dockRail}
              contentContainerStyle={styles.dockRow}
            >
              {historyError ? (
                <AppText accessibilityRole="alert" style={styles.recentError}>
                  {t('evesense.storageError')}
                </AppText>
              ) : (
                <RecentCaptures
                  variant="strip"
                  events={recentEvents}
                  onOpen={() => navigation.navigate('Activity')}
                />
              )}
              <TextLinkButton
                testID="open-activity"
                title={t('evesense.home.seeAll')}
                trailingIcon={ChevronRight}
                onPress={() => navigation.navigate('Activity')}
              />
            </AppScrollView>
          </View>
        )}
      </FadeInView>

      <HitlSheet record={hitlLive} countdown onClose={() => setHitlLive(null)} />
      <PairingSheet payload={pairing.payload} error={pairing.error} onClose={pairing.close} />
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
