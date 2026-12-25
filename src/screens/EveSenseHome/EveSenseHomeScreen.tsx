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
import { StackActions, useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  Palette as PaletteIcon,
  Plus,
  Camera,
  MessageSquare,
  Mic,
} from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppScreenLayout,
  AppText,
  AppScrollView,
} from '@/components';
import { ControlSize, Spacing } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { offlineQueue, resolveIntent } from '@/services/evesense';
import type { HitlRecord } from '@/services/evesense';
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
import { useCaptureHistory } from './useCaptureHistory';
import {
  buildCapturePayload,
  captureProblem,
  clockLabel,
  cloudReplyOf,
  deliveryMessage,
  fanOutOutcome,
  fanOutPayload,
  savesOnDevice,
  workflowFollowUps,
} from './captureSend';
import { useHomeBanner } from './useHomeBanner';
import { pinnedTasksOutsideProfiles, tasksBehindProfiles, useSensingProfiles } from './useSensingProfiles';
import {
  captureRoutingMode,
  countUnsent,
  destinationForPickedTask,
  isCaptureDestination,
  isExpenseTemplate,
  profileForTemplate,
  resolveCaptureConnection,
  staysOnDevice,
} from './captureDestination';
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
import { JadeRabbit } from '@/screens/EveSenseShared/appearance';
import { templatePresentation } from '@/screens/TemplateLibrary/presentation';
import {
  dispatchHistory,
  dispatchTrackedTask,
} from '@/services/evesense/dispatchHistory';
import { contentFingerprint, findRecentDuplicate } from '@/services/evesense/duplicateGuard';
import { latestCapture, RecentRow } from './components/RecentRow';
import { speak, stopSpeaking, subscribeShake, VOICE_TUNING } from '@/services/device';
import { useSharedContent, type SharedContent } from '@/services/device/shareIn';
import { generateLocalReply } from '@/services/ai/onDevice/localModel';
import { dispatchWithArchive } from '@/services/evesense/archiveDispatch';
import type { DispatchResult, DispatchTaskPayload } from '@/services/evesense/dispatcher';
import type { ProcessingState } from '@/services/evesense/deliveryStatus';
import { EVE_SENSE_TEMPLATES } from '@/constants/evesenseTemplates';
import type { CaptureDraft } from './types';
import { localeTag } from '@/utils/localeTag';
import { repliesEnabled, speechLanguageOf } from './replyFeedback';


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
  const { localEvents, sentEntries, historyError, refreshHistory } = useCaptureHistory();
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
  /** Bumped by every send, so a late on-device reply never lands on a newer one. */
  const sendSeq = useRef(0);
  /** Content the user already chose to send again despite the duplicate warning. */
  const duplicateAck = useRef<string | undefined>(undefined);
  const profiles = useSensingProfiles(theme.primary);
  const profileTasks = useMemo(() => tasksBehindProfiles(profiles, tasks), [tasks, profiles]);
  const pinnedTasks = useMemo(
    () => pinnedTasksOutsideProfiles(tasks, profileTasks, appearance.showProfiles),
    [tasks, profileTasks, appearance.showProfiles],
  );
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
  const chatMode = captureRoutingMode(routingMode, destinationId);
  const boundConnection = useMemo(
    () => resolveCaptureConnection({ mode: chatMode, destinationId, selectedTask, tasks, connections }),
    [connections, chatMode, destinationId, selectedTask, tasks],
  );
  // A new processing mode (picked anywhere) drops the per-capture destination.
  useEffect(() => setDestinationId(undefined), [routingMode]);
  const destinationLabel = staysOnDevice(chatMode, boundConnection)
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
      const savedTask = profileTasks.get(profile.id);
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
        // The profile's own task decides about replies; a new capture defaults to on.
        feedbackEnabled: repliesEnabled(savedTask),
        createdAt: now,
        updatedAt: now,
      });
      setTransmissionFeedback({ type: 'idle', message: '' });
      setConfirmationVisible(true);
    },
    [disabled, activeProfile, profiles, profileTasks, followUp],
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

  /** Event id of the last capture a workflow recorded: a correction typed next refers to it. */
  const lastRecordedEvent = useRef<string | undefined>(undefined);
  const buildPayload = useCallback(
    (capture: CaptureDraft, extra: Record<string, unknown> = {}): DispatchTaskPayload =>
      buildCapturePayload({
        capture,
        correctionOf: capture.correction ? lastRecordedEvent.current : undefined,
        routingMode: chatMode,
        profile: activeProfile,
        eventId: captureEventId.current ?? selectedTask?.id,
        triggerSource: currentTriggerSource,
        hapticFeedback: hapticsEnabled,
        destination: destinationLabel,
        extra,
      }),
    [chatMode, activeProfile, selectedTask, currentTriggerSource, hapticsEnabled, destinationLabel],
  );

  /** Reads the result aloud and keeps a voice conversation going, as the task allows. */
  const announceOutcome = useCallback(
    (result: DispatchResult, reply: string | undefined, feedbackOn: boolean, language?: string) => {
      const spoken = (feedbackOn ? reply : undefined) ?? result.message;
      if (voiceSettings.autoReadResponses) {
        speak(
          spoken,
          voiceSettings.aiVoice,
          voiceSettings.speechRate,
          language ?? speechLanguageOf(spoken, i18n.language),
        );
      }
      if (feedbackOn && result.success && !result.hitl) continueTalking(spoken);
    },
    [voiceSettings, i18n.language, continueTalking],
  );

  const handleConfirmTransmission = useCallback(
    async (capture: CaptureDraft, archiveOnly = false, keepOnDevice = false) => {
      if (!selectedTask || sendingRef.current || hydration !== 'ready') return;
      const problem = captureProblem(selectedTask.templateId, capture);
      if (problem) {
        setTransmissionFeedback({ type: 'error', message: t(problem.key, problem.options) });
        return;
      }
      sendingRef.current = true;
      setIsTransmitting(true);
      setTransmissionFeedback({ type: 'idle', message: '' });
      const seq = ++sendSeq.current;
      // Off: only the delivery status is shown and read; the reply stays in Activity.
      const feedbackOn = repliesEnabled(selectedTask);
      let localTurn: { note: string; result: DispatchResult } | undefined;
      try {
        const payload = buildPayload(capture);
        if (keepOnDevice) payload.routingMode = 'edge_local';
        const saveLocally = savesOnDevice({
          archiveOnly,
          task: selectedTask,
          routingMode: payload.routingMode,
          connection: boundConnection,
        });
        if (!saveLocally) {
          // Same content sent moments ago as another capture: ask once, a second tap sends.
          const fingerprint = contentFingerprint(selectedTask.id, payload);
          const earlier = findRecentDuplicate(await dispatchHistory.read().catch(() => []), fingerprint, payload.eventId);
          if (earlier && duplicateAck.current !== fingerprint) {
            duplicateAck.current = fingerprint;
            const time = clockLabel(new Date(earlier.timestamp));
            setTransmissionFeedback({ type: 'error', message: t('evesense.router.duplicateWarning', { time }) });
            return;
          }
        }
        duplicateAck.current = undefined;
        const result = saveLocally
          ? await dispatchWithArchive(undefined, selectedTask, { ...payload, routingMode: 'edge_local' },
              async () => ({ success: true, delivery: 'local', processingState: 'local', message: t('evesense.archive.localSaved') }))
          : await dispatchTrackedTask(keepOnDevice ? undefined : boundConnection, selectedTask, payload);
        const cloudReply = cloudReplyOf(result);
        // A question the workflow asks back is needed to finish the capture, so it always shows.
        const reply = feedbackOn || result.processingState === 'review_required' ? cloudReply : undefined;
        setTransmissionFeedback({
          type: result.success ? 'success' : 'error',
          message: deliveryMessage(result, reply, t('evesense.delivery.notRecorded')),
          processingState: result.processingState,
          delivery: result.delivery,
          reply,
          ...(reply ? workflowFollowUps(result, cloudReply) : workflowFollowUps(result)),
        });
        signalOutcome(captureOutcome(result));
        // A correction updates the record it fixes, so a second correction still points at that one.
        if (result.success && result.delivery === 'remote' && result.processingState !== 'review_required' && !capture.correction) {
          lastRecordedEvent.current = payload.eventId;
        }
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
        // Saved on the device: an installed on-device model may add a one-line
        // reply (nothing leaves the phone). Send is free again while it writes.
        if (feedbackOn && !cloudReply && result.success && result.delivery === 'local' && capture.note?.trim()) {
          localTurn = { note: capture.note, result };
        } else {
          announceOutcome(result, reply, feedbackOn);
        }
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
      if (!localTurn) return;
      const { note, result } = localTurn;
      // Dropped when the chat closed, another send started or a new capture began.
      const eventAtSend = captureEventId.current;
      const stillCurrent = () =>
        sendSeq.current === seq && sheetOpenRef.current && captureEventId.current === eventAtSend;
      const local = await generateLocalReply(note).catch(() => undefined);
      if (!stillCurrent()) return;
      if (local?.text) {
        setTransmissionFeedback(current => ({
          ...current,
          reply: local.text,
          message: deliveryMessage(result, local.text, t('evesense.delivery.notRecorded')),
        }));
      }
      announceOutcome(result, local?.text, true, local?.language);
    },
    [
      selectedTask,
      hydration,
      buildPayload,
      boundConnection,
      t,
      refreshHistory,
      signalOutcome,
      announceOutcome,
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
        ? t('evesense.chat.send.scheduled', { time: new Date(choice.at).toLocaleString(localeTag(i18n.language), { dateStyle: 'short', timeStyle: 'short' }) })
        : t('evesense.chat.send.waitingWifi');
      setTransmissionFeedback({ type: 'success', processingState: 'queued', message });
      signalOutcome('queued');
      if (repliesEnabled(selectedTask)) continueTalking(message);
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
      const results = [];
      for (const [index, id] of connectionIds.entries()) {
        const connection = connections.find(item => item.id === id && isCaptureDestination(item));
        if (!connection) continue;
        const payload = buildPayload(capture, { connectionId: id, destination: connection.name });
        const result = await dispatchTrackedTask(
          connection,
          selectedTask,
          fanOutPayload(payload, { index, connectionId: id, boundConnectionId: boundConnection?.id, newId: generateId }),
        );
        results.push(result);
        lines.push(`${connection.name}: ${result.message}`);
      }
      const outcome = fanOutOutcome(results);
      setTransmissionFeedback({ type: outcome === 'success' ? 'success' : 'error', message: lines.join('\n') });
      signalOutcome(outcome);
      if (outcome === 'success' && repliesEnabled(selectedTask)) continueTalking(lines.join('\n'));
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
    setActiveProfile(profileForTemplate(templateId));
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
    // In "On device" mode a task switch (also the automatic one after a receipt scan)
    // must not pull the capture out to that task's webhook.
    setDestinationId(destinationForPickedTask(routingMode, task));
    setActiveProfile(isExpenseTemplate(task.templateId) ? 'expense' : 'auto');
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
  const unsent = countUnsent(localEvents);
  const banner = useHomeBanner({
    connections,
    routingMode,
    unsent,
    justSent,
    widget: isDeviceModuleAvailable(),
    edgeHandle: appearance.edgeHandle,
    actions: {
      openConnections: () => navigation.navigate('AdvancedSettings'),
      openActivity: () => navigation.navigate('Activity'),
      openGestures: () => navigation.navigate('GestureVoiceSettings'),
      openAppearance: () => navigation.navigate('AppearanceSettings'),
      startHandsFree: () => { if (!disabled) startHandsFree(); },
      pinWidget: () => { pinCaptureWidget().catch(() => undefined); },
      reopenGuide: () => setIntroSeen(false),
      clearJustSent: () => setJustSent(undefined),
    },
  });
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
            <JadeRabbit size={ControlSize.sm.height - Spacing.xxs * 2} orbColor={accentColor} />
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
          destinationLabel={banner.destinationLabel}
          destinationWarning={banner.needsConnection}
          destinationAccessibilityLabel={
            banner.needsConnection ? t('evesense.router.connect') : t('evesense.router.settings')
          }
          onDestinationPress={() => navigation.navigate('AdvancedSettings')}
          notice={banner.notice}
          tips={appearance.tips ? banner.tips : []}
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
        chosenIntent={activeProfile}
        connections={connections}
        selectedConnectionId={destinationId}
        onSelectDestination={setDestinationId}
        onSelectIntent={setActiveProfile}
        onSelectTemplate={selectTemplate}
        onSaveLocal={capture => handleConfirmTransmission(capture, false, true)}
        onSchedule={handleSchedule}
        onSendMany={handleSendMany}
        onToggleArchive={toggleArchive}
        onNewCapture={reroute => {
          followUp.end();
          const eventId = generateId();
          captureEventId.current = eventId;
          setTransmissionFeedback({ type: 'idle', message: '' });
          if (!reroute) return;
          // The router picked the last task; the next capture starts from "Auto" again.
          const auto = profiles.find(item => item.id === 'auto') ?? profiles[0];
          const now = new Date().toISOString();
          setDestinationId(undefined);
          setActiveProfile('auto');
          setSelectedTask(current => current && {
            id: eventId,
            templateId: 'expense',
            templateVersion: 1,
            name: auto.label,
            pinned: false,
            reviewBeforeRun: true,
            includeNote: true,
            feedbackEnabled: current.feedbackEnabled,
            createdAt: now,
            updatedAt: now,
          });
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
