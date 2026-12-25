import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  Archive,
  Bell,
  CalendarPlus,
  Check,
  Copy,
  ListPlus,
  Pencil,
  Pin,
  SendHorizontal,
  Split,
  SquarePen,
  Trash2,
} from 'lucide-react-native';
import { AppText, AppButton } from '@/components';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { useThemeMode, useAppStore } from '@/hooks';
import { BorderRadius } from '@/constants';
import { parseReceiptText } from '@/services/ai';
import {
  prefillFields,
  preprocessCapture,
  preprocessWithRules,
  type PreprocessInput,
  type PreprocessResult,
  type PreprocessSuggestion,
} from '@/services/ai/onDevice/preprocess';
import { speak } from '@/services/device';
import type { RouterDecision, RouterFailureReason, RouterOption, RouterPrevious } from '@/services/ai/cloudRouter';
import {
  chatHistory,
  profileLabel,
  profileOfTaskId,
  profileTaskId,
  profileTemplateId,
  readRouterKey,
  REWRITE_MAX_HISTORY,
  routeWithCloud,
  routerTaskList,
  SKIPPED_ANSWER,
  useCloudRouter,
  type RouterProfile,
} from '@/services/ai/cloudRouter';
import {
  editImage,
  hasCaptureTools,
  recognizeText,
} from '@/services/device/captureTools';
import { captureDrafts, type CaptureFields, type SavedCapture } from '@/services/evesense/captureDrafts';
import { captureFieldsError, hasCaptureFieldContent, mergeCaptureFields, standardFieldKey, type WorkflowField } from '@/services/evesense/workflowFields';
import { historyFor, recordTurn, type ChatTurn } from '@/services/evesense/chatTurns';
import { formatVnd, frequentAmounts, maskSensitive, matchSlashCommands, parseAmountDigits } from '@/services/evesense/captureText';
import { jpegRotation, parseImageDataUri } from '@/services/evesense/media';
import { isGatewayWorkflowSignedOut } from '@/services/evesense/gatewayWorkflowAccess';
import { readSharedFiles, type SharedFiles } from '@/services/evesense/nativeMedia';
import type { SharedContent } from '@/services/device/shareIn';
import type { ImageAttachment } from '@/services/evesense/media';
import type { EveSenseTemplateId, InferredIntent } from '@/types/evesense';
import { useNativeCapture } from './useNativeCapture';
import { useQuickActions } from './useQuickActions';
import {
  appendDictation,
  appendLine,
  buildCaptureDraft,
  canSendCapture,
  clockTime,
  deliverySummary,
  exchangeOf,
  maskDraft,
  newCaptureKey,
  sharedNotice,
  sharedTextTrimmed,
  TILE_TEMPLATES,
  withAnswer,
  withoutEmptyRequired,
} from './sendState';
import { isCaptureDestination, staysOnDevice } from '../../captureDestination';
import { useDialogueDraft } from './useDialogueDraft';
import { CapturePhotoViewer } from '../CapturePhotoViewer';
import { missingCaptureInput } from '../../captureRequirements';
import type { CaptureDraft } from '../../types';
import type { MultimodalDialogueSheetProps } from './types';
import { createChatStyles } from './chat/styles';
import { Chip, INTENT_ICONS, bubbleText } from './chat/parts';
import { ChatHeader } from './chat/ChatHeader';
import { ComposerStatus } from './chat/ComposerStatus';
import { Composer } from './chat/Composer';
import { PhotoCard } from './chat/PhotoCard';
import { MediaFileRow } from './chat/MediaFileRow';
import { MessageBubble } from './chat/MessageBubble';
import { AttachmentEditor } from './chat/AttachmentEditor';
import { DeliveryStatus, ReplyBubble } from './chat/DeliveryStatus';
import { SplitReminder } from './chat/SplitReminder';
import { ConfirmCard } from './chat/ConfirmCard';
import { readPhotoText, taskFor, type PhotoReading } from '@/services/evesense/captureDetection';
import { MessageMenu, type MessageAction } from './chat/MessageMenu';
import { SlashMenu } from './chat/SlashMenu';
import { DestinationPill, DraftCard, SendMenuButton, type DraftRow } from './chat/DraftCard';
import { chatSendLayout, draftCardLayout } from './chat/draftCardStyles';
import { DiscardDialog } from './chat/DiscardDialog';
import { EmptyState, type TileId } from './chat/EmptyState';
import { FieldPanel, MAX_CUSTOM_FIELDS, type EditableField } from './chat/FieldPanel';
import { WorkflowFieldPanel } from './chat/WorkflowFieldPanel';
import { templateForm } from '@/services/evesense/workflowForm';
import { changePhotoForm, clearPhotoAmount, switchTemplateForm } from './chat/photoFields';
import { AttachPanel, type AttachAction, type AttachView } from './chat/AttachPanel';
import { SendPanel } from './chat/SendPanel';
import { OptionsPanel } from './chat/OptionsPanel';
import { HistoryPanel, useSavedCaptures } from './chat/HistoryPanel';
import { PhotoEditor } from './chat/PhotoEditor';
import { PastTurns, Suggestions, TypingBubble } from './chat/Thread';
import { AnalyzingStatus, LocalQuestion, RouterPickedLine } from './chat/LocalQuestion';
import { localeTag } from '@/utils/localeTag';

type PanelState = 'attach' | 'send' | 'options' | 'history' | 'editor' | { field: EditableField; index?: number } | { workflowKey: string } | null;

const INTENTS: InferredIntent[] = ['auto', 'expense', 'inventory', 'calendar', 'incident'];
/** Wait for typing or the photo reading to settle before reading the capture again. */
const PREPROCESS_DELAY_MS = 700;

/** The cloud router picks a task by itself only when at least this sure. */
const ROUTER_AUTO_PICK = 0.8;

/** A question from the cloud router ('change' is the task list behind "Change"). */
interface RouterAsk {
  kind: 'question' | 'change';
  text: string;
  options: RouterOption[];
  answer?: string;
  /** The note it follows, so it stays in place when more is written. */
  afterNote?: number;
  /** Answered by typing: the answer is the next note, not a bubble of its own. */
  typed?: boolean;
}

/** A question the phone asks before sending, and what the user picked. */
interface LocalAsk {
  text: string;
  suggestions: PreprocessSuggestion[];
  answer?: string;
}

/** Wait for the sheet to slide in before focusing its box. */
const OPEN_FOCUS_DELAY_MS = 350;

export const MultimodalDialogueSheet: React.FC<MultimodalDialogueSheetProps> = ({
  visible,
  onClose,
  selectedTask,
  initialNote,
  activeProfileLabel,
  boundConnection,
  destinationLabel,
  triggerSource = 'manual_fab',
  routingMode,
  inferredIntent,
  chosenIntent,
  onDraftChange,
  onConfirmDispatch: dispatchCapture,
  onSaveArchive,
  isTransmitting,
  transmissionFeedback,
  connections = [],
  selectedConnectionId,
  onSelectDestination,
  onSelectIntent,
  onSelectTemplate,
  onSaveLocal,
  onSchedule,
  onSendMany,
  onToggleArchive,
  onNewCapture,
  autoSendDelayMs = 3000,
  onHandsFree,
  onOpenActivity,
  shared,
  onSharedConsumed,
  keepThread = false,
  onPickTask,
}) => {
  const { t, i18n } = useTranslation();
  const { theme, isDark, radiusTokens } = useThemeMode();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () => createChatStyles(theme, isDark, radiusTokens, insets),
    [theme, isDark, radiusTokens, insets],
  );
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const chatRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const followLatest = useRef(true);
  const readingEarlier = useRef(false);
  const dialogue = useDialogueDraft();
  const {
    composer: inputQuestion,
    setComposer: setInputQuestion,
    messages: notes,
    editingId,
    note,
    reset: resetDialogue,
  } = dialogue;
  const [messageMenu, setMessageMenu] = useState<string | null>(null);
  const [deleteMessageId, setDeleteMessageId] = useState<string | null>(null);
  const [androidKeyboardHeight, setAndroidKeyboardHeight] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android' || !visible) {
      setAndroidKeyboardHeight(0);
      return;
    }
    const showSub = Keyboard.addListener('keyboardDidShow', event => {
      const next = Math.max(0, Math.round(event.endCoordinates.height));
      setAndroidKeyboardHeight(current => (current === next ? current : next));
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setAndroidKeyboardHeight(0);
    });
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);
  const [photoVisible, setPhotoVisible] = useState(false);
  const [closeConfirmation, setCloseConfirmation] = useState(false);
  const [attachment, setAttachment] = useState<ImageAttachment>();
  const [attachmentEditor, setAttachmentEditor] = useState(false);
  const [imageInput, setImageInput] = useState('');
  const [imageError, setImageError] = useState(false);
  const [attachmentReady, setAttachmentReady] = useState(false);
  const [panel, setPanel] = useState<PanelState>(null);
  const [attachView, setAttachView] = useState<AttachView>('main');
  const [fields, setFields] = useState<CaptureFields>({});
  const photoAmount = useRef<string | undefined>(undefined);
  const amountEdited = useRef(false);
  const textAmount = useRef<number | undefined>(undefined);
  const photoReadVersion = useRef(0);
  const confirmationTemplate = useRef<EveSenseTemplateId | undefined>(undefined);
  const onConfirmDispatch = (value: CaptureDraft) => {
    // Invalidate immediately, before the parent renders its transmitting state.
    photoReadVersion.current += 1;
    return dispatchCapture(value);
  };
  const formLanguage = useRef(i18n.language);
  formLanguage.current = i18n.language;
  const updateStandardField = (key: 'amount' | 'vendor' | 'category', value: string) => {
    if (key === 'amount') {
      amountEdited.current = true;
      photoAmount.current = undefined;
    }
    setFields(current => ({
      ...current, [key]: value,
      workflow: current.workflow?.map(field => standardFieldKey(field.key) === key ? { ...field, value, edited: true } : field),
    }));
  };
  const [notice, setNotice] = useState('');
  const [sentAt, setSentAt] = useState('');
  /** The finger is still on the mic (as opposed to a hands-free recording). */
  const [holding, setHolding] = useState(false);
  const [reminderHandled, setReminderHandled] = useState(false);
  const [stripMetadata, setStripMetadata] = useState(true);
  const imageVersion = useRef(0);
  const previewVersion = imageVersion.current;
  const dictationBase = useRef('');
  const scanNext = useRef(false);
  const captureKey = useRef(newCaptureKey());
  const recordedKey = useRef('');
  /** The capture whose files-not-kept warning was already shown before hands-free. */
  const filesWarned = useRef('');
  const saved = useSavedCaptures();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  /** Questions the AI asked about the capture being written, after which message. */
  const [asks, setAsks] = useState<{ after: number; text: string; suggestions: string[] }[]>([]);
  /** Index of the last note already sent as a tapped answer, so it is not counted as a new written one. */
  const [answeredNote, setAnsweredNote] = useState(-1);
  /** On-device pre-routing: photo text, the running model, its question and what it filled. */
  const [ocrText, setOcrText] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [localAsk, setLocalAsk] = useState<LocalAsk>();
  const preprocessRun = useRef<AbortController | undefined>(undefined);
  const lastPreprocess = useRef<{ key: string; result: PreprocessResult } | undefined>(undefined);
  const prefilled = useRef<Record<string, string>>({});
  const askedLocally = useRef(new Set<string>());
  /** Cloud router: its question, its greeting reply, values waiting for the picked task's form, and the task it picked. */
  const [routerAsk, setRouterAsk] = useState<RouterAsk>();
  /** Router questions already answered in this capture; they stay in the thread. */
  const [pastRouterAsks, setPastRouterAsks] = useState<RouterAsk[]>([]);
  /** Off-topic messages typed while the workflow asks back, with the AI's reply; the question stays open. */
  const [asides, setAsides] = useState<{ after: number; user: string; reply: string }[]>([]);
  /** The capture a workflow recorded last in this chat: the next message may correct it. */
  const [lastSent, setLastSent] = useState<RouterPrevious>();
  /** The router read the current message as a correction of `lastSent`. */
  const [correcting, setCorrecting] = useState(false);
  const routerAskRef = useRef<RouterAsk | undefined>(undefined);
  routerAskRef.current = routerAsk;
  /** A new router question replaces the open one; an answered one is kept above it. */
  const askRouter = (next: RouterAsk) => {
    const current = routerAskRef.current;
    if (current?.answer) setPastRouterAsks(list => (list.includes(current) ? list : [...list, current]));
    setRouterAsk(next);
  };
  const [routerChat, setRouterChat] = useState<{ text: string; options: RouterOption[]; forText: string }>();
  const [pendingFill, setPendingFill] = useState<{ templateId: string; fields: RouterDecision['fields'] }>();
  /** A reply to the workflow's question is checked first: it may be a new note for another task. */
  const [checkingReply, setCheckingReply] = useState(false);
  const [submitAfterReset, setSubmitAfterReset] = useState<string>();
  /** In the chat, a message the router sent to one of the user's tasks goes out without a Send tap. */
  const [autoSend, setAutoSend] = useState<{ text: string; task: string }>();
  const routerPicked = useRef<string | undefined>(undefined);
  /** A built-in profile the router switched to by itself. */
  const routerPickedProfile = useRef<RouterProfile | undefined>(undefined);
  const resetRouter = useRef<() => void>(() => undefined);
  const resetPreprocess = React.useCallback(() => {
    preprocessRun.current?.abort();
    preprocessRun.current = undefined;
    lastPreprocess.current = undefined;
    prefilled.current = {};
    askedLocally.current = new Set();
    setAnalyzing(false);
    setLocalAsk(undefined);
    setOcrText('');
    resetRouter.current();
    setRouterAsk(undefined);
    setPastRouterAsks([]);
    setAsides([]);
    setCorrecting(false);
    setRouterChat(undefined);
    setPendingFill(undefined);
    routerPicked.current = undefined;
    routerPickedProfile.current = undefined;
  }, []);
  const wasVisible = useRef(false);
  const keepThreadRef = useRef(keepThread);
  keepThreadRef.current = keepThread;

  const installed = useAppStore(state => state.quickTasks);
  const [reading, setReading] = useState<PhotoReading>();
  const [pickingTask, setPickingTask] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const pickTaskRef = useRef(onPickTask);
  const pickPhotoTask: NonNullable<typeof onPickTask> = task => {
    confirmationTemplate.current = task.templateId === selectedTask?.templateId ? undefined : task.templateId;
    onPickTask?.(task);
  };
  pickTaskRef.current = onPickTask ? pickPhotoTask : undefined;
  const installedRef = useRef(installed);
  installedRef.current = installed;
  const showImage = (image: ImageAttachment | undefined) => {
    setPhotoVisible(false);
    photoReadVersion.current += 1;
    const previousAmount = photoAmount.current;
    photoAmount.current = undefined;
    setFields(current => clearPhotoAmount(current, previousAmount));
    setReading(undefined);
    setOcrText('');
    imageVersion.current += 1;
    setAttachmentReady(false);
    setAttachment(image);
    setAttachmentEditor(false);
    setImageError(false);
  };
  const appendText = (text: string) =>
    setInputQuestion(current => appendLine(current, text));
  /** Late photo work only lands in the capture it started for, while the chat is open. */
  const stillCurrent = (key: string) => captureKey.current === key && visibleRef.current;
  const scanImage = async (image: ImageAttachment) => {
    const key = captureKey.current;
    try {
      const text = (await recognizeText(image.base64)).trim();
      if (!stillCurrent(key)) return;
      if (text) appendText(text);
      setNotice(t(text ? 'evesense.chat.photo.scanned' : 'evesense.chat.photo.noText'));
    } catch {
      if (stillCurrent(key)) setNotice(t('evesense.chat.photo.failed'));
    }
  };
  /** Re-encoding drops the photo's location and camera details, so the rotation is applied first. */
  const reencode = async (base64: string): Promise<ImageAttachment> => {
    const result = await editImage(base64, { rotate: jpegRotation(base64) });
    return { base64: result.base64, mimeType: 'image/jpeg', uri: `data:image/jpeg;base64,${result.base64}` };
  };
  const media = useNativeCapture(
    visible,
    selectedTask?.id,
    routingMode === 'edge_local',
    image => {
      const wantsScan = scanNext.current;
      scanNext.current = false;
      const key = captureKey.current;
      const accept = (next: ImageAttachment) => {
        if (!stillCurrent(key)) return;
        showImage(next);
        if (wantsScan) scanImage(next);
      };
      if (!stripMetadata || !hasCaptureTools()) {
        accept(image);
        return;
      }
      reencode(image.base64)
        .then(accept)
        .catch(() => accept(image));
    },
    text => setInputQuestion(appendDictation(dictationBase.current, text)),
  );

  const {
    completed,
    savedOnDevice,
    message: feedbackMessage,
    status: completedStatus,
  } = deliverySummary({
    feedback: transmissionFeedback,
    selectedTask,
    boundConnection,
    connections,
    savedWithoutDestinationText: t('evesense.chat.savedWithoutDestination'),
  });
  const busy = isTransmitting || completed;
  const receipt = useMemo(
    () => (inferredIntent === 'expense' && routingMode !== 'cloud_ai' ? parseReceiptText(note) : undefined),
    [inferredIntent, note, routingMode],
  );
  textAmount.current = receipt?.totalAmount;
  const local = staysOnDevice(routingMode, boundConnection);
  const history = useMemo(
    () => (local ? [] : historyFor(turns, boundConnection?.id)),
    [local, turns, boundConnection?.id],
  );
  const draft: CaptureDraft = useMemo(() => buildCaptureDraft({
    note,
    conversation: dialogue.conversation,
    files: media.files,
    attachment,
    attachmentReady,
    history,
    fields,
  }), [note, dialogue.conversation, attachment, attachmentReady, media.files, fields, history]);
  /** The AI could not finish and says what it needs: a turn of the chat, not an error. */
  const question =
    transmissionFeedback.processingState === 'review_required' ? transmissionFeedback.reply : undefined;
  const missing = missingCaptureInput(selectedTask?.templateId, draft);
  useEffect(() => {
    if (media.phase === 'idle') setHolding(false);
  }, [media.phase]);
  const slash = matchSlashCommands(inputQuestion);
  /** "/chi" is a command being typed, not something to send. */
  const typingCommand = slash.length > 0 && editingId === null;
  const hasContent = Boolean((typingCommand ? notes.length : note.trim()) || attachment || media.files.length || hasCaptureFieldContent(fields));
  /** What the user committed to the chat (not what is still being typed): the only text the cloud router reads. */
  const committedText = notes.map(message => message.text).join('\n').trim();
  /** Only a greeting or thanks so far: answered in the chat, nothing to send. */
  const greetingOnly = Boolean(
    routerChat && routerChat.forText === committedText && !inputQuestion.trim() && !attachment && !media.files.length && !hasCaptureFieldContent(fields),
  );
  /** The user wrote something after the workflow's last question: that text is the answer. */
  const appMode = useAppStore(state => state.routingMode);
  const cloudRouterEnabled = useAppStore(state => state.cloudRouterEnabled);
  const routerAllowed = visible && cloudRouterEnabled && appMode !== 'edge_local' &&
    (routingMode === 'cloud_ai' || routingMode === 'hybrid_auto');
  // In the chat the workflow asks for what it needs, so its empty required fields never block a send.
  const chatOnly = routerAllowed;
  const answeredInText = Boolean(question) && asks.length > 0 && notes.length - 1 > Math.max(asks[asks.length - 1].after, answeredNote);
  const relaxRequired = answeredInText || chatOnly;
  const invalidField = captureFieldsError(relaxRequired ? withoutEmptyRequired(draft).fields ?? fields : fields);
  const canSend = canSendCapture({
    busy,
    closeConfirmation,
    photoVisible,
    editing: editingId !== null,
    deleting: deleteMessageId !== null,
    hasContent: hasContent && !greetingOnly,
    typingCommand,
    imageError,
    attachmentPending: Boolean(attachment) && !attachmentReady,
    attachmentEditor,
    picking: media.picking,
    audioBusy: media.audioBusy,
    missingInput: Boolean(missing),
    invalidField: Boolean(invalidField),
    driveArchiveOffline: Boolean(selectedTask?.archive?.enabled && selectedTask.archive.destination === 'drive' && local),
  });
  const canCommitNote = !busy && Boolean(inputQuestion.trim()) && !media.audioBusy && !media.picking;
  const recording = media.phase !== 'idle' && !media.dictating;
  const availableConnections = connections.filter(item => isCaptureDestination(item) && !isGatewayWorkflowSignedOut(item));
  const cloudConnections = availableConnections.filter(item => item.provider !== 'device');

  // On-device pre-routing. Cloud AI keeps its rule: no local reading at all.
  const taskLocked = installed.some(task => task.name === selectedTask?.name);
  const preprocessInput = (): PreprocessInput => ({
    text: note,
    ocrText,
    selectedIntent: inferredIntent,
    templateId: selectedTask?.templateId,
    taskLocked,
    form: (fields.workflow ?? []).map(field => {
      const standard = standardFieldKey(field.key);
      return standard && fields[standard] !== undefined
        ? { ...field, value: fields[standard]!, edited: field.edited || (standard === 'amount' && amountEdited.current) }
        : field;
    }),
    amount: fields.amount,
    tasks: (onPickTask ? installed : []).map(task => ({ id: task.id, name: task.name, templateId: task.templateId })),
    recentAmounts: frequentAmounts(saved, fields.amount),
  });
  const preprocessInputRef = useRef(preprocessInput);
  preprocessInputRef.current = preprocessInput;

  // Cloud router (GPT-4o mini): Cloud AI and Hybrid only, never "On device", only with the user's key.
  const canPickTask = Boolean(onPickTask);
  const canPickProfile = Boolean(onSelectIntent);
  // The user's tasks, then the built-in profiles no task of theirs covers.
  const routerTasks = useMemo(
    () => routerTaskList(canPickTask ? installed : [], i18n.language, t, canPickProfile),
    [canPickTask, canPickProfile, installed, i18n.language, t],
  );
  const lockedTask = taskLocked ? installed.find(task => task.name === selectedTask?.name) : undefined;
  // A task the user opened wins; otherwise a profile the user chose is kept.
  // Only a profile the user tapped binds the router; a keyword guess (Hybrid) does not.
  const userIntent = chosenIntent ?? inferredIntent;
  // The router's own pick is not a user choice: reading again with it would only repeat the call.
  const pickedByRouter = Boolean(
    (lockedTask && routerPicked.current === lockedTask.name) ||
    (!lockedTask && routerPickedProfile.current && routerPickedProfile.current === userIntent),
  );
  const selectedRouterTask = pickedByRouter
    ? null
    : lockedTask?.id ?? (canPickProfile && userIntent !== 'auto' ? profileTaskId(userIntent) : null);
  const hasAudio = media.files.some(file => file.mimeType.startsWith('audio/'));
  // While the workflow waits for an answer, the reply belongs to it: the router does not read again.
  // Once a capture has gone out, the router's part is over: it reads a new capture only.
  const workflowAsking = (Boolean(question) && !completed) || asks.length > 0 || isTransmitting;
  // The rewrite step reads the last messages of this chat that already went to a workflow.
  const routerHistory = useMemo(() => chatHistory(turns, REWRITE_MAX_HISTORY), [turns]);
  const routerInput = useMemo(
    () => (!busy && !workflowAsking && (committedText || ocrText.trim())
      ? {
        tasks: routerTasks,
        selectedTaskId: selectedRouterTask,
        text: committedText,
        photoText: ocrText,
        hasPhoto: Boolean(attachment),
        hasAudio,
        previous: lastSent,
        history: routerHistory,
        appLanguage: i18n.language.startsWith('en') ? 'en' as const : 'vi' as const,
      }
      : undefined),
    [busy, workflowAsking, committedText, ocrText, routerTasks, selectedRouterTask, attachment, hasAudio, lastSent, routerHistory, i18n.language],
  );
  const routerFieldLabel = (taskId: string | null, key: string) =>
    routerTasks.find(task => task.id === taskId)?.fields.find(field => field.key === key)?.label ?? key;
  /** The user's tasks and the profiles offered to the router, the given one first. */
  const taskOptions = (first?: string): RouterOption[] => {
    const choices = [
      ...installed.map(task => ({ kind: 'task' as const, taskId: task.id, label: task.name })),
      ...routerTasks.filter(task => profileOfTaskId(task.id)).map(task => ({ kind: 'task' as const, taskId: task.id, label: task.name })),
    ];
    return [...choices.filter(option => option.taskId === first), ...choices.filter(option => option.taskId !== first)];
  };
  /** Switches to a built-in profile, exactly as tapping its chip does. */
  const pickProfile = (intent: RouterProfile, byRouter: boolean) => {
    routerPicked.current = undefined;
    routerPickedProfile.current = byRouter ? intent : undefined;
    onSelectIntent?.(intent);
  };
  // Router questions sit after the note they were asked about.
  const lastNote = notes.length - 1;
  /** Applies a router decision: picks, asks or replies. A clear route to one of the user's tasks is sent by the effect below. */
  const applyRouterDecision = (decision: RouterDecision) => {
    const profile = profileOfTaskId(decision.taskId);
    const target = decision.taskId && !profile ? installed.find(task => task.id === decision.taskId) : undefined;
    const choice = target
      ? { name: target.name, templateId: target.templateId as string }
      : profile
      ? { name: profileLabel(profile, t), templateId: profileTemplateId(profile) as string }
      : undefined;
    const keepAnswered = (ask: RouterAsk | undefined) => (ask?.answer ? ask : undefined);
    setCorrecting(Boolean(decision.correctsPrevious));
    if (decision.action !== 'chat') setRouterChat(undefined);
    if (decision.action === 'none') {
      setRouterAsk(keepAnswered);
      return;
    }
    if (decision.action === 'chat') {
      setRouterAsk(keepAnswered);
      const reply = decision.reply ?? '';
      setRouterChat({ text: reply, options: decision.options, forText: committedText });
      scrollToLatest();
      const voice = useAppStore.getState().voiceSettings;
      if (voice.autoReadResponses) speak(reply, voice.aiVoice, voice.speechRate, localeTag(decision.language)).catch(() => undefined);
      return;
    }
    // A task the user chose (or opened) is never replaced.
    let picked = false;
    if (target && !taskLocked && onPickTask && decision.confidence >= ROUTER_AUTO_PICK) {
      routerPicked.current = target.name;
      routerPickedProfile.current = undefined;
      onPickTask(target);
      picked = true;
    } else if (profile && !taskLocked && userIntent === 'auto' && onSelectIntent && decision.confidence >= ROUTER_AUTO_PICK) {
      pickProfile(profile, true);
      picked = true;
    }
    const sameTask = target
      ? picked || lockedTask?.id === target.id
      : Boolean(profile && (picked || (!taskLocked && inferredIntent === profile)));
    if (choice && sameTask && decision.fields.length) setPendingFill({ templateId: choice.templateId, fields: decision.fields });
    const sendTo = target ?? (sameTask ? lockedTask : undefined);
    setAutoSend(decision.action === 'route' && sameTask && sendTo?.connectionId ? { text: committedText, task: sendTo.name } : undefined);
    if (decision.action === 'ask' && decision.askField && sameTask) {
      askRouter({
        kind: 'question',
        text: decision.question ?? t('evesense.cloudRouter.askField', { field: routerFieldLabel(decision.taskId, decision.askField).toLocaleLowerCase() }),
        options: decision.options,
        afterNote: lastNote,
      });
    } else if (decision.action === 'ask' && !decision.askField) {
      // A task question names only the user's own tasks: the model sometimes mentions kinds that do not exist.
      const named = decision.options.flatMap(option => (option.kind === 'task' ? [option.label] : []));
      const text = named.length >= 2 ? t('evesense.cloudRouter.askTaskBetween', { first: named[0], second: named[1] }) : decision.question ?? t('evesense.cloudRouter.askTask');
      askRouter({ kind: 'question', text, options: decision.options, afterNote: lastNote });
    } else if (choice && !sameTask && !taskLocked) {
      // Likely but not sure enough to pick alone: the user confirms with one tap.
      askRouter({ kind: 'question', text: t('evesense.cloudRouter.confirmTask', { task: choice.name }), options: taskOptions(decision.taskId ?? undefined).slice(0, 4), afterNote: lastNote });
    } else {
      setRouterAsk(keepAnswered);
    }
    scrollToLatest();
  };
  const onRouterFailure = (reason: RouterFailureReason) => {
    if (reason === 'invalid_key') setNotice(t('evesense.cloudRouter.invalidKey'));
    // The AI could not be reached: the user picks the flow, nothing is lost.
    if (!taskLocked && reason !== 'cancelled' && reason !== 'no_key') {
      const offline = reason === 'network' || reason === 'timeout';
      askRouter({ kind: 'question', text: t(offline ? 'evesense.cloudRouter.offlinePick' : 'evesense.cloudRouter.failedPick'), options: taskOptions().slice(0, 4), afterNote: lastNote });
      scrollToLatest();
    }
  };
  const router = useCloudRouter({ allowed: routerAllowed, input: routerInput, onDecision: applyRouterDecision, onFailure: onRouterFailure });
  resetRouter.current = router.reset;
  const routerSaysPickedProfile =
    Boolean(routerPickedProfile.current) && !taskLocked && inferredIntent === routerPickedProfile.current && !completed;
  const routerSaysPicked =
    (Boolean(routerPicked.current) && taskLocked && selectedTask?.name === routerPicked.current && !completed) || routerSaysPickedProfile;
  const routerPickedName = routerSaysPickedProfile && routerPickedProfile.current
    ? profileLabel(routerPickedProfile.current, t)
    : selectedTask?.name ?? '';
  /** A tapped answer fills a field or picks a task, then the router reads again. It never sends. */
  /** The user chose the task from the router's question: it holds for this capture only. */
  const pickedFromQuestion = useRef(false);
  const answerRouter = (index: number) => {
    const ask = routerAsk;
    if (!ask || ask.answer || busy) return;
    const option = ask.options[index];
    setRouterAsk({ ...ask, answer: option?.label ?? t('evesense.preprocess.skip') });
    if (!option) {
      if (ask.kind === 'question') router.addTurn(ask.text, SKIPPED_ANSWER);
      return;
    }
    const optionProfile = option.kind === 'task' ? profileOfTaskId(option.taskId) : undefined;
    if (option.kind === 'task' && ask.kind === 'question') pickedFromQuestion.current = true;
    if (optionProfile) {
      pickProfile(optionProfile, false);
      if (!chatOnly) setNotice(t('evesense.preprocess.picked', { task: option.label }));
    } else if (option.kind === 'task') {
      const task = installed.find(entry => entry.id === option.taskId);
      if (task) {
        routerPicked.current = undefined;
        routerPickedProfile.current = undefined;
        onPickTask?.(task);
        if (!chatOnly) setNotice(t('evesense.preprocess.picked', { task: task.name }));
      }
    } else {
      const standard = standardFieldKey(option.key);
      const inForm = fields.workflow?.some(field => field.key === option.key);
      if (standard === 'amount' || standard === 'vendor' || standard === 'category') updateStandardField(standard, option.value);
      else if (inForm) {
        setFields(current => ({
          ...current,
          ...(standard === 'location' ? { location: option.value } : {}),
          workflow: current.workflow?.map(field => field.key === option.key ? { ...field, value: option.value, edited: true } : field),
        }));
      } else dialogue.append(option.value);
      // In the chat the answer bubble already shows it, and the send is automatic.
      if (!chatOnly) setNotice(t('evesense.preprocess.filled', { field: fields.workflow?.find(field => field.key === option.key)?.label ?? option.label }));
    }
    if (ask.kind === 'question') router.addTurn(ask.text, option.kind === 'task' ? option.label : option.value);
  };
  /** A task chip under a greeting reply starts a capture for that task. */
  const startRouterTask = (index: number) => {
    const option = routerChat?.options[index];
    const profile = option?.kind === 'task' ? profileOfTaskId(option.taskId) : undefined;
    const task = option?.kind === 'task' && !profile ? installed.find(entry => entry.id === option.taskId) : undefined;
    if ((!task && !profile) || busy) return;
    if (greetingOnly) {
      resetDialogue();
      router.reset();
    }
    setRouterChat(undefined);
    routerPicked.current = undefined;
    routerPickedProfile.current = undefined;
    if (profile) onSelectIntent?.(profile);
    else if (task) onPickTask?.(task);
    inputRef.current?.focus();
  };
  const preprocessKey = JSON.stringify([note, ocrText, inferredIntent, selectedTask?.templateId, taskLocked]);
  // With the cloud router on, the on-device reading only takes over when the router failed.
  const canPreprocess = visible && !busy && routingMode !== 'cloud_ai' && Boolean(note.trim() || ocrText.trim()) &&
    (!router.active || router.failed);
  const applyPrefill = React.useCallback((suggested: PreprocessResult['fields']) => {
    const form = preprocessInputRef.current().form;
    const incoming = prefillFields(form, suggested, prefilled.current)
      .filter(item => !(standardFieldKey(item.key) === 'amount' && amountEdited.current));
    if (!incoming.length) return;
    for (const item of incoming) prefilled.current[item.key] = item.value;
    setFields(current => mergeCaptureFields(current, incoming.filter(item => {
      const field = current.workflow?.find(entry => entry.key === item.key);
      return field && !field.edited;
    }), false));
  }, []);
  // Router values wait until the picked task's form is in place; edited fields are never overwritten.
  useEffect(() => {
    if (!pendingFill || selectedTask?.templateId !== pendingFill.templateId) return;
    const expected = templateForm(pendingFill.templateId, i18n.language);
    if (expected.some(field => !fields.workflow?.some(item => item.key === field.key))) return;
    const form = preprocessInputRef.current().form;
    const incoming = pendingFill.fields.flatMap(item => {
      const field = form.find(entry => entry.key === item.key);
      return field ? [{ ...field, value: item.value }] : [];
    });
    setPendingFill(undefined);
    applyPrefill(incoming);
  }, [pendingFill, selectedTask?.templateId, fields.workflow, applyPrefill, i18n.language]);
  useEffect(() => {
    if (!canPreprocess) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      preprocessRun.current?.abort();
      preprocessRun.current = controller;
      preprocessCapture(preprocessInputRef.current(), {
        signal: controller.signal,
        onModelStart: () => {
          if (!controller.signal.aborted) setAnalyzing(true);
        },
      })
        .then(result => {
          if (controller.signal.aborted) return;
          lastPreprocess.current = { key: preprocessKey, result };
          applyPrefill(result.fields);
        })
        .catch(() => undefined)
        .finally(() => {
          if (preprocessRun.current !== controller) return;
          preprocessRun.current = undefined;
          setAnalyzing(false);
        });
    }, PREPROCESS_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
      if (preprocessRun.current === controller) {
        preprocessRun.current = undefined;
        setAnalyzing(false);
      }
    };
  }, [canPreprocess, preprocessKey, applyPrefill]);
  const cancelPreprocess = () => {
    preprocessRun.current?.abort();
    preprocessRun.current = undefined;
    setAnalyzing(false);
  };
  /**
   * Before a send that stays on the phone, ask once for what is missing (or
   * which kind the note is) instead of sending an incomplete capture.
   */
  const askBeforeSending = () => {
    if (!local || routingMode === 'cloud_ai' || routerAsk) return false;
    const rules = preprocessWithRules(preprocessInputRef.current());
    const last = lastPreprocess.current;
    const result = last?.key === preprocessKey && last.result.question?.key === rules.question?.key && rules.question?.key === 'kind'
      ? { ...rules, suggestions: last.result.suggestions }
      : rules;
    const asked = result.question;
    // A photo not read yet (or unreadable here) may hold the amount: do not hold it back.
    if (!asked || (asked.field && attachment && !ocrText.trim())) return false;
    const id = asked.field ? `field:${asked.field}` : asked.key;
    if (askedLocally.current.has(id)) return false;
    askedLocally.current.add(id);
    const label = fields.workflow?.find(field => field.key === asked.field)?.label ?? t('evesense.chat.fields.amount');
    setLocalAsk({ text: t(`evesense.preprocess.ask.${asked.key}`, { field: label.toLocaleLowerCase() }), suggestions: result.suggestions ?? [] });
    scrollToLatest();
    return true;
  };
  const suggestionLabel = (item: PreprocessSuggestion) =>
    item.kind === 'skip'
      ? t('evesense.preprocess.skip')
      : item.kind === 'intent'
      ? t(`evesense.router.intents.${item.intent}`)
      : item.label;
  /** A tapped answer fills the form or picks the kind; it never sends. */
  const answerLocally = (index: number) => {
    const item = localAsk?.suggestions[index];
    if (!item || busy) return;
    setLocalAsk(current => current && { ...current, answer: suggestionLabel(item) });
    if (item.kind === 'field') {
      const standard = standardFieldKey(item.key);
      if (standard === 'amount' || standard === 'vendor' || standard === 'category') updateStandardField(standard, item.value);
      else setFields(current => ({ ...current, workflow: current.workflow?.map(field => field.key === item.key ? { ...field, value: item.value, edited: true } : field) }));
      if (!chatOnly) setNotice(t('evesense.preprocess.filled', { field: fields.workflow?.find(field => field.key === item.key)?.label ?? t('evesense.chat.fields.amount') }));
    } else if (item.kind === 'task') {
      const task = installed.find(entry => entry.id === item.taskId);
      if (task) onPickTask?.(task);
      if (task) if (!chatOnly) setNotice(t('evesense.preprocess.picked', { task: task.name }));
    } else if (item.kind === 'intent') {
      onSelectIntent?.(item.intent);
      setNotice(t('evesense.preprocess.picked', { task: t(`evesense.router.intents.${item.intent}`) }));
    } else {
      setNotice(t('evesense.preprocess.skipped'));
    }
  };

  /** Set when the chat itself starts the next capture, so Home's reset does not wipe the text. */
  const startedNew = useRef(false);
  const previousDraft = useRef<{ visible: boolean; taskId?: string; templateId?: EveSenseTemplateId; initialNote?: string }>({ visible: false });
  useEffect(() => {
    const previous = previousDraft.current;
    previousDraft.current = { visible, taskId: selectedTask?.id, templateId: selectedTask?.templateId, initialNote };
    const keepPhoto = visible && wasVisible.current && confirmationTemplate.current !== undefined && confirmationTemplate.current === selectedTask?.templateId;
    confirmationTemplate.current = undefined;
    if (keepPhoto) {
      setFields(current => changePhotoForm(current, templateForm(selectedTask?.templateId, formLanguage.current)));
      return;
    }
    // The open chat started a new capture itself (Home went back to "Auto"): what is being typed stays.
    if (visible && previous.visible && wasVisible.current && startedNew.current) {
      startedNew.current = false;
      setFields(current => switchTemplateForm(current, templateForm(selectedTask?.templateId, formLanguage.current), MAX_CUSTOM_FIELDS));
      return;
    }
    // Only the template changed in the open chat: the same capture goes on, with the new form.
    if (visible && previous.visible && wasVisible.current && previous.taskId === selectedTask?.id &&
        previous.initialNote === initialNote && previous.templateId !== selectedTask?.templateId) {
      setFields(current => switchTemplateForm(current, templateForm(selectedTask?.templateId, formLanguage.current), MAX_CUSTOM_FIELDS));
      return;
    }
    photoReadVersion.current += 1;
    photoAmount.current = undefined;
    amountEdited.current = false;
    imageVersion.current += 1;
    setAttachmentReady(false);
    // The conversation lasts as long as the chat stays open.
    if (visible && !wasVisible.current && !keepThreadRef.current) setTurns([]);
    wasVisible.current = visible;
    if (visible) {
      setAsks([]);
      setAnsweredNote(-1);
      resetPreprocess();
      resetDialogue();
      if (initialNote) setInputQuestion(initialNote);
      setMessageMenu(null);
      setDeleteMessageId(null);
      setPhotoVisible(false);
      setCloseConfirmation(false);
      setAttachment(undefined);
      setAttachmentEditor(false);
      setImageInput('');
      setImageError(false);
      setPanel(null);
      setFields({ workflow: templateForm(selectedTask?.templateId, formLanguage.current) });
      setNotice('');
      scanNext.current = false;
      captureKey.current = newCaptureKey();
      followLatest.current = true;
      readingEarlier.current = false;
    }
  }, [visible, selectedTask?.id, selectedTask?.templateId, resetDialogue, resetPreprocess, initialNote, setInputQuestion]);
  // Reading belongs to this photo and unsent capture, never to a later image or receipt.
  useEffect(() => {
    setPickingTask(false);
    if (!visible || isTransmitting || completed || !attachment?.base64 || !hasCaptureTools()) return;
    setShowDetails(false);
    const version = photoReadVersion.current;
    const imageId = previewVersion;
    let alive = true;
    recognizeText(attachment.base64)
      .catch(() => '')
      .then(text => {
        if (!alive || photoReadVersion.current !== version || imageVersion.current !== imageId) return;
        const next = readPhotoText(text);
        setReading(next);
        setOcrText(text);
        if (next.amount !== undefined) {
          const value = String(next.amount);
          setFields(current => {
            if (!alive || photoReadVersion.current !== version || amountEdited.current || textAmount.current !== undefined || current.amount !== undefined ||
                current.workflow?.some(field => standardFieldKey(field.key) === 'amount' && (field.edited || field.value.trim()))) return current;
            photoAmount.current = value;
            return {
              ...current, amount: value,
              workflow: current.workflow?.map(field => standardFieldKey(field.key) === 'amount' ? { ...field, value } : field),
            };
          });
        }
        const match = taskFor(next.kind, installedRef.current);
        if (match) pickTaskRef.current?.(match);
      });
    return () => { alive = false; };
  }, [attachment?.base64, previewVersion, visible, isTransmitting, completed]);
  useEffect(() => {
    if (visible) onDraftChange(draft);
  }, [visible, draft, onDraftChange]);
  useEffect(() => {
    if (!visible || !transmissionFeedback.fields?.length) return;
    const incoming = transmissionFeedback.fields;
    if (incoming.some(field => standardFieldKey(field.key) === 'amount')) photoAmount.current = undefined;
    setFields(current => mergeCaptureFields(current, incoming, transmissionFeedback.processingState === 'completed'));
    setShowDetails(true);
  }, [visible, transmissionFeedback.fields, transmissionFeedback.processingState]);
  // Once sent, what was still in the box joins the thread and the box is free again.
  // Shared from another app: text goes to the composer, files join the draft.
  const importedShare = useRef<SharedContent | undefined>(undefined);
  const addShared = async (content: SharedContent) => {
    // A finished capture stays as sent; the shared content starts the next one.
    if (completed) startNew();
    if (editingId !== null && !dialogue.submit()) dialogue.cancelEdit();
    setCloseConfirmation(false);
    setPanel(null);
    setMessageMenu(null);
    setDeleteMessageId(null);
    setPhotoVisible(false);
    const text = content.text?.trim() ?? '';
    const trimmed = sharedTextTrimmed(inputQuestion, text);
    if (text) appendText(text);
    const key = captureKey.current;
    const incoming = await readSharedFiles(content.files).catch(
      (): SharedFiles => ({ files: [], rejected: content.files.map(() => 'unreadable') }),
    );
    let image: ImageAttachment | undefined;
    if (incoming.image) {
      const { base64, mimeType } = incoming.image;
      const original = parseImageDataUri(`data:${mimeType};base64,${base64}`);
      // Other formats (WebP, HEIC) and oversized photos only pass after re-encoding.
      image =
        hasCaptureTools() && (stripMetadata || !original)
          ? await reencode(base64).then(result => parseImageDataUri(result.uri)).catch(() => original)
          : original;
      if (!image) incoming.rejected.push('unreadable');
    }
    // The draft was closed or replaced while the files were being read.
    if (captureKey.current !== key || !visibleRef.current) {
      importedShare.current = undefined;
      return;
    }
    if (image) {
      if (attachmentRef.current) incoming.rejected.push('photoLimit');
      else showImage(image);
    }
    const overflow = media.addFiles(incoming.files);
    for (let index = 0; index < overflow; index += 1) incoming.rejected.push('tooMany');
    setNotice(sharedNotice(incoming.rejected, trimmed, t));
    // A newer share that arrived meanwhile reports for itself.
    if (importedShare.current === content) onSharedConsumed?.();
  };
  const addSharedRef = useRef(addShared);
  addSharedRef.current = addShared;
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const attachmentRef = useRef(attachment);
  attachmentRef.current = attachment;
  useEffect(() => {
    if (!visible) {
      importedShare.current = undefined;
      return;
    }
    if (!shared || isTransmitting || importedShare.current === shared) return;
    importedShare.current = shared;
    addSharedRef.current(shared).catch(() => undefined);
  }, [visible, shared, isTransmitting, selectedTask?.id]);
  const submitSent = useRef(dialogue.submit);
  submitSent.current = dialogue.submit;
  useEffect(() => {
    if (completed) submitSent.current();
    setSentAt(completed ? new Date().toISOString() : '');
    setReminderHandled(false);
  }, [completed]);
  const recordReply = () => {
    const state = transmissionFeedback.processingState;
    if (!completed && !question) return;
    const turn: ChatTurn = {
      key: captureKey.current,
      user: note || t('evesense.chat.thread.attachment'),
      reply: transmissionFeedback.reply,
      destination: boundConnection?.id,
      remote: state === 'accepted' || state === 'completed' || state === 'review_required',
      messages: exchangeOf(
        notes.map(message => message.text),
        asks,
        transmissionFeedback.reply,
        [...pastRouterAsks, ...(routerAsk ? [routerAsk] : [])]
          .filter(ask => ask.answer)
          .map(ask => ({ question: ask.text, answer: ask.answer, after: ask.afterNote, typed: ask.typed })),
      ),
    };
    setTurns(list => recordTurn(list, turn));
    if (completed && turn.remote && !savedOnDevice) {
      const taskId = installed.find(task => task.name === selectedTask?.name)?.id ??
        (inferredIntent !== 'auto' ? profileTaskId(inferredIntent) : undefined);
      // A correction keeps what it corrected in view, so a second one still reads the whole story.
      const text = notes.map(message => message.text).join('\n') || turn.user;
      if (taskId) setLastSent(prev => ({ taskId, text: correcting && prev ? `${prev.text}\n${text}` : text, result: turn.reply }));
    }
    if (!question) return;
    const after = notes.length + (inputQuestion.trim() && editingId === null ? 1 : 0) - 1;
    dialogue.submit();
    scrollToLatest();
    setAsks(list => [...list, { after, text: question, suggestions: transmissionFeedback.suggestions ?? [] }]);
  };
  const recordReplyRef = useRef(recordReply);
  recordReplyRef.current = recordReply;
  useEffect(() => recordReplyRef.current(), [transmissionFeedback]);
  // Keep the text of what was sent, for "send again" and the history list.
  useEffect(() => {
    if (!completed || recordedKey.current === captureKey.current || !(note.trim() || hasCaptureFieldContent(fields) || transmissionFeedback.fields?.length)) return;
    recordedKey.current = captureKey.current;
    const state = transmissionFeedback.processingState;
    const delivery = state === 'local' || state === 'queued' ? state : undefined;
    captureDrafts
      .save({ id: captureKey.current, status: 'sent', intent: inferredIntent, note, fields: mergeCaptureFields(fields, transmissionFeedback.fields ?? [], transmissionFeedback.processingState === 'completed'), delivery })
      .catch(() => undefined);
  }, [completed, note, inferredIntent, fields, transmissionFeedback.processingState, transmissionFeedback.fields]);

  const scrollToLatest = () => {
    followLatest.current = true;
    readingEarlier.current = false;
  };
  const blurInput = () => {
    inputRef.current?.blur();
    Keyboard.dismiss();
  };
  const openPanel = (next: PanelState) => {
    blurInput();
    setNotice('');
    if (next === 'attach') setAttachView('main');
    setPanel(next);
  };
  /** What a draft can keep: text, fields and the photo. Files and recordings are not stored. */
  const canSaveDraft = Boolean(note.trim() || attachment || hasCaptureFieldContent(fields));
  const saveDraft = () =>
    captureDrafts.save({
      id: captureKey.current,
      status: 'draft',
      intent: inferredIntent,
      note,
      fields,
      image: attachment ? { base64: attachment.base64, mimeType: attachment.mimeType } : undefined,
    });
  /** After a successful send, writing again starts a fresh capture. */
  const startNew = (text = '', forceReroute = false) => {
    // What the router chose applied to the last capture only; the next one is routed again.
    // A task chosen in answer to the router's question counts as the router's choice.
    const reroute = forceReroute || pickedFromQuestion.current || Boolean(routerPicked.current || routerPickedProfile.current);
    pickedFromQuestion.current = false;
    setAsks([]);
    setAnsweredNote(-1);
    resetPreprocess();
    resetDialogue();
    setInputQuestion(text);
    media.files.forEach(file => media.remove(file));
    showImage(undefined);
    amountEdited.current = false;
    setFields({ workflow: templateForm(selectedTask?.templateId, i18n.language) });
    setNotice('');
    setImageInput('');
    captureKey.current = newCaptureKey();
    startedNew.current = reroute;
    onNewCapture?.(reroute);
  };
  const changeText = (text: string) => {
    if (completed) startNew(text);
    else setInputQuestion(text);
  };
  const resume = (entry: SavedCapture) => {
    setPanel(null);
    if (completed) onNewCapture?.();
    setAsks([]);
    setAnsweredNote(-1);
    resetPreprocess();
    resetDialogue();
    setInputQuestion(entry.note);
    showImage(entry.image ? { ...entry.image, uri: `data:${entry.image.mimeType};base64,${entry.image.base64}` } : undefined);
    setFields(entry.fields);
    amountEdited.current = entry.fields.amount !== undefined || Boolean(entry.fields.workflow?.some(field => standardFieldKey(field.key) === 'amount' && field.edited));
    captureKey.current = entry.status === 'draft' ? entry.id : newCaptureKey();
    if (entry.intent !== 'auto') onSelectIntent?.(entry.intent);
  };

  /** Asks the router, with the workflow's question as context, whether a typed reply belongs to another task. */
  /** True when the reply starts something new, a string when it is small talk (the AI's reply), false when it answers. */
  const isNewTopic = async (reply: string, asked: string): Promise<boolean | string> => {
    const apiKey = await readRouterKey();
    if (!apiKey) return false;
    const current = lockedTask?.id ?? selectedRouterTask ?? (routerPickedProfile.current ? profileTaskId(routerPickedProfile.current) : null);
    const appLanguage = i18n.language.startsWith('en') ? 'en' : 'vi';
    const outcome = await routeWithCloud({
      tasks: routerTasks,
      selectedTaskId: null,
      text: reply,
      // What was sent and what the workflow asked, so a short answer reads as an answer.
      conversation: [...(committedText.trim() ? [{ role: 'user' as const, text: committedText.trim() }] : []), { role: 'assistant', text: asked }],
      appLanguage,
    }, { apiKey });
    if (!outcome.ok) return false;
    const decision = outcome.decision;
    // A greeting or an off-topic request is not an answer: the AI replies and the question stays open.
    // The reply is written from the message alone; amid the conversation the model tends to answer with a greeting.
    if (decision.action === 'chat') {
      const alone = await routeWithCloud({ tasks: routerTasks, selectedTaskId: null, text: reply, conversation: [], appLanguage }, { apiKey });
      const own = alone.ok && alone.decision.action === 'chat' ? alone.decision.reply : null;
      return own || decision.reply || false;
    }
    if (decision.action !== 'route' && decision.action !== 'ask') return false;
    if (decision.taskId) return decision.taskId !== current && decision.confidence >= 0.6;
    // The router hesitates between tasks: an answer would have kept the current one first.
    const offered = decision.options.flatMap(option => (option.kind === 'task' ? [option.taskId] : []));
    return decision.action === 'ask' && Boolean(current) && offered.length > 0 && offered[0] !== current;
  };
  useEffect(() => {
    if (!submitAfterReset || inputQuestion !== submitAfterReset || question || completed) return;
    setSubmitAfterReset(undefined);
    dialogue.submit();
  }, [submitAfterReset, inputQuestion, question, completed, dialogue]);
  const sendQuestion = () => {
    if (!canCommitNote || checkingReply) return;
    // After a greeting or an off-topic reply, the next message is a capture of its own; the small talk stays above.
    const smallTalk = routerChat && committedText && routerChat.forText === committedText && !attachment && !media.files.length &&
      !hasCaptureFieldContent(fields) && editingId === null && !typingCommand;
    if (chatOnly && smallTalk) {
      const reply = inputQuestion.trim();
      // Built now: the key changes once the next capture starts.
      const turn: ChatTurn = {
        key: captureKey.current,
        user: committedText,
        reply: routerChat.text,
        remote: false,
        messages: [{ role: 'user', text: committedText }, { role: 'assistant', text: routerChat.text }],
      };
      setTurns(list => recordTurn(list, turn));
      startNew(reply);
      setSubmitAfterReset(reply);
      return;
    }
    // The workflow asked a question: in a chat, the typed reply goes straight back to it.
    const reply = inputQuestion.trim();
    if (question && asks.length && !completed && editingId === null && !typingCommand && canAnswer) {
      setInputQuestion('');
      const before = committedText;
      const asked = question;
      // The draft's note still holds the typed text; the answer is added once, after what was committed.
      const send = () => answer(reply, before).catch(() => undefined);
      if (!routerAllowed) {
        send();
        return;
      }
      setCheckingReply(true);
      isNewTopic(reply, asked)
        .then(newTopic => {
          if (!newTopic) {
            send();
            return;
          }
          if (typeof newTopic === 'string') {
            setAsides(list => [...list, { after: notes.length - 1, user: reply, reply: newTopic }]);
            scrollToLatest();
            return;
          }
          // Not an answer: a new capture, routed from scratch.
          startNew(reply, true);
          setSubmitAfterReset(reply);
        })
        .catch(send)
        .finally(() => setCheckingReply(false));
      return;
    }
    // Typing while the router asks answers it: the question stays above this note.
    if (routerAsk && !routerAsk.answer && routerAsk.kind === 'question' && editingId === null) {
      const typed = inputQuestion.trim();
      setRouterAsk({ ...routerAsk, answer: typed, typed: true });
      router.addTurn(routerAsk.text, typed);
    }
    scrollToLatest();
    dialogue.submit();
    setMessageMenu(null);
    setDeleteMessageId(null);
  };
  /** Closing the chat: a task or type the router chose was for this chat only, so Home goes back to "Auto". */
  const leave = () => {
    setLastSent(undefined);
    if (routerPicked.current || routerPickedProfile.current) {
      routerPicked.current = undefined;
      routerPickedProfile.current = undefined;
      onNewCapture?.(true);
    }
    onClose();
  };
  const close = () => {
    if (isTransmitting) return;
    const hasUnsentContent = Boolean(
      notes.length ||
        (inputQuestion.trim() && !typingCommand) ||
        attachment ||
        media.files.length ||
        imageInput.trim() ||
        hasCaptureFieldContent(fields) ||
        media.audioBusy ||
        media.picking,
    );
    if (completed || !hasUnsentContent) {
      leave();
      return;
    }
    blurInput();
    setNotice('');
    setPanel(null);
    setCloseConfirmation(true);
  };
  const handleBack = () => {
    if (photoVisible) {
      setPhotoVisible(false);
      return;
    }
    if (panel !== null) {
      if (panel === 'attach' && attachView !== 'main') {
        setAttachView('main');
        return;
      }
      setPanel(null);
      return;
    }
    if (closeConfirmation) {
      if (!isTransmitting) setCloseConfirmation(false);
      return;
    }
    if (messageMenu !== null) {
      setMessageMenu(null);
      setDeleteMessageId(null);
      return;
    }
    if (editingId !== null && !media.audioBusy && !media.picking) {
      dialogue.cancelEdit();
      return;
    }
    close();
  };
  const canChangeMessages = !busy && !media.audioBusy && !media.picking && editingId === null;
  const openMessageMenu = (id: string) => {
    if (!canChangeMessages) return;
    blurInput();
    readingEarlier.current = true;
    followLatest.current = false;
    setMessageMenu(current => (current === id ? null : id));
    setDeleteMessageId(null);
  };
  const dictate = () => {
    if (!media.dictating) dictationBase.current = inputQuestion.trim();
    media.toggleDictation();
  };
  const applyTemplate = (templateId: EveSenseTemplateId) => {
    setPanel(null);
    if (matchSlashCommands(inputQuestion).length) setInputQuestion('');
    onSelectTemplate?.(templateId);
  };
  const { addLocation, remind, remindTonight, copy } = useQuickActions({
    setNotice,
    onLocation: location => setFields(current => ({ ...current, location })),
  });
  const runTile = (id: TileId) => {
    if (id === 'receipt') {
      onSelectIntent?.('expense');
      media.select('camera');
    } else if (id === 'voice') dictate();
    else if (id === 'scan') {
      scanNext.current = true;
      media.select('camera');
    } else {
      onSelectTemplate?.(TILE_TEMPLATES[id]);
      inputRef.current?.focus();
    }
  };
  const runAttach = (id: AttachAction['id']) => {
    setPanel(null);
    if (id === 'camera' || id === 'photos' || id === 'document') media.select(id);
    else if (id === 'record') media.toggleRecording();
    else if (id === 'dictate') dictate();
    else if (id === 'advanced') setAttachmentEditor(value => !value);
    else if (id === 'location') addLocation();
    else if (id === 'scan') {
      if (attachment) scanImage(attachment);
      else {
        scanNext.current = true;
        media.select('camera');
      }
    } else if (id === 'handsFree') {
      if (!hasContent) {
        onHandsFree?.();
        return;
      }
      // Files and recordings are not kept in a draft: say so once before leaving them.
      if (media.files.length && filesWarned.current !== captureKey.current) {
        filesWarned.current = captureKey.current;
        setNotice(t('evesense.chatDraft.filesNotSaved'));
        return;
      }
      if (!canSaveDraft) {
        onHandsFree?.();
        return;
      }
      // Leave only once the draft is safe; otherwise stay with the content and say why.
      saveDraft()
        .then(() => onHandsFree?.())
        .catch(() => setNotice(t('evesense.storageError')));
    }
  };

  const canAnswer = !isTransmitting && !media.audioBusy && !media.picking && (!attachment || attachmentReady);
  /** Answering the AI's question: same capture, with the answer added. */
  const answer = async (text: string, before = note) => {
    if (!canAnswer) return;
    scrollToLatest();
    const message = dialogue.append(text);
    setAnsweredNote(notes.length);
    if (missing) return;
    // A tapped answer can ask the AI to fill missing values; it is not a form submission.
    await onConfirmDispatch(withAnswer(draft, before, text, message));
  };
  /** A suggestion after a finished capture starts the next one, with this one as context. */
  const followUpWith = async (text: string) => {
    if (!canAnswer) return;
    const context = local ? [] : historyFor(turns, boundConnection?.id);
    startNew(text);
    scrollToLatest();
    await onConfirmDispatch({ note: text, ...(context.length ? { history: context } : null) });
  };
  const confirm = async () => {
    if (completed) close();
    else if (canSend) {
      if (askBeforeSending()) return;
      const value = relaxRequired ? withoutEmptyRequired(draft) : draft;
      await onConfirmDispatch(correcting ? { ...value, correction: true } : value);
    }
  };
  const confirmRef = useRef(confirm);
  confirmRef.current = confirm;
  const routerAsking = Boolean(routerAsk && !routerAsk.answer);
  // A clear route is sent after a short wait; typing, changing the task or "Undo" stops it.
  const autoSendArmed = Boolean(autoSend && autoSend.text === committedText && selectedTask?.name === autoSend.task) &&
    !pendingFill && !routerAsking && !completed && !isTransmitting && !local && canSend;
  useEffect(() => {
    if (!autoSendArmed) return;
    const send = () => {
      setAutoSend(undefined);
      confirmRef.current().catch(() => undefined);
    };
    if (autoSendDelayMs <= 0) {
      send();
      return;
    }
    const timer = setTimeout(send, autoSendDelayMs);
    return () => clearTimeout(timer);
  }, [autoSendArmed, autoSendDelayMs]);
  const afterPanel = (run: (value: CaptureDraft) => unknown, value: CaptureDraft = draft) => {
    setPanel(null);
    if (canSend) {
      photoReadVersion.current += 1;
      run(value);
    }
  };
  const masked = () => maskDraft(draft);

  /** The short confirmation replaces the long form once a photo has been read. */
  const confirming = Boolean(
    onPickTask && attachment && reading && !completed && !showDetails && installed.some(task => task.name === selectedTask?.name),
  );
  const archive = selectedTask?.archive;
  const sensitive = maskSensitive(note) !== note;
  const installedTaskName = installed.some(task => task.name === selectedTask?.name) ? selectedTask?.name : undefined;
  const title = archive?.enabled ? selectedTask!.name : installedTaskName ?? (inferredIntent === 'auto' ? t('evesense.chat.newTitle') : activeProfileLabel);
  const count = notes.length + (inputQuestion.trim() && editingId === null ? 1 : 0) + (attachment ? 1 : 0) + media.files.length;
  // With the cloud router the sheet is a plain chat: questions are answered by typing, so the
  // draft card stays hidden while one is open and never shows empty fields to fill.
  const waitingForAnswer = Boolean(routerAsk && !routerAsk.answer) ||
    Boolean(question && asks.length && !completed && !isTransmitting);
  const showDraft = ((hasContent && !greetingOnly) || completed) && !closeConfirmation && !(chatOnly && waitingForAnswer);
  // The draft card already names the destination, so the header does not repeat it.
  const subtitle = [
    recording
      ? t('evesense.chat.status.recording')
      : completed
      ? t(`evesense.chat.status.${completedStatus}`)
      : count && !chatOnly
      ? t('evesense.chat.items', { count })
      : '',
    showDraft || recording
      ? ''
      : chatOnly && !taskLocked && !completed
      ? t('evesense.cloudRouter.aiPicks')
      : chatOnly && question && !completed
      ? t('evesense.chat.waitingAnswer')
      : // The title already names it.
      chatOnly && destinationLabel.trim().toLowerCase() === title.trim().toLowerCase()
      ? ''
      : destinationLabel,
    // In the chat the mode is shown in Details; the line stays short enough for one row.
    chatOnly ? '' : t(`evesense.router.modes.${routingMode}.short`),
  ]
    .filter(Boolean)
    .join(' · ');
  const TitleIcon = INTENT_ICONS[inferredIntent] ?? INTENT_ICONS.auto;
  const waitingSend = completed && transmissionFeedback.processingState === 'queued';
  /** The workflow answered but says it wrote nothing. */
  const notWritten = completed && Boolean(transmissionFeedback.reply?.trim().startsWith('CHƯA GHI'));
  const timeOfDay = (iso: string) =>
    new Date(iso).toLocaleTimeString(localeTag(i18n.language), { hour: '2-digit', minute: '2-digit' });
  const speakReply = () => {
    const voice = useAppStore.getState().voiceSettings;
    speak(feedbackMessage, voice.aiVoice, voice.speechRate, localeTag(i18n.language));
  };
  const amount = fields.amount !== undefined ? (fields.amount ? Number.isFinite(Number(fields.amount)) ? formatVnd(Number(fields.amount)) : fields.amount : undefined) : receipt?.totalAmount ? receipt.formattedAmount : undefined;
  const vendor = fields.vendor !== undefined ? fields.vendor || undefined : receipt?.vendor;
  const showAmount = inferredIntent === 'expense' || Boolean(fields.amount) || Boolean(fields.workflow?.some(field => standardFieldKey(field.key) === 'amount'));
  const hasTemplateForm = Boolean(selectedTask && templateForm(selectedTask.templateId, i18n.language).length);
  const showDefaultExpenseFields = showAmount && !hasTemplateForm;
  const isExpense = selectedTask
    ? ['expense', 'ai_invoice', 'expense_evidence', 'split_bill'].includes(selectedTask.templateId)
    : inferredIntent === 'expense';
  const audioCount = media.files.filter(file => file.mimeType.startsWith('audio/')).length;
  const attachments = [
    attachment ? t('evesense.chat.photoCount', { count: 1 }) : '',
    audioCount ? t('evesense.chat.audioCount', { count: audioCount }) : '',
    media.files.length - audioCount ? t('evesense.chat.fileCount', { count: media.files.length - audioCount }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const pastTurns = turns.filter(turn => turn.key !== captureKey.current);
  const showEmpty =
    !hasContent && !notes.length && !pastTurns.length && !attachmentEditor && transmissionFeedback.type === 'idle';
  const askBubbles = (after: number) =>
    asks.map((ask, index) =>
      Math.min(ask.after, notes.length - 1) === after ? (
        <View key={`ask-${index}`} style={styles.turn} testID="ai-question">
          <View accessibilityLiveRegion="polite" style={styles.reply}>
            <AppText selectable style={styles.replyText}>{ask.text}</AppText>
          </View>
          {index === asks.length - 1 && !completed && after === notes.length - 1 && (
            <Suggestions styles={styles} items={ask.suggestions} disabled={!canAnswer} onPick={answer} />
          )}
        </View>
      ) : null,
    );
  const asideBubbles = (after: number) =>
    asides.map((aside, index) =>
      Math.min(aside.after, notes.length - 1) === after ? (
        <React.Fragment key={`aside-${index}`}>
          <View style={styles.messageRow} testID="ai-aside-message">
            <View style={styles.mine}>
              <AppText selectable style={styles.mineText}>{bubbleText(aside.user)}</AppText>
            </View>
          </View>
          <View style={styles.turn} testID="ai-aside-reply">
            <View accessibilityLiveRegion="polite" style={styles.reply}>
              <AppText selectable style={styles.replyText}>{aside.reply}</AppText>
            </View>
          </View>
        </React.Fragment>
      ) : null,
    );
  /** The router's question and pick. Once the capture went out, they stay before the workflow's questions. */
  const routerBeforeAsk = asks.length ? Math.min(asks[0].after, notes.length - 1) : null;
  const routerQuestion = (ask: RouterAsk, key: string, live: boolean) => (
    <LocalQuestion
      key={key}
      styles={styles}
      testID={live ? 'cloud-router-question' : 'cloud-router-question-past'}
      optionTestID="cloud-router-option"
      text={ask.text}
      options={ask.typed ? [] : [...ask.options.map(option => option.label), t('evesense.preprocess.skip')]}
      answer={ask.typed ? undefined : ask.answer}
      disabled={busy || !live}
      onPick={answerRouter}
    />
  );
  /** The note a router question follows, or null to show it with the latest messages. */
  const placeOf = (ask: RouterAsk) =>
    ask.afterNote !== undefined && ask.afterNote >= 0 && ask.afterNote < notes.length ? ask.afterNote : null;
  const routerQuestionsAt = (index: number | null) => [
    ...pastRouterAsks.filter(ask => placeOf(ask) === index).map((ask, at) => routerQuestion(ask, `past-${at}`, false)),
    ...(routerAsk && (!completed || routerAsk.answer) && placeOf(routerAsk) === index ? [routerQuestion(routerAsk, 'live', true)] : []),
  ];
  const routerBlock = () => (
    <>
              {routerSaysPicked && (
                <RouterPickedLine
                  styles={styles}
                  text={
                    routerPickedName && routerPickedName.trim().toLowerCase() === destinationLabel.trim().toLowerCase()
                      ? t('evesense.cloudRouter.pickedSame', { task: routerPickedName })
                      : t('evesense.cloudRouter.picked', { task: routerPickedName, destination: destinationLabel })
                  }
                  disabled={busy}
                  onChange={() => {
                    askRouter({
                      kind: 'change',
                      text: t('evesense.cloudRouter.changeTask'),
                      options: taskOptions(routerSaysPickedProfile && routerPickedProfile.current ? profileTaskId(routerPickedProfile.current) : lockedTask?.id),
                    });
                    scrollToLatest();
                  }}
                />
              )}
              {routerQuestionsAt(null)}
    </>
  );
  const editField = (field: EditableField) => (busy ? undefined : () => openPanel({ field }));
  const rows: DraftRow[] = [
    { id: 'type', label: t('evesense.chat.fields.type'), value: installedTaskName ?? activeProfileLabel, onPress: busy ? undefined : onSelectIntent ? () => openPanel({ field: 'type' }) : () => openPanel('attach') },
    ...(showAmount ? [{ id: 'amount', label: t('evesense.chat.fields.amount'), value: amount ?? t('evesense.chat.add'), onPress: editField('amount') }] : []),
    ...(showDefaultExpenseFields || fields.vendor !== undefined || fields.workflow?.some(field => standardFieldKey(field.key) === 'vendor')
      ? [{ id: 'vendor', label: t('evesense.chat.fields.vendor'), value: vendor || t('evesense.chat.add'), onPress: editField('vendor') }] : []),
    ...(showDefaultExpenseFields || fields.category !== undefined || fields.workflow?.some(field => field.key === 'category')
      ? [{ id: 'category', label: t('evesense.chat.fields.category'), value: fields.category || t('evesense.chat.add'), onPress: editField('category') }] : []),
    ...(fields.location || fields.workflow?.some(field => field.key === 'location')
      ? [{ id: 'location', label: t('evesense.chat.fields.location'), value: fields.location || t('evesense.chat.add'), onPress: busy ? undefined : fields.workflow?.some(field => field.key === 'location') ? () => openPanel({ workflowKey: 'location' }) : () => setFields(current => ({ ...current, location: undefined })) }]
      : []),
    ...(fields.custom ?? []).map((item, index) => ({
      id: `custom-${index}`,
      label: item.label,
      value: item.value,
      onPress: busy ? undefined : () => openPanel({ field: 'custom', index }),
    })),
    ...(fields.workflow ?? []).filter(field => !standardFieldKey(field.key)).map(field => ({
      id: `workflow-${field.key}`,
      label: `${field.label}${field.required ? ' *' : ''}`,
      value: field.value ? field.kind === 'boolean' ? t(`evesense.chat.workflow.${field.value}`) : field.value : t('evesense.chat.add'),
      onPress: busy ? undefined : () => openPanel({ workflowKey: field.key }),
    })),
    ...(attachments ? [{ id: 'attachments', label: t('evesense.chat.fields.attachments'), value: attachments }] : []),
  ];

  const closeMenu = () => {
    setMessageMenu(null);
    setDeleteMessageId(null);
  };
  // Opening the chat puts the cursor in the box: one tap less, and with a hardware keyboard the
  // first key goes to the box instead of the close button (Space would close the chat).
  useEffect(() => {
    if (!visible || recording) return;
    const timer = setTimeout(() => inputRef.current?.focus(), OPEN_FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
    // Only when the chat opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);
  const menuMessage = notes.find(message => message.id === messageMenu);
  const messageActions = (message: { id: string; text: string }): MessageAction[] => {
    const run = (work: () => void) => () => {
      closeMenu();
      work();
    };
    return [
      { testID: 'edit-draft-message', label: t('evesense.chatDraft.edit'), icon: Pencil, onPress: run(() => {
        dialogue.edit(message.id);
        inputRef.current?.focus();
      }) },
      { testID: 'copy-draft-message', label: t('evesense.chat.copy'), icon: Copy, onPress: run(() => { copy(message.text); }) },
      { testID: 'pin-draft', label: t('evesense.chat.pinDraft'), icon: Pin, onPress: run(() => {
        captureDrafts
          .save({ id: captureKey.current, status: 'draft', intent: inferredIntent, note, fields, pinned: true })
          .then(() => setNotice(t('evesense.chat.draftSaved')))
          .catch(() => undefined);
      }) },
      ...(onSelectTemplate
        ? [{ testID: 'message-to-calendar', label: t('evesense.chat.toCalendar'), icon: CalendarPlus, onPress: run(() => onSelectTemplate('calendar')) }]
        : []),
      ...(hasCaptureTools()
        ? [{ testID: 'message-remind', label: t('evesense.chat.remindMe'), icon: Bell, onPress: run(() => { remind(message.text); }) }]
        : []),
      { testID: 'message-split-off', label: t('evesense.chat.splitOff'), icon: SquarePen, onPress: run(() => {
        captureDrafts
          .save({ id: newCaptureKey(), status: 'draft', intent: 'auto', note: message.text, fields: {} })
          .then(() => dialogue.remove(message.id))
          .catch(() => undefined);
      }) },
      { testID: 'delete-draft-message', label: t('evesense.chatDraft.delete'), icon: Trash2, danger: true, onPress: () => setDeleteMessageId(message.id) },
    ];
  };
  const firstTime = notes[0]?.timestamp;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent={false}
      hardwareAccelerated
      animationType="fade"
      onRequestClose={handleBack}
      onShow={() => {
        // Content shared from another app is reviewed first; the keyboard waits for a tap.
        if (shared || importedShare.current) return;
        if (triggerSource === 'push_to_talk') media.toggleRecording();
        else if (triggerSource === 'manual_fab') media.select('camera');
      }}
    >
      <KeyboardAvoidingView
        style={Platform.OS === 'android'
          ? [styles.flex, androidKeyboardHeight > 0 && { paddingBottom: androidKeyboardHeight }]
          : styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        enabled={Platform.OS === 'ios'}
      >
        <View
          style={[styles.screen, photoVisible && styles.hidden]}
          collapsable={false}
          importantForAccessibility={photoVisible ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={photoVisible}
          pointerEvents={photoVisible ? 'none' : 'auto'}
        >
          <ChatHeader
            styles={styles}
            icon={TitleIcon}
            title={title}
            subtitle={subtitle}
            closeDisabled={isTransmitting}
            titleDisabled={busy || !onSelectTemplate || media.dictating}
            optionsOpen={panel === 'options'}
            onClose={close}
            onTitlePress={() => openPanel('attach')}
            onHistory={() => openPanel('history')}
            onToggleOptions={() => (panel === 'options' ? setPanel(null) : openPanel('options'))}
          />


          <ScrollView
            ref={chatRef}
            style={styles.body}
            contentContainerStyle={[styles.bodyContent, showEmpty && styles.bodyEmpty]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            scrollEventThrottle={100}
            onScrollBeginDrag={() => {
              readingEarlier.current = true;
            }}
            onScroll={({ nativeEvent }) => {
              if (readingEarlier.current)
                followLatest.current =
                  nativeEvent.contentSize.height - nativeEvent.layoutMeasurement.height - nativeEvent.contentOffset.y < 48;
            }}
            onContentSizeChange={() => {
              // The welcome reads from its top; only a conversation follows the newest item.
              if (showEmpty) chatRef.current?.scrollTo({ y: 0, animated: false });
              else if (followLatest.current) chatRef.current?.scrollToEnd({ animated: false });
            }}
          >
            {showEmpty && (
              <EmptyState
                styles={styles}
                entries={saved}
                onTile={runTile}
                onResume={resume}
                onReuse={setInputQuestion}
                subtitle={chatOnly ? t('evesense.chat.chatHint') : undefined}
                tasks={chatOnly && onPickTask ? installed.filter(task => task.connectionId).map(task => ({ id: task.id, name: task.name })) : []}
                onTask={id => {
                  const task = installed.find(entry => entry.id === id);
                  if (!task) return;
                  routerPicked.current = undefined;
                  onPickTask?.(task);
                  inputRef.current?.focus();
                }}
              />
            )}
            <PastTurns styles={styles} turns={pastTurns} />
            {firstTime ? (
              <AppText style={styles.centerText}>
                {t('evesense.chat.today', { time: timeOfDay(firstTime) })}
              </AppText>
            ) : null}



            {attachment && (
              <PhotoCard
                styles={styles}
                attachment={attachment}
                previewKey={previewVersion}
                ready={attachmentReady}
                error={imageError}
                viewDisabled={!attachmentReady || imageError || isTransmitting || media.audioBusy || media.picking}
                editDisabled={busy || !attachmentReady || imageError || media.audioBusy || media.picking || !hasCaptureTools()}
                removeDisabled={busy}
                onOpen={() => {
                  blurInput();
                  setPhotoVisible(true);
                }}
                onLoad={key => {
                  if (key === imageVersion.current) setAttachmentReady(true);
                }}
                onError={key => {
                  if (key !== imageVersion.current) return;
                  setAttachmentReady(false);
                  setImageError(true);
                }}
                onEdit={() => openPanel('editor')}
                onRemove={() => {
                  showImage(undefined);
                  setImageInput('');
                }}
              />
            )}

            {media.files.map(file => (
              <MediaFileRow
                key={file.id}
                styles={styles}
                file={file}
                playing={media.playingId === file.id}
                disabled={busy || media.audioBusy}
                formatDuration={clockTime}
                onPlay={media.play}
                onRemove={media.remove}
              />
            ))}

            {askBubbles(-1)}
            {notes.map((message, index) => (
              <React.Fragment key={message.id}>
                <MessageBubble
                  styles={styles}
                  id={message.id}
                  text={message.text}
                  selected={messageMenu === message.id}
                  state={
                    index !== notes.length - 1
                      ? undefined
                      : completed
                      ? 'confirmed'
                      : index <= (asks[asks.length - 1]?.after ?? -1)
                      ? 'sent'
                      : 'unsent'
                  }
                  menuDisabled={!canChangeMessages}
                  onOpenMenu={openMessageMenu}
                />
                {routerQuestionsAt(index)}
                {routerBeforeAsk === index && routerBlock()}
                {askBubbles(index)}
                {asideBubbles(index)}
              </React.Fragment>
            ))}
            {localAsk && !completed && (
              <LocalQuestion
                styles={styles}
                text={localAsk.text}
                options={localAsk.suggestions.map(suggestionLabel)}
                answer={localAsk.answer}
                disabled={busy}
                onPick={answerLocally}
              />
            )}
            {routerChat && !completed && (
              <LocalQuestion
                styles={styles}
                testID="cloud-router-reply"
                optionTestID="cloud-router-start"
                text={routerChat.text}
                options={routerChat.options.map(option => option.label)}
                disabled={busy}
                onPick={startRouterTask}
              />
            )}
            {routerBeforeAsk === null && routerBlock()}

            {imageError && !attachmentEditor && (
              <AppText accessibilityRole="alert" style={styles.error}>{t('evesense.router.imageError')}</AppText>
            )}
            {attachmentEditor && (
              <AttachmentEditor
                styles={styles}
                value={imageInput}
                error={imageError}
                disabled={busy}
                onChange={value => {
                  setImageInput(value);
                  setImageError(false);
                }}
                onUse={showImage}
                onInvalid={() => setImageError(true)}
              />
            )}

            {confirming && selectedTask && reading && (
              <ConfirmCard
                task={selectedTask}
                tasks={installed}
                reading={reading}
                destination={destinationLabel}
                note={inputQuestion}
                picking={pickingTask}
                local={local}
                disabled={!canSend}
                loading={isTransmitting}
                onPick={task => {
                  pickPhotoTask(task);
                  setPickingTask(false);
                }}
                onTogglePicking={() => setPickingTask(value => !value)}
                onSender={setInputQuestion}
                onDetails={() => setShowDetails(true)}
                onConfirm={confirm}
              />
            )}

            {showDraft && !confirming && chatOnly && !completed && autoSendArmed && (
              <View testID="chat-auto-send" style={chatSendLayout.row}>
                <AppText style={[styles.muted, chatSendLayout.destination]}>
                  {t(correcting ? 'evesense.cloudRouter.autoCorrecting' : 'evesense.cloudRouter.autoSending', { destination: destinationLabel })}
                </AppText>
                <TextLinkButton testID="chat-undo-send" title={t('evesense.cloudRouter.undoSend')} onPress={() => setAutoSend(undefined)} />
              </View>
            )}
            {showDraft && !confirming && chatOnly && !completed && !autoSendArmed && !isTransmitting && (
              <View testID="chat-send-row">
                {missing && <AppText style={styles.muted}>{t(`evesense.archive.required.${missing}`)}</AppText>}
                <View style={chatSendLayout.row}>
                  <View style={chatSendLayout.destination}>
                    <DestinationPill styles={styles} name={destinationLabel} local={local} onPress={() => openPanel('options')} />
                  </View>
                  <AppButton
                    testID="confirm-capture"
                    title={t(local ? 'evesense.router.saveLocal' : 'evesense.chat.sendNow')}
                    variant="primary"
                    size="sm"
                    borderRadius={BorderRadius.md}
                    leftIcon={<SendHorizontal size={14} color={styles.onPrimary} />}
                    loading={isTransmitting}
                    disabled={!canSend}
                    style={chatSendLayout.button}
                    onPress={confirm}
                  />
                </View>
              </View>
            )}

            {showDraft && !confirming && !chatOnly && (
              <DraftCard
                styles={styles}
                title={t(
                  completed
                    ? savedOnDevice ? 'evesense.chat.status.local' : 'evesense.chat.sentTitle'
                    : asks.length
                    ? 'evesense.chat.thread.waitingAnswer'
                    : 'evesense.chat.draftTitle',
                )}
                rows={completed || chatOnly ? rows.filter(row => row.value !== t('evesense.chat.add')) : rows}
              >
                {archive?.enabled && (
                  <AppText testID="capture-archive-target" style={styles.muted}>
                    {t('evesense.archive.captureTarget', { destination: t(`evesense.archive.destinations.${archive.destination}`) })}
                  </AppText>
                )}
                {archive?.enabled && local && archive.destination !== 'local' && (
                  <AppText style={styles.muted}>
                    {t(archive.destination === 'drive' ? 'evesense.archive.errors.archiveCloudUnavailable' : 'evesense.archive.edgePending')}
                  </AppText>
                )}
                {missing && <AppText style={styles.muted}>{t(`evesense.archive.required.${missing}`)}</AppText>}
                {sensitive && !busy && (
                  <TouchableOpacity testID="send-masked-hint" accessibilityRole="button" style={styles.textAction} disabled={!canSend} onPress={() => onConfirmDispatch(masked())}>
                    <AppText style={styles.link}>{t('evesense.chat.sensitiveHint')}</AppText>
                  </TouchableOpacity>
                )}
                {archive?.enabled && archive.destination !== 'drive' && !local && onSaveArchive && (
                  <TextLinkButton
                    testID="save-capture-archive"
                    title={t('evesense.archive.saveOnly')}
                    disabled={!canSend}
                    onPress={async () => {
                      if (!canSend) return;
                      blurInput();
                      photoReadVersion.current += 1;
                      await onSaveArchive(draft);
                    }}
                  />
                )}
                {!completed && (
                  <DestinationPill styles={styles} name={destinationLabel} local={local} onPress={() => openPanel('options')} />
                )}
                <View style={draftCardLayout.actionsRow}>
                  <View style={draftCardLayout.sendButtonWrap}>
                    <AppButton
                      testID="confirm-capture"
                      title={t(
                        completed
                          ? transmissionFeedback.processingState === 'accepted'
                            ? 'evesense.delivery.closeReceipt'
                            : 'evesense.router.done'
                          : archive?.enabled && local && archive.destination !== 'drive'
                          ? 'evesense.archive.saveLocalAction'
                          : local
                          ? 'evesense.router.saveLocal'
                          : 'evesense.chat.sendNow',
                      )}
                      variant="primary"
                      borderRadius={BorderRadius.pill}
                      leftIcon={completed ? <Check size={16} color={styles.onPrimary} /> : <SendHorizontal size={16} color={styles.onPrimary} />}
                      loading={isTransmitting}
                      disabled={!completed && !canSend}
                      fullWidth
                      style={draftCardLayout.sendButton}
                      onPress={confirm}
                    />
                  </View>
                  {!completed && (
                    <SendMenuButton styles={styles} label={t('evesense.chat.send.otherWays')} disabled={!canSend} onPress={() => openPanel('send')} />
                  )}
                </View>
              </DraftCard>
            )}

            {completed && sentAt ? (
              <DeliveryStatus
                styles={styles}
                pending={waitingSend || notWritten}
                status={notWritten ? t('evesense.confirm.notWritten') : t(`evesense.chat.status.${completedStatus}`)}
                destination={destinationLabel}
                time={timeOfDay(sentAt)}
              />
            ) : null}
            {isTransmitting && !local && <TypingBubble styles={styles} destination={destinationLabel} />}
            {transmissionFeedback.type !== 'idle' && !question && (
              <ReplyBubble
                styles={styles}
                message={feedbackMessage}
                error={transmissionFeedback.type === 'error'}
                actions={completed}
                onSpeak={speakReply}
                onCopy={() => copy(feedbackMessage)}
              />
            )}
            {completed && (
              <Suggestions
                styles={styles}
                items={transmissionFeedback.suggestions ?? []}
                disabled={!canAnswer}
                onPick={followUpWith}
              />
            )}
            {completed && isExpense && amount && !reminderHandled && hasCaptureTools() && (
              <SplitReminder
                styles={styles}
                amount={amount}
                onRemind={reminderTitle => {
                  setReminderHandled(true);
                  remindTonight(reminderTitle);
                }}
                onDismiss={() => setReminderHandled(true)}
              />
            )}
          </ScrollView>

          <View style={[styles.dock, androidKeyboardHeight > 0 && styles.dockKeyboardOpen]}>
            {analyzing && !busy && <AnalyzingStatus styles={styles} onCancel={cancelPreprocess} />}
            {router.running && !busy && (
              <AnalyzingStatus
                styles={styles}
                label={t('evesense.cloudRouter.running')}
                testID="cloud-router-running"
                cancelTestID="cloud-router-stop"
                onCancel={router.stop}
              />
            )}
            <ComposerStatus
              styles={styles}
              invalidField={invalidField || undefined}
              completed={completed}
              notice={notice}
              mediaError={media.error || undefined}
              mediaStatus={
                media.picking
                  ? t('evesense.nativeMedia.loading')
                  : media.dictating
                  ? t('evesense.nativeMedia.listening')
                  : media.audioBusy && media.phase !== 'recording'
                  ? t('evesense.nativeMedia.preparing')
                  : undefined
              }
              recording={recording}
              holding={holding}
              editing={editingId !== null}
              editLocked={media.audioBusy || media.picking}
              onCancelEdit={dialogue.cancelEdit}
              slashMenu={typingCommand && onSelectTemplate ? <SlashMenu styles={styles} commands={slash} onPick={applyTemplate} /> : null}
              onOpenActivity={onOpenActivity}
              onNewCapture={onNewCapture ? () => startNew() : undefined}
            />

            <Composer
              styles={styles}
              inputRef={inputRef}
              value={inputQuestion}
              onChangeText={changeText}
              placeholder={t(completed ? 'evesense.chat.nextPlaceholder' : hasContent ? 'evesense.chat.morePlaceholder' : 'evesense.router.notePlaceholder')}
              // Stays open while a message goes out: the next one can be typed (it is sent once the reply is in),
              // and the keyboard focus does not jump to the close button, where Enter or Space would close the chat.
              editable={!media.dictating}
              recording={recording}
              holding={holding}
              recordingClock={clockTime(media.durationMs)}
              editing={editingId !== null}
              toolsDisabled={busy || media.picking || media.audioBusy}
              micDisabled={busy || media.picking || media.phase === 'starting' || media.phase === 'stopping'}
              micActive={recording || media.dictating}
              micLabel={t(
                recording
                  ? 'evesense.nativeMedia.stopRecording'
                  : media.dictating
                  ? 'evesense.nativeMedia.stopDictation'
                  : 'evesense.chat.micLabel',
              )}
              canSend={canCommitNote && !checkingReply}
              audioBusy={media.audioBusy}
              onAttach={() => {
                scrollToLatest();
                setImageError(false);
                openPanel('attach');
              }}
              onCamera={() => media.select('camera')}
              onSend={sendQuestion}
              onDiscardRecording={() => media.releaseRecording(false)}
              onStopRecording={() => media.toggleRecording()}
              onMicPress={() => (media.phase === 'recording' ? media.toggleRecording() : dictate())}
              onMicLongPress={() => {
                setHolding(true);
                media.toggleRecording();
              }}
              onMicLock={() => setHolding(false)}
              onMicHoldRelease={() => {
                setHolding(false);
                media.releaseRecording(true);
              }}
              onMicHoldCancel={() => {
                setHolding(false);
                media.releaseRecording(false);
              }}
            />
          </View>


          {menuMessage && (
            <MessageMenu
              styles={styles}
              text={menuMessage.text}
              actions={messageActions(menuMessage)}
              disabled={!canChangeMessages}
              confirmingDelete={deleteMessageId === menuMessage.id}
              onKeep={closeMenu}
              onDelete={() => {
                dialogue.remove(menuMessage.id);
                closeMenu();
              }}
              onClose={closeMenu}
            />
          )}
          {panel === 'attach' && (
            <AttachPanel
              styles={styles}
              view={attachView}
              onViewChange={setAttachView}
              hasContent={hasContent}
              actions={[
                { id: 'camera', disabled: busy || media.picking || media.audioBusy },
                { id: 'photos', disabled: busy || media.picking || media.audioBusy },
                { id: 'document', disabled: busy || media.picking || media.audioBusy },
                { id: 'record', disabled: busy || media.picking || media.audioBusy },
                { id: 'dictate', disabled: busy || media.picking || media.audioBusy },
                ...(onHandsFree ? [{ id: 'handsFree' as const, disabled: busy || media.audioBusy }] : []),
                ...(hasCaptureTools() ? [{ id: 'scan' as const, disabled: busy }, { id: 'location' as const, disabled: busy }] : []),
                { id: 'advanced', disabled: busy || media.picking || media.audioBusy },
              ]}
              onAction={runAttach}
              onTemplate={applyTemplate}
              onClose={() => setPanel(null)}
            >
              <View style={styles.wrapRow}>
                {!hasContent
                  ? onSelectIntent &&
                    INTENTS.map(intent => (
                      <Chip
                        key={intent}
                        testID={`chat-intent-${intent}`}
                        styles={styles}
                        icon={INTENT_ICONS[intent]}
                        label={t(intent === 'auto' ? 'evesense.router.auto' : `evesense.router.intents.${intent}`)}
                        selected={inferredIntent === intent}
                        onPress={() => {
                          setPanel(null);
                          onSelectIntent(intent);
                        }}
                      />
                    ))
                  : !completed && (
                    <>
                      {hasCaptureTools() && (
                        <Chip styles={styles} testID="pill-remind" icon={Bell} label={t('evesense.chat.remind')} onPress={() => { setPanel(null); remind(note || title); }} />
                      )}
                      <Chip styles={styles} testID="pill-split" icon={Split} label={t('evesense.chat.fields.split')} onPress={() => openPanel({ field: 'split' })} />
                      {onToggleArchive && (
                        <Chip styles={styles} testID="pill-archive" icon={Archive} selected={Boolean(archive?.enabled)} label={t('evesense.chat.keepArchive')} onPress={() => { setPanel(null); onToggleArchive(!archive?.enabled); }} />
                      )}
                      <Chip
                        styles={styles}
                        testID="pill-field"
                        icon={ListPlus}
                        label={t('evesense.chat.attach.addField')}
                        disabled={(fields.custom?.length ?? 0) >= MAX_CUSTOM_FIELDS}
                        onPress={() => openPanel({ field: 'custom' })}
                      />
                    </>
                  )}
              </View>
              <AppText style={styles.muted}>{t('evesense.chat.workflow.limit', { count: MAX_CUSTOM_FIELDS })}</AppText>
            </AttachPanel>
          )}
          {panel === 'send' && (
            <SendPanel
              styles={styles}
              destination={destinationLabel}
              connections={cloudConnections}
              canSend={canSend}
              canCloud={routingMode !== 'edge_local'}
              onNow={() => afterPanel(onConfirmDispatch)}
              onLocal={onSaveLocal ? () => afterPanel(onSaveLocal) : undefined}
              onMasked={() => afterPanel(onConfirmDispatch, masked())}
              onSchedule={onSchedule ? choice => afterPanel(value => onSchedule(value, choice)) : undefined}
              onMany={onSendMany ? ids => afterPanel(value => onSendMany(value, ids)) : undefined}
              onClose={() => setPanel(null)}
            />
          )}
          {panel === 'options' && (
            <OptionsPanel
              styles={styles}
              connections={availableConnections}
              selectedConnectionId={selectedConnectionId ?? boundConnection?.id}
              local={local}
              onSelectDestination={onSelectDestination}
              stripMetadata={hasCaptureTools() ? { value: stripMetadata, onChange: setStripMetadata } : undefined}
              keepArchive={onToggleArchive ? { value: Boolean(archive?.enabled), onChange: onToggleArchive } : undefined}
              onClose={() => setPanel(null)}
            >
              <AppText style={styles.muted}>
                {t(local ? 'evesense.router.dialogueLocal' : inferredIntent === 'auto' ? 'evesense.router.dialogueAuto' : 'evesense.router.dialogueDetected')}
              </AppText>
              <AppText style={styles.muted}>{t('evesense.nativeMedia.voiceHint')}</AppText>
            </OptionsPanel>
          )}
          {panel === 'history' && (
            <HistoryPanel
              styles={styles}
              entries={saved}
              onResume={resume}
              onOpenActivity={onOpenActivity}
              onClose={() => setPanel(null)}
            />
          )}
          {panel === 'editor' && attachment && (
            <PhotoEditor
              styles={styles}
              image={attachment}
              onApply={image => {
                showImage(image);
                setPanel(null);
              }}
              onText={appendText}
              onClose={() => setPanel(null)}
            />
          )}
          {panel && typeof panel === 'object' && 'workflowKey' in panel && fields.workflow?.some(field => field.key === panel.workflowKey) && (
            <WorkflowFieldPanel
              key={panel.workflowKey}
              styles={styles}
              field={{ ...fields.workflow.find(field => field.key === panel.workflowKey)!, ...(panel.workflowKey === 'location' ? { value: fields.location ?? '' } : {}) }}
              onSave={(next: WorkflowField) => {
                setFields(current => ({ ...current, ...(next.key === 'location' ? { location: next.value } : {}), workflow: current.workflow?.map(field => field.key === next.key ? next : field) }));
                setPanel(null);
              }}
              onClose={() => setPanel(null)}
            />
          )}
          {panel && typeof panel === 'object' && 'field' in panel && (
            <FieldPanel
              styles={styles}
              field={panel.field}
              value={
                panel.field === 'type'
                  ? inferredIntent
                  : panel.field === 'vendor'
                  ? vendor ?? ''
                  : panel.field === 'category'
                  ? fields.category ?? ''
                  : panel.field === 'custom'
                  ? (panel.index !== undefined ? fields.custom?.[panel.index]?.value : '') ?? ''
                  : fields.amount ?? String(parseAmountDigits(amount ?? '') ?? '')
              }
              frequent={frequentAmounts(saved, fields.amount)}
              category={fields.category}
              onCategory={label => updateStandardField('category', label)}
              custom={panel.field === 'custom' && panel.index !== undefined ? fields.custom?.[panel.index] : undefined}
              onCustom={next => {
                const index = panel.index;
                setFields(current => {
                  const list = [...(current.custom ?? [])];
                  if (index === undefined) {
                    if (next) list.push(next);
                  } else if (next) list[index] = next;
                  else list.splice(index, 1);
                  return { ...current, custom: list.length ? list : undefined };
                });
                setPanel(null);
              }}
              suggestion={receipt?.totalAmount ? String(parseAmountDigits(receipt.formattedAmount ?? '') ?? '') : undefined}
              onSave={value => {
                if (panel.field === 'type') {
                  onSelectIntent?.(value as InferredIntent);
                  setPanel(null);
                  return;
                }
                const key = panel.field as 'amount' | 'vendor' | 'category';
                updateStandardField(key, key === 'amount' ? String(parseAmountDigits(value) ?? '') : value);
                setPanel(null);
              }}
              onSplit={line => {
                appendText(line);
                setPanel(null);
              }}
              onClose={() => setPanel(null)}
            />
          )}
          {closeConfirmation && (
            <DiscardDialog
              recording={media.audioBusy}
              canSave={canSaveDraft}
              filesNotKept={media.files.length > 0}
              disabled={isTransmitting}
              error={notice || undefined}
              onKeep={() => {
                if (!isTransmitting) setCloseConfirmation(false);
              }}
              onSave={() => {
                saveDraft().then(leave).catch(() => setNotice(t('evesense.storageError')));
              }}
              onDiscard={() => {
                if (!isTransmitting) leave();
              }}
            />
          )}
        </View>
        {photoVisible && attachment && (
          <CapturePhotoViewer
            uri={attachment.uri}
            editable={!busy && !media.picking && !media.audioBusy}
            onClose={() => setPhotoVisible(false)}
            onRetake={() => {
              setPhotoVisible(false);
              media.select('camera');
            }}
            onReplace={() => {
              setPhotoVisible(false);
              media.select('photos');
            }}
          />
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
};
