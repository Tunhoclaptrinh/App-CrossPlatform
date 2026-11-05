import React, {
  useState,
  useRef,
  useMemo,
  useCallback,
  useEffect,
} from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
  LayoutAnimation,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  Camera,
  Layers,
  MessageSquare,
  Mic,
  Package,
  Receipt,
  ScanLine,
  Sparkles,
  Zap,
  Smartphone,
  Hand,
  LockKeyhole,
  ArrowUpRight,
  Settings2,
  History,
} from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppScreenLayout,
  AppText,
} from '@/components';
import { BorderRadius, Palette, Spacing } from '@/constants';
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
import { createStyles, createProfileStyles } from './styles';
import { dispatchTrackedTask } from '@/services/evesense/dispatchHistory';
import { dispatchWithArchive } from '@/services/evesense/archiveDispatch';
import type { DispatchTaskPayload } from '@/services/evesense/dispatcher';
import type { ProcessingState } from '@/services/evesense/deliveryStatus';
import { DispatchHistoryPanel } from './components/DispatchHistoryPanel';
import { EvidenceArchivePanel } from './components/EvidenceArchivePanel/EvidenceArchivePanel';
import { missingCaptureInput } from './captureRequirements';
import type { SensingProfile, CaptureDraft } from './types';

export const EveSenseHomeScreen: React.FC<EveSenseHomeScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme, isDark, reduceMotion, hapticsEnabled } = useThemeMode();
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
  const [historyRevision, setHistoryRevision] = useState(0);
  const [transmissionFeedback, setTransmissionFeedback] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
    processingState?: ProcessingState;
  }>({ type: 'idle', message: '' });
  const lastTapRef = useRef(0);
  const profileScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const contentScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const revealArchiveSearch = useCallback((target: React.ComponentRef<typeof View>) => {
    const scroll = contentScrollRef.current;
    scroll?.measureInWindow((_x, viewportTop) => {
      // The fixed Home header sits above this scroll viewport.
      scroll.scrollResponderScrollNativeHandleToKeyboard(
        target,
        viewportTop + Spacing.lg,
        true,
      );
    });
  }, []);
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
        setHistoryRevision(value => value + 1);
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

  const ActiveIcon = currentProfile.icon;
  return (
    <AppScreenLayout
      scrollRef={contentScrollRef}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentContainer}
      header={{
        title: t('evesense.brand'),
        subtitle: t('evesense.hubTitle'),
        leftAction: (
          <View style={styles.headerBrandBadge}>
            <Sparkles size={18} color={accentColor} />
          </View>
        ),
        rightAction: (
          <TouchableOpacity
            testID="open-template-library"
            accessibilityLabel={t('evesense.templatesTitle')}
            accessibilityRole="button"
            style={styles.headerLibraryAction}
            onPress={() => navigation.navigate('TemplateLibrary')}
          >
            <AppBadge
              label={t('evesense.templatesTitle')}
              variant="neutral"
              size="sm"
              shape="pill"
            />
          </TouchableOpacity>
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
      <View style={styles.profileScrollContainer}>
        <ScrollView
          ref={profileScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.profileScroll}
          onLayout={event => {
            profileViewportWidth.current = event.nativeEvent.layout.width;
            revealSelectedProfile();
          }}
        >
          {profiles.map(profile => {
            const selected = detection.intent === profile.id;
            const locked =
              activeProfile === profile.id && activeProfile !== 'auto';
            const Icon = profile.icon;
            const profileStyles = createProfileStyles(profile.color);
            return (
              <TouchableOpacity
                key={profile.id}
                onLayout={event => {
                  profileLayouts.current.set(
                    profile.id,
                    event.nativeEvent.layout,
                  );
                  if (profile.id === detection.intent) revealSelectedProfile();
                }}
                testID={`profile-${profile.id}`}
                accessibilityRole="button"
                accessibilityLabel={profile.label}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                activeOpacity={0.75}
                onPress={() => {
                  if (hapticsEnabled) haptics.selection();
                  setActiveProfile(profile.id);
                  setDraft({ note: '' });
                }}
                style={[styles.modeChip, selected && profileStyles.selected]}
              >
                <Icon
                  size={16}
                  color={selected ? Palette.white : theme.textSecondary}
                />
                <AppText
                  style={[
                    styles.modeChipText,
                    selected && styles.modeChipActiveText,
                  ]}
                >
                  {profile.label}
                </AppText>
                {locked && <LockKeyhole size={12} color={Palette.white} />}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      <AppCard
        surface="theme"
        variant="glass"
        shadow="none"
        style={styles.heroCanvasCard}
      >
        <View style={styles.canvasHeader}>
          <View style={styles.canvasHeaderLeft}>
            <ScanLine
              size={16}
              color={isDark ? accentColor : currentProfile.color}
            />
            <AppText style={styles.canvasHeaderTitle}>
              {t(
                activeProfile === 'auto'
                  ? 'evesense.router.auto'
                  : 'evesense.router.manual',
              )}
            </AppText>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('evesense.router.settings')}
            onPress={() => navigation.navigate('EveSenseSettings')}
            style={styles.routingChip}
          >
            <Settings2 size={13} color={theme.textSecondary} />
            <AppText style={styles.routingChipText}>
              {t(`evesense.router.modes.${routingMode}.short`)}
            </AppText>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          activeOpacity={0.95}
          disabled={disabled}
          onPress={handleDoubleTapViewfinder}
          accessibilityRole="button"
          accessibilityLabel={t('evesense.router.openCapture')}
          style={styles.viewfinder}
        >
          <View style={styles.cornerTL} />
          <View style={styles.cornerTR} />
          <View style={styles.cornerBL} />
          <View style={styles.cornerBR} />
          <View style={styles.viewfinderCenter}>
            <View key={detection.intent} style={styles.heroIconTile}>
              <ActiveIcon
                size={36}
                color={Palette.white}
                strokeWidth={1.8}
              />
            </View>
            <AppText style={styles.heroPrompt}>{currentProfile.prompt}</AppText>
            <AppText style={styles.heroSubPrompt}>
              {routingMode === 'edge_local' && activeProfile === 'auto'
                ? t('evesense.router.edgeHint')
                : currentProfile.subPrompt}
            </AppText>
            <View style={styles.destinationPill}>
              <ArrowUpRight size={13} color={Palette.white} />
              <AppText style={styles.destinationText} numberOfLines={2}>
                {destinationLabel}
              </AppText>
            </View>
          </View>
        </TouchableOpacity>
        {activeProfile === 'auto' && detection.intent !== 'auto' && (
          <AppText
            accessibilityLiveRegion="polite"
            style={styles.detectionText}
          >
            {t('evesense.router.detected', { intent: currentProfile.label })}
          </AppText>
        )}
        <View style={styles.actionDock}>
          <AppButton
            testID="capture-task"
            title={t('evesense.router.capture')}
            variant="primary"
            size="lg"
            borderRadius={BorderRadius.pill}
            leftIcon={<Camera size={20} color={Palette.white} />}
            style={styles.mainScanBtn}
            textStyle={styles.mainScanBtnText}
            disabled={disabled}
            onPress={() => triggerActionNode(activeProfile, 'manual_fab')}
          />
          <View style={styles.secondaryActions}>
            <TouchableOpacity
              testID="record-task"
              accessibilityRole="button"
              accessibilityLabel={t('evesense.nativeMedia.record')}
              disabled={disabled || !gestureSettings.holdToTalk}
              onPressIn={() => setIsRecording(true)}
              onPressOut={() => {
                setIsRecording(false);
              }}
              onPress={() => {
                triggerActionNode(
                  gestureSettings.holdToTalkAction,
                  'push_to_talk',
                );
              }}
              style={[
                styles.circularActionBtn,
                isRecording && styles.circularActionBtnActive,
              ]}
            >
              <Mic size={22} color={isRecording ? theme.primary : theme.text} />
              <AppText style={styles.secondaryActionText}>
                {t('evesense.nativeMedia.record')}
              </AppText>
            </TouchableOpacity>
            <TouchableOpacity
              testID="write-task"
              accessibilityRole="button"
              accessibilityLabel={t('evesense.router.chat')}
              disabled={disabled}
              onPress={() => triggerActionNode(activeProfile, 'quick_chip')}
              style={styles.circularActionBtn}
            >
              <MessageSquare size={20} color={accentColor} />
              <AppText style={styles.secondaryActionText}>
                {t('evesense.router.writeMessage')}
              </AppText>
            </TouchableOpacity>
          </View>
        </View>
        <AppText style={styles.captureHint}>
          {t('evesense.router.captureHint')}
        </AppText>
        <View style={styles.gestureHintsRow}>
          <View style={styles.gestureHintPill}>
            <Hand size={12} color={theme.textSecondary} />
            <AppText style={styles.gestureHintText}>
              {t('evesense.router.doubleTap')}
            </AppText>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={t('evesense.router.testShake')}
            disabled={disabled || !gestureSettings.shakeToTrigger}
            style={styles.shakeTestBtn}
            onPress={() =>
              triggerActionNode(gestureSettings.shakeAction, 'shake_gesture')
            }
          >
            <Smartphone size={13} color={accentColor} />
            <AppText style={styles.shakeTestText}>
              {t('evesense.router.testShake')}
            </AppText>
          </TouchableOpacity>
        </View>
      </AppCard>
      {!boundConnection && routingMode !== 'edge_local' && (
        <AppCard
          surface="theme"
          variant="glass"
          shadow="none"
          onPress={() => navigation.navigate('EveSenseSettings')}
          accessibilityLabel={t('evesense.router.connect')}
        >
          <View style={styles.connectionRow}>
            <Settings2 size={20} color={accentColor} />
            <View style={styles.connectionContent}>
              <AppText style={styles.connectionTitle}>
                {t('evesense.router.connect')}
              </AppText>
              <AppText style={styles.connectionDescription}>
                {t(
                  routingMode === 'cloud_ai'
                    ? 'evesense.router.cloudNeedsConnection'
                    : 'evesense.router.hybridWithoutConnection',
                )}
              </AppText>
            </View>
            <ArrowUpRight size={18} color={accentColor} />
          </View>
        </AppCard>
      )}
      <DispatchHistoryPanel refreshKey={historyRevision} />
      <EvidenceArchivePanel
        onOpenTemplates={() => navigation.navigate('TemplateLibrary')}
        onRevealSearch={revealArchiveSearch}
      />
      {(localEvents.length > 0 || historyError) && (
        <View style={styles.savedTasksSection}>
          <View style={styles.savedTasksTitleRow}>
            <History size={17} color={accentColor} />
            <AppText style={styles.savedTasksTitle}>
              {t('evesense.router.localHistory')}
            </AppText>
            <AppBadge
              label={String(localEvents.length)}
              size="sm"
              variant="neutral"
            />
          </View>
          {historyError ? (
            <AppText accessibilityRole="alert">
              {t('evesense.storageError')}
            </AppText>
          ) : (
            localEvents.slice(0, 3).map(event => (
              <AppCard key={event.id} surface="theme" shadow="none">
                <View style={styles.connectionRow}>
                  <View style={styles.connectionContent}>
                    <AppText numberOfLines={1} style={styles.savedTaskName}>
                      {event.payload.note || event.taskName}
                    </AppText>
                    <AppText style={styles.savedTaskDesc}>
                      {t(
                        event.localResult?.localOnly
                          ? 'evesense.router.savedLocally'
                          : 'evesense.router.queuedLocally',
                      )}
                    </AppText>
                  </View>
                  <AppBadge
                    label={t(
                      `evesense.router.intents.${
                        event.payload.inferredIntent ?? 'auto'
                      }`,
                    )}
                    variant="neutral"
                    size="sm"
                  />
                </View>
              </AppCard>
            ))
          )}
        </View>
      )}
      {tasks.length > 0 && (
        <View style={styles.savedTasksSection}>
          <View style={styles.savedTasksTitleRow}>
            <Layers size={16} color={accentColor} />
            <AppText style={styles.savedTasksTitle}>
              {t('evesense.tasksListTitle')}
            </AppText>
            <AppBadge
              label={String(tasks.length)}
              size="sm"
              variant="neutral"
            />
          </View>
          <View style={styles.savedTasksList}>
            {tasks.map(task => (
              <AppCard
                key={task.id}
                surface="theme"
                variant="glass"
                shadow="none"
              >
                <View style={styles.savedTaskContent}>
                  <View style={styles.savedTaskInfo}>
                    <AppText style={styles.savedTaskName}>{task.name}</AppText>
                    <AppText style={styles.savedTaskDesc}>
                      {t(`evesense.templates.${task.templateId}.title`)}
                    </AppText>
                  </View>
                  <AppButton
                    title={t('evesense.archive.run')}
                    variant="primary"
                    size="sm"
                    testID={`run-task-${task.id}`}
                    disabled={disabled}
                    onPress={() => openSavedTask(task)}
                  />
                  <AppButton
                    title={t('evesense.editTask')}
                    variant="tonal"
                    size="sm"
                    borderRadius={BorderRadius.pill}
                    testID={`edit-task-${task.id}`}
                    onPress={() =>
                      navigation.navigate('QuickTaskEditor', {
                        templateId: task.templateId,
                        taskId: task.id,
                      })
                    }
                  />
                </View>
              </AppCard>
            ))}
          </View>
        </View>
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
