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
import { StackActions, useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { plannedSend } from '@/services/evesense/captureText';
import {
  CalendarDays,
  CircleCheck,
  Package,
  Palette as PaletteIcon,
  Plus,
  Receipt,
  Camera,
  CloudOff,
  Hand,
  HelpCircle,
  LayoutGrid,
  Lock,
  MessageSquare,
  Mic,
  Vibrate,
  PanelRightOpen,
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
import { Spacing } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { offlineQueue, onOutboxChanged, resolveIntent } from '@/services/evesense';
import type { HitlRecord } from '@/services/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import type {
  QuickTask,
  GestureTriggerAction,
  TriggerSource,
  InferredIntent,
  EveSenseTemplateId,
} from '@/types/evesense';
import { haptics, generateId, readableAccentColor } from '@/utils';
import type { EveSenseHomeScreenProps } from '@/navigation/types';
import { MultimodalDialogueSheet } from './components/MultimodalDialogueSheet';
import { createStyles } from './styles';
import { CaptureHero } from './components/CaptureHero';
import { StoryBubble } from './components/StoryBubble';
import { TaskChip } from './components/TaskChip';
import { pinnedTaskSectionStyles } from './components/TaskChip/styles';
import { HitlSheet } from './components/HitlSheet';
import { HandsFreeSheet, microphoneOwner, useFollowUpListening, useHandsFreeEntry } from './components/HandsFree';
import { IntroGuide } from './components/IntroGuide';
import { captureOutcome, playCaptureHaptic, type CaptureOutcome } from './captureHaptics';
import { enqueueShare } from './shareQueue';
import { EdgeTray } from './components/EdgeTray';
import { useWidgetActions } from './useWidgetActions';
import { isDeviceModuleAvailable, pinCaptureWidget } from '@/services/device/eveSenseDevice';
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
import { templatePresentation } from '@/screens/TemplateLibrary/presentation';
import {
  dispatchHistory,
  dispatchTrackedTask,
  onHistoryChanged,
} from '@/services/evesense/dispatchHistory';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import { contentFingerprint, findRecentDuplicate } from '@/services/evesense/duplicateGuard';
import { latestCapture, RecentRow } from './components/RecentRow';
import { speak, stopSpeaking, subscribeShake, VOICE_TUNING } from '@/services/device';
import { useSharedContent, type SharedContent } from '@/services/device/shareIn';
import { generateLocalReply } from '@/services/ai/onDevice/localModel';
import { dispatchWithArchive } from '@/services/evesense/archiveDispatch';
import type { DispatchTaskPayload } from '@/services/evesense/dispatcher';
import { parseSuggestions } from '@/services/evesense/chatTurns';
import { captureFieldsError, captureFieldValues, hasCaptureFieldContent, parseWorkflowFields } from '@/services/evesense/workflowFields';
import type { ProcessingState } from '@/services/evesense/deliveryStatus';
import { missingCaptureInput } from './captureRequirements';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import type { SensingProfile, CaptureDraft } from './types';
import { templateProviders } from '@/screens/TemplateDetails/TemplateDetailsScreen';
import { connectionForTemplate } from '@/screens/QuickTaskEditor/destinationByTemplate';


export const EveSenseHomeScreen: React.FC<EveSenseHomeScreenProps> = ({
  navigation,
}) => {
  const tabBarIndicatorInsets = useTabBarIndicatorInsets();
  useConnectionSecretMigration();
  useOutboxAutoSync();
  const pairing = usePairingState();
  usePairingLinks(pairing.open);
  const { t, i18n } = useTranslation();
  const { theme, radiusTokens, reduceMotion, hapticsEnabled } = useThemeMode();
  const accentColor = readableAccentColor(theme);
  const tasks = useAppStore(state => state.quickTasks);
  const gestureSettings = useAppStore(state => state.gestureSettings);
  const voiceSettings = useAppStore(state => state.voiceSettings);
  const focused = useIsFocused();
  const connections = useAppStore(state => state.connections);
  const routingMode = useAppStore(state => state.routingMode);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const appearance = useAppStore(state => state.homeAppearance);
  const introSeen = useAppStore(state => state.introSeen);
  const setIntroSeen = useAppStore(state => state.setIntroSeen);
  const [handsFree, setHandsFree] = useState(false);
  const handsFreeOpen = useRef(false);
  handsFreeOpen.current = handsFree;
  const enterHandsFree = useHandsFreeEntry();
  const [lastReply, setLastReply] = useState('');
  // Shares from other apps, waiting for the chat sheet to take them in turn.
  const [shareQueue, setShareQueue] = useState<SharedContent[]>([]);
  // The last delivery, offered on the banner until the next action.
  const [justSent, setJustSent] = useState<{ destination: string; name: string; at: Date }>();
  const [heardNote, setHeardNote] = useState('');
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
  // Destination picked inside the chat, for this capture only ("device" = keep it here).
  const [destinationId, setDestinationId] = useState<string>();
  const [localEvents, setLocalEvents] = useState<QueuedOfflineEvent[]>([]);
  const [historyError, setHistoryError] = useState(false);
  const [sentEntries, setSentEntries] = useState<DispatchHistoryEntry[]>([]);
  const [transmissionFeedback, setTransmissionFeedback] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
    reply?: string;
    suggestions?: string[];
    fields?: import('@/services/evesense/workflowFields').WorkflowField[];
    processingState?: ProcessingState;
    delivery?: 'local' | 'remote' | 'queued';
  }>({ type: 'idle', message: '' });
  const lastTapRef = useRef(0);
  const contentScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const profileScrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const profileLayouts = useRef(
    new Map<InferredIntent, { x: number; width: number }>(),
  );
  const profileViewportWidth = useRef(0);
  const sendingRef = useRef(false);
  /** Content the user already chose to send again despite the duplicate warning. */
  const duplicateAck = useRef<string | undefined>(undefined);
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
        color: theme.primary,
        prompt: t('evesense.router.expensePrompt'),
        subPrompt: t('evesense.router.expenseDescription'),
      },
      {
        id: 'inventory',
        label: t('evesense.templates.inventory.title'),
        icon: Package,
        color: theme.primary,
        prompt: t('evesense.router.inventoryPrompt'),
        subPrompt: t('evesense.router.inventoryDescription'),
      },
      {
        id: 'calendar',
        label: t('evesense.templates.calendar.title'),
        icon: CalendarDays,
        color: theme.primary,
        prompt: t('evesense.router.calendarPrompt'),
        subPrompt: t('evesense.router.calendarDescription'),
      },
      {
        id: 'incident',
        label: t('evesense.router.incident'),
        icon: Zap,
        color: theme.primary,
        prompt: t('evesense.router.incidentPrompt'),
        subPrompt: t('evesense.router.incidentDescription'),
      },
    ],
    [t, theme.primary],
  );
  const profileTasks = useMemo(() => new Map(profiles.flatMap(profile => {
    const task = tasks.find(item => item.pinned && item.templateId === (profile.id === 'incident' ? 'field_report' : profile.id) && item.name === profile.label);
    return task ? [[profile.id, task] as const] : [];
  })), [tasks, profiles]);
  const pinnedTasks = useMemo(() => tasks.filter(task => task.pinned && !(
    appearance.showProfiles && [...profileTasks.values()].some(item => item.id === task.id)
  )), [tasks, profileTasks, appearance.showProfiles]);
  const detection = useMemo(
    () => resolveIntent(routingMode, activeProfile, draft.note),
    [routingMode, activeProfile, draft.note],
  );
  const currentProfile =
    profiles.find(profile => profile.id === detection.intent) ?? profiles[0];
  const styles = useMemo(
    () => createStyles(theme, tabBarIndicatorInsets.bottom + Spacing.sm, radiusTokens.smControl),
    [theme, tabBarIndicatorInsets.bottom, radiusTokens.smControl],
  );
  const chatMode =
    destinationId === 'device' ? 'edge_local'
    : destinationId && routingMode === 'edge_local' ? 'hybrid_auto'
    : routingMode;
  const boundConnection = useMemo(() => {
    if (chatMode === 'edge_local') return undefined;
    if (destinationId) return connections.find(connection => connection.id === destinationId);
    if (selectedTask && tasks.some(task => task.id === selectedTask.id)) {
      return connections.find(connection => connection.id === selectedTask.connectionId);
    }
    if (selectedTask && !selectedTask.connectionId) {
      // No own destination: only a kind the template ships for, never the first connection.
      return connectionForTemplate(templateProviders(selectedTask.templateId), connections);
    }
    return (
      connections.find(connection => connection.provider === 'make') ??
      connections.find(connection => connection.provider !== 'device')
    );
  }, [connections, chatMode, destinationId, selectedTask, tasks]);
  // A new processing mode (picked anywhere) drops the per-capture destination.
  useEffect(() => setDestinationId(undefined), [routingMode]);
  const destinationLabel =
    chatMode === 'edge_local' ||
    (chatMode === 'hybrid_auto' && (!boundConnection || boundConnection.provider === 'device'))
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

  const sheetOpenRef = useRef(false);
  sheetOpenRef.current = confirmationVisible;
  const focusedRef = useRef(focused);
  focusedRef.current = focused;
  /** Listening starts silent, so the microphone never hears the app itself. */
  const openHandsFree = useCallback(() => {
    if (disabled) return false;
    return enterHandsFree(() => {
      stopSpeaking();
      handsFreeOpen.current = true;
      setHandsFree(true);
    }, () => { if (hapticsEnabled) haptics.light(); }, handsFreeOpen.current);
  }, [disabled, enterHandsFree, hapticsEnabled]);
  /** The next time the chat opens it continues the same conversation. */
  const [keepThread, setKeepThread] = useState(false);
  const followUp = useFollowUpListening(() => {
    if (!focusedRef.current || sendingRef.current) return;
    if (!openHandsFree()) return;
    setKeepThread(true);
    setConfirmationVisible(false);
  });
  const startHandsFree = useCallback(() => {
    if (!openHandsFree()) return false;
    followUp.end();
    setKeepThread(false);
    setLastReply('');
    return true;
  }, [followUp, openHandsFree]);
  /** After a capture went through: keep the conversation going if it began by voice. */
  const continueTalking = useCallback(
    (reply: string) => {
      if (!voiceSettings.continuousConversation) return;
      setLastReply(reply);
      const tuning = VOICE_TUNING[voiceSettings.aiVoice] ?? VOICE_TUNING.female_warm;
      followUp.replied(reply, tuning.rate * voiceSettings.speechRate);
    },
    [followUp, voiceSettings],
  );
  const signalOutcome = useCallback(
    (outcome: CaptureOutcome) =>
      playCaptureHaptic(outcome, gestureSettings.spatialHaptics, hapticsEnabled),
    [gestureSettings.spatialHaptics, hapticsEnabled],
  );

  const refreshHistory = useCallback(async () => {
    try {
      setLocalEvents(await offlineQueue.getQueue());
      setHistoryError(false);
    } catch {
      setHistoryError(true);
    }
    // The row is a shortcut; an unreadable journal is reported on Activity.
    setSentEntries(await dispatchHistory.read().catch(() => []));
  }, []);
  useFocusEffect(
    useCallback(() => {
      refreshHistory();
    }, [refreshHistory]),
  );
  useEffect(() => onOutboxChanged(() => refreshHistory()), [refreshHistory]);
  useEffect(() => onHistoryChanged(() => refreshHistory()), [refreshHistory]);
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
      if (disabled || action === 'none' || handsFreeOpen.current || microphoneOwner()) return;
      followUp.end();
      setJustSent(undefined);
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
      setDestinationId(undefined);
      setActiveProfile(matchedMode);
      setDraft({ note: '' });
      setHeardNote('');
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
    [disabled, activeProfile, profiles, followUp],
  );

  const openSavedTask = (task: QuickTask) => {
    if (disabled || handsFreeOpen.current || microphoneOwner()) return;
    followUp.end();
    setJustSent(undefined);
    captureEventId.current = generateId();
    setDestinationId(undefined);
    setSelectedTask(task);
    setActiveProfile(task.templateId === 'ai_invoice' || task.templateId === 'expense' || task.templateId === 'expense_evidence' ? 'expense'
      : task.templateId === 'inventory' ? 'inventory' : task.templateId === 'calendar' ? 'calendar'
      : task.templateId === 'field_report' ? 'incident' : 'auto');
    setDraft({ note: '' });
    setHeardNote('');
    setCurrentTriggerSource('quick_chip');
    setTransmissionFeedback({ type: 'idle', message: '' });
    setConfirmationVisible(true);
  };

  const handleDoubleTapViewfinder = useCallback(() => {
    if (!gestureSettings.doubleTapViewfinder || handsFreeOpen.current || microphoneOwner()) return;
    const now = Date.now();
    if (now - lastTapRef.current < 350) {
      lastTapRef.current = 0;
      triggerActionNode(gestureSettings.doubleTapAction, 'double_tap');
    } else {
      lastTapRef.current = now;
    }
  }, [gestureSettings, triggerActionNode]);

  const buildPayload = useCallback(
    (capture: CaptureDraft, extra: Record<string, unknown> = {}): DispatchTaskPayload => {
      const { fields, ...content } = capture;
      const inferred = resolveIntent(chatMode, activeProfile, capture.note);
      return {
        ...content,
        eventId: captureEventId.current ?? selectedTask?.id,
        routingMode: chatMode,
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
        data: { profileId: activeProfile, destination: destinationLabel, ...(fields ? { fields: captureFieldValues(fields) } : null), ...extra },
      };
    },
    [chatMode, activeProfile, selectedTask, currentTriggerSource, hapticsEnabled, destinationLabel],
  );

  const handleConfirmTransmission = useCallback(
    async (capture: CaptureDraft, archiveOnly = false, keepOnDevice = false) => {
      if (!selectedTask || sendingRef.current || hydration !== 'ready') return;
      const invalid = capture.fields && captureFieldsError(capture.fields);
      if (invalid) {
        setTransmissionFeedback({ type: 'error', message: t('evesense.chat.workflow.fixField', { field: invalid }) });
        return;
      }
      const missing = missingCaptureInput(selectedTask.templateId, capture);
      if (missing) {
        setTransmissionFeedback({ type: 'error', message: t(`evesense.archive.required.${missing}`) });
        return;
      }
      if (
        !capture.note.trim() &&
        !capture.imageBase64 &&
        !capture.files?.length &&
        !hasCaptureFieldContent(capture.fields)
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
        const payload = buildPayload(capture);
        if (keepOnDevice) payload.routingMode = 'edge_local';
        const saveLocally = archiveOnly || (selectedTask.archive?.enabled &&
          (payload.routingMode === 'edge_local' || !boundConnection || boundConnection.provider === 'device'));
        if (!saveLocally) {
          // Same content sent moments ago as another capture: ask once, a second tap sends.
          const fingerprint = contentFingerprint(selectedTask.id, payload);
          const earlier = findRecentDuplicate(await dispatchHistory.read().catch(() => []), fingerprint, payload.eventId);
          if (earlier && duplicateAck.current !== fingerprint) {
            duplicateAck.current = fingerprint;
            const at = new Date(earlier.timestamp);
            const time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`;
            setTransmissionFeedback({ type: 'error', message: t('evesense.router.duplicateWarning', { time }) });
            return;
          }
        }
        duplicateAck.current = undefined;
        const result = saveLocally
          ? await dispatchWithArchive(undefined, selectedTask, { ...payload, routingMode: 'edge_local' },
              async () => ({ success: true, delivery: 'local', processingState: 'local', message: t('evesense.archive.localSaved') }))
          : await dispatchTrackedTask(keepOnDevice ? undefined : boundConnection, selectedTask, payload);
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
          delivery: result.delivery,
          reply,
          suggestions: cloudReply ? parseSuggestions(result.data) : [],
          fields: ['accepted', 'completed', 'review_required'].includes(result.processingState ?? '') && result.delivery === 'remote'
            ? parseWorkflowFields(result.data) : [],
        });
        signalOutcome(captureOutcome(result));
        if (result.success && result.delivery === 'remote' && boundConnection) {
          setJustSent({ destination: boundConnection.name, name: selectedTask.name, at: new Date() });
        }
        if (result.hitl) {
          // The workflow asks the user to choose (SRS §7.4): swap to the confirmation sheet.
          setConfirmationVisible(false);
          setHitlLive(result.hitl);
          // The user has to choose on screen first.
          followUp.end();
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
        if (result.success && !result.hitl) continueTalking(reply ?? result.message);
        await refreshHistory();
      } catch {
        signalOutcome('error');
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
      buildPayload,
      boundConnection,
      t,
      refreshHistory,
      voiceSettings,
      signalOutcome,
      continueTalking,
      followUp,
    ],
  );

  /** Queue the capture for later (a time, or the next unmetered network). */
  const handleSchedule = async (capture: CaptureDraft, choice: { at?: string; wifiOnly?: boolean }) => {
    if (!selectedTask || sendingRef.current || hydration !== 'ready') return;
    sendingRef.current = true;
    setIsTransmitting(true);
    try {
      const payload = buildPayload(capture, {
        connectionId: boundConnection?.id,
        wifiOnly: choice.wifiOnly,
        scheduledAt: choice.at,
      });
      await offlineQueue.enqueue(selectedTask, payload, undefined, {
        status: 'pending',
        nextAttemptAt: choice.at ?? new Date().toISOString(),
      });
      const message = choice.at
        ? t('evesense.chat.send.scheduled', { time: new Date(choice.at).toLocaleString(i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US', { dateStyle: 'short', timeStyle: 'short' }) })
        : t('evesense.chat.send.waitingWifi');
      setTransmissionFeedback({ type: 'success', processingState: 'queued', message });
      signalOutcome('queued');
      continueTalking(message);
      await refreshHistory();
    } catch {
      signalOutcome('error');
      setTransmissionFeedback({ type: 'error', message: t('evesense.storageError') });
    } finally {
      sendingRef.current = false;
      setIsTransmitting(false);
    }
  };

  /** One event per destination, sent one after another. */
  const handleSendMany = async (capture: CaptureDraft, connectionIds: string[]) => {
    if (!selectedTask || sendingRef.current || hydration !== 'ready') return;
    sendingRef.current = true;
    setIsTransmitting(true);
    try {
      const lines: string[] = [];
      let failed = 0;
      let queued = 0;
      for (const [index, id] of connectionIds.entries()) {
        const connection = connections.find(item => item.id === id);
        if (!connection) continue;
        const payload = buildPayload(capture, { connectionId: id, destination: connection.name });
        const result = await dispatchTrackedTask(connection, selectedTask, {
          ...payload,
          eventId: index === 0 ? payload.eventId : generateId(),
          // Earlier turns belong to the chosen destination only.
          history: id === boundConnection?.id ? payload.history : undefined,
          routingMode: payload.routingMode === 'edge_local' ? 'hybrid_auto' : payload.routingMode,
        });
        const outcome = captureOutcome(result);
        if (outcome === 'error') failed += 1;
        if (outcome === 'queued') queued += 1;
        lines.push(`${connection.name}: ${result.message}`);
      }
      setTransmissionFeedback({ type: failed || queued ? 'error' : 'success', message: lines.join('\n') });
      signalOutcome(failed ? 'error' : queued ? 'queued' : 'success');
      if (!failed && !queued) continueTalking(lines.join('\n'));
      await refreshHistory();
    } catch {
      signalOutcome('error');
      setTransmissionFeedback({ type: 'error', message: t('evesense.storageError') });
    } finally {
      sendingRef.current = false;
      setIsTransmitting(false);
    }
  };

  /** Switches what this capture is, keeping its content (same task id, same draft). */
  const selectTemplate = (templateId: EveSenseTemplateId) => {
    const preset = EVE_SENSE_TEMPLATES.find(item => item.id === templateId);
    setActiveProfile(
      templateId === 'ai_invoice' || templateId === 'expense' || templateId === 'expense_evidence' ? 'expense'
        : templateId === 'inventory' ? 'inventory'
        : templateId === 'calendar' ? 'calendar'
        : templateId === 'field_report' ? 'incident'
        : 'auto',
    );
    setSelectedTask(current =>
      current && {
        ...current,
        templateId,
        name: t(`evesense.templates.${templateId}.title`),
        archive: preset?.defaults.archive ? { ...preset.defaults.archive } : current.archive,
      },
    );
  };

  /** Confirmation picked another task: same capture (same id), that task's workflow and destination. */
  const pickTask = (task: QuickTask) => {
    setSelectedTask(current => current && { ...task, id: current.id });
    setDestinationId(task.connectionId);
    setActiveProfile(task.templateId === 'ai_invoice' || task.templateId === 'expense' || task.templateId === 'expense_evidence' ? 'expense' : 'auto');
  };

  /** "Keep a record" for this capture only; stays on the device. */
  const toggleArchive = (enabled: boolean) => {
    const journal = EVE_SENSE_TEMPLATES.find(item => item.id === 'conversation_journal')?.defaults.archive;
    setSelectedTask(current => {
      if (!current) return current;
      if (current.archive) return { ...current, archive: { ...current.archive, enabled } };
      return journal ? { ...current, archive: { ...journal, enabled, destination: 'local' } } : current;
    });
  };

  useWidgetActions(!disabled && introSeen, action => {
    // A draft that is already open wins over a new shortcut.
    if (action === 'open' || confirmationVisible || handsFree) return;
    navigation.dispatch(StackActions.popTo('MainTabs', { screen: 'EveSenseHome' }));
    if (action === 'voice') startHandsFree();
    else if (action === 'camera') triggerActionNode(activeProfile, 'manual_fab');
    else if (action === 'write') triggerActionNode(activeProfile, 'quick_chip');
    else triggerActionNode('expense', 'manual_fab');
  });

  // Real shake: only while Capture is on screen and no capture sheet is open.
  const triggerRef = useRef(triggerActionNode);
  triggerRef.current = triggerActionNode;
  const shakeArmed =
    gestureSettings.shakeToTrigger &&
    gestureSettings.shakeAction !== 'none' &&
    focused &&
    introSeen &&
    !confirmationVisible &&
    !handsFree &&
    !disabled;
  useEffect(() => {
    if (!shakeArmed) return;
    return subscribeShake(gestureSettings.shakeSensitivity, () => {
      if (handsFreeOpen.current || microphoneOwner()) return;
      if (hapticsEnabled) haptics.heavy();
      triggerRef.current(gestureSettings.shakeAction, 'shake_gesture');
    });
  }, [shakeArmed, gestureSettings.shakeSensitivity, gestureSettings.shakeAction, hapticsEnabled]);

  // Content shared from another app opens a draft to review; nothing is sent.
  // Shares wait while the introduction is still on screen.
  useSharedContent(content => {
    followUp.end();
    setShareQueue(queue => enqueueShare(queue, content));
    if (sheetOpenRef.current) return;
    sheetOpenRef.current = true;
    setHandsFree(false);
    navigation.dispatch(StackActions.popTo('MainTabs', { screen: 'EveSenseHome' }));
    triggerRef.current(activeProfile, 'quick_chip');
  }, hydration === 'ready' && introSeen);

  // Queued deliveries and failures need the user; on-device saves do not.
  const unsent = localEvents.filter(
    event => event.status === 'failed' || (event.status === 'pending' && !!event.nextAttemptAt && !plannedSend(event)),
  ).length;
  // Home describes the global setup, independently of the last capture's destination.
  const homeConnection = connections.find(connection => connection.provider === 'make') ??
    connections.find(connection => connection.provider !== 'device');
  const needsConnection = !homeConnection && routingMode !== 'edge_local';
  const homeDestinationLabel = needsConnection
    ? t('evesense.home.noCloud')
    : routingMode === 'edge_local'
      ? t('evesense.router.localDestination')
      : homeConnection?.name ?? t('evesense.router.connectionRequired');
  const bannerNotice = needsConnection
    ? {
        id: 'connect',
        icon: CloudOff,
        title: t('evesense.banner.connectTitle'),
        text: t('evesense.banner.connectText'),
        cta: t('evesense.router.connect'),
        onPress: () => navigation.navigate('AdvancedSettings'),
      }
    : unsent > 0
      ? {
          id: 'unsent',
          icon: CloudOff,
          title: t('evesense.banner.unsentTitle', { count: unsent }),
          text: t('evesense.banner.unsentText'),
          cta: t('evesense.banner.unsentCta'),
          onPress: () => navigation.navigate('Activity'),
        }
      : justSent
        ? {
            id: 'sent',
            icon: CircleCheck,
            title: t('evesense.banner.sentTitle', { destination: justSent.destination }),
            text: t('evesense.banner.sentText', {
              name: justSent.name,
              time: justSent.at.toLocaleTimeString(i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' }),
            }),
            cta: t('evesense.banner.sentCta'),
            onPress: () => {
              setJustSent(undefined);
              navigation.navigate('Activity');
            },
          }
        : undefined;
  // Only features that exist today are advertised.
  const openGestures = () => navigation.navigate('GestureVoiceSettings');
  const tip = (
    id: 'shake' | 'doubleTap' | 'hold' | 'lock' | 'widget' | 'edge' | 'offline' | 'look' | 'guide',
    icon: typeof Mic,
    onPress: () => void,
  ) => ({
    id,
    icon,
    onPress,
    title: t(`evesense.banner.tips.${id}.title`),
    text: t(`evesense.banner.tips.${id}.text`),
    cta: t(`evesense.banner.tips.${id}.cta`),
  });
  const bannerTips = [
    tip('shake', Vibrate, openGestures),
    tip('doubleTap', Camera, openGestures),
    tip('hold', Hand, openGestures),
    tip('lock', Lock, () => !disabled && startHandsFree()),
    ...(isDeviceModuleAvailable()
      ? [tip('widget', LayoutGrid, () => { pinCaptureWidget().catch(() => undefined); })]
      : []),
    ...(appearance.edgeHandle
      ? [tip('edge', PanelRightOpen, () => navigation.navigate('AppearanceSettings'))]
      : []),
    tip('offline', CloudOff, () => navigation.navigate('Activity')),
    tip('look', PaletteIcon, () => navigation.navigate('AppearanceSettings')),
    tip('guide', HelpCircle, () => setIntroSeen(false)),
  ];
  // The introduction only appears on an otherwise empty screen: never over a
  // sheet, a confirmation, a pairing request or an incoming share.
  const guideVisible =
    hydration === 'ready' &&
    !introSeen &&
    focused &&
    !confirmationVisible &&
    !handsFree &&
    !hitlLive &&
    !pairing.payload &&
    !pairing.error &&
    shareQueue.length === 0;
  return (
    <AppScreenLayout
      indicatorInsets={tabBarIndicatorInsets}
      scrollRef={contentScrollRef}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentContainer}
      header={{
        title: t('evesense.brand'),
        leftContainerStyle: styles.headerLeft,
        leftAction: (
          <PressableScale
            testID="open-intro"
            accessibilityLabel={t('evesense.intro.reopen')}
            onPress={() => setIntroSeen(false)}
            style={styles.headerBrandBadge}
          >
            <Sparkles size={18} color={accentColor} />
          </PressableScale>
        ),
        rightAction: (
          <View style={styles.headerActions}>
            <PressableScale
              testID="open-appearance"
              accessibilityLabel={t('evesense.appearance.title')}
              onPress={() => navigation.navigate('AppearanceSettings')}
              style={styles.headerBrandBadge}
            >
              <PaletteIcon size={18} color={accentColor} />
            </PressableScale>
            <PressableScale
              accessibilityLabel={t('evesense.router.settings')}
              onPress={() => navigation.navigate('AdvancedSettings')}
              style={styles.routingChip}
            >
                <AppText style={styles.routingChipText}>
                {t(`evesense.router.modes.${routingMode}.short`)}
              </AppText>
            </PressableScale>
          </View>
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
      {appearance.showProfiles && (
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
            {profiles.map(profile => {
              const task = profileTasks.get(profile.id);
              return task ? (
                <View key={profile.id} testID={`profile-${profile.id}`} onLayout={event => {
                  profileLayouts.current.set(profile.id, event.nativeEvent.layout);
                  if (profile.id === detection.intent) revealSelectedProfile();
                }}>
                  <TaskChip circular testID={`run-task-${task.id}`} title={task.name} icon={profile.icon} color={theme.primary} disabled={disabled} selected={detection.intent === profile.id} locked={activeProfile === profile.id && activeProfile !== 'auto'} accessibilityLabel={t('evesense.home.runTask', { name: task.name })} onRun={() => openSavedTask(task)} />
                </View>
              ) : <StoryBubble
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
                  setJustSent(undefined);
                  setActiveProfile(profile.id);
                  setDraft({ note: '' });
                }}
              />;
            })}
          </AppScrollView>
        </FadeInView>
      )}

      <FadeInView index={2} style={styles.captureArea}>
        <CaptureHero
          profile={currentProfile}
          automatic={activeProfile === 'auto'}
          subPrompt={
            routingMode === 'edge_local' && activeProfile === 'auto'
              ? t('evesense.router.edgeHint')
              : currentProfile.subPrompt
          }
          destinationLabel={homeDestinationLabel}
          destinationWarning={needsConnection}
          destinationAccessibilityLabel={
            needsConnection ? t('evesense.router.connect') : t('evesense.router.settings')
          }
          onDestinationPress={() => navigation.navigate('AdvancedSettings')}
          notice={bannerNotice}
          tips={appearance.tips ? bannerTips : []}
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
          footer={
            <>
              {appearance.showTasks && pinnedTasks.length > 0 && (
                <View testID="pinned-tasks" style={pinnedTaskSectionStyles.section}>
                  <AppText variant="caption" color={theme.textSecondary} style={pinnedTaskSectionStyles.label}>
                    {t('evesense.home.pinnedTasks')}
                  </AppText>
                  <AppScrollView
                    horizontal
                    indicatorVisible={false}
                    removeClippedSubviews={false}
                    showsHorizontalScrollIndicator={false}
                    containerStyle={styles.dockRail}
                    contentContainerStyle={styles.dockRow}
                  >
                    {pinnedTasks.map(task => {
                        const { Icon } = templatePresentation(
                          task.templateId,
                        );
                        return (
                          <TaskChip
                            key={task.id}
                            testID={`run-task-${task.id}`}
                            editTestID={`edit-task-${task.id}`}
                            flat
                            title={task.name}
                            icon={Icon}
                            color={theme.primary}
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
                      })}
                    <PressableScale
                      testID="home-add-task"
                      accessibilityLabel={t('evesense.home.add')}
                      onPress={() => navigation.navigate('TemplateLibrary')}
                      style={styles.dockAdd}
                    >
                      <Plus size={18} color={accentColor} />
                    </PressableScale>
                  </AppScrollView>
                </View>
              )}
              {!appearance.showProfiles && (!appearance.showTasks || pinnedTasks.length === 0) && (
                <TextLinkButton testID="home-add-task" title={t('evesense.home.add')} icon={Plus} accessibilityLabel={t('evesense.home.emptyWidgetAction')} onPress={() => navigation.navigate('TemplateLibrary')} />
              )}
              <RecentRow
                latest={latestCapture(localEvents, sentEntries, tasks)}
                error={historyError ? t('evesense.storageError') : undefined}
                onOpen={() => navigation.navigate('Activity')}
              />
            </>
          }
          onLockVoice={() => {
            setIsRecording(false);
            startHandsFree();
          }}
        />
        {appearance.edgeHandle && (
          <EdgeTray
            handleLabel={t('evesense.edge.handle')}
            closeLabel={t('evesense.edge.close')}
            manageLabel={t('evesense.edge.manage')}
            onManage={() => navigation.navigate('AppearanceSettings')}
            items={[
              { id: 'capture', label: t('evesense.router.capture'), icon: Camera, onPress: () => triggerActionNode(activeProfile, 'manual_fab') },
              { id: 'voice', label: t('evesense.handsFree.title'), icon: Mic, onPress: () => !disabled && startHandsFree() },
              { id: 'write', label: t('evesense.router.writeMessage'), icon: MessageSquare, onPress: () => triggerActionNode(activeProfile, 'quick_chip') },
              ...tasks.slice(0, 2).map(task => ({
                id: task.id,
                label: task.name,
                icon: templatePresentation(task.templateId).Icon,
                onPress: () => openSavedTask(task),
              })),
            ]}
          />
        )}
      </FadeInView>


      <HitlSheet record={hitlLive} countdown onClose={() => setHitlLive(null)} />
      <IntroGuide
        visible={guideVisible}
        onDone={() => setIntroSeen(true)}
      />
      <HandsFreeSheet
        visible={handsFree && focused}
        offline={routingMode === 'edge_local'}
        reply={lastReply}
        onClose={() => {
          followUp.end();
          handsFreeOpen.current = false;
          setHandsFree(false);
        }}
        onReview={(text, review) => {
          handsFreeOpen.current = false;
          setHandsFree(false);
          if (review) {
            const installed = tasks.find(task => task.templateId === review.templateId);
            if (installed) openSavedTask(installed);
            else {
              triggerActionNode(review.intent, 'voice_wake');
              selectTemplate(review.templateId);
            }
            setCurrentTriggerSource('voice_wake');
          } else triggerActionNode(activeProfile, 'quick_chip');
          setHeardNote(text);
          followUp.begin();
        }}
        onOpenActivity={() => {
          followUp.end();
          handsFreeOpen.current = false;
          setHandsFree(false);
          navigation.navigate('Activity');
        }}
      />
      <PairingSheet payload={pairing.payload} error={pairing.error} onClose={pairing.close} />
      <MultimodalDialogueSheet
        visible={confirmationVisible}
        onClose={() => {
          if (sendingRef.current) return;
          followUp.end();
          setKeepThread(false);
          setConfirmationVisible(false);
        }}
        keepThread={keepThread}
        onPickTask={pickTask}
        shared={shareQueue[0] ?? null}
        onSharedConsumed={() => setShareQueue(queue => queue.slice(1))}
        selectedTask={selectedTask}
        initialNote={heardNote}
        activeProfileLabel={currentProfile.label}
        activeProfileColor={currentProfile.color}
        boundConnection={boundConnection}
        destinationLabel={destinationLabel}
        triggerSource={currentTriggerSource}
        routingMode={chatMode}
        inferredIntent={detection.intent}
        connections={connections}
        selectedConnectionId={destinationId}
        onSelectDestination={setDestinationId}
        onSelectIntent={setActiveProfile}
        onSelectTemplate={selectTemplate}
        onSaveLocal={capture => handleConfirmTransmission(capture, false, true)}
        onSchedule={handleSchedule}
        onSendMany={handleSendMany}
        onToggleArchive={toggleArchive}
        onNewCapture={() => {
          followUp.end();
          captureEventId.current = generateId();
          setTransmissionFeedback({ type: 'idle', message: '' });
        }}
        onHandsFree={() => {
          if (startHandsFree()) setConfirmationVisible(false);
        }}
        onOpenActivity={() => {
          followUp.end();
          setConfirmationVisible(false);
          navigation.navigate('Activity');
        }}
        onDraftChange={handleDraftChange}
        onConfirmDispatch={handleConfirmTransmission}
        onSaveArchive={capture => handleConfirmTransmission(capture, true)}
        isTransmitting={isTransmitting}
        transmissionFeedback={transmissionFeedback}
      />
    </AppScreenLayout>
  );
};
