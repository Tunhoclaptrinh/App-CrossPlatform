import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Image,
  Keyboard,
  Share,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  Archive,
  ArrowUp,
  AudioLines,
  Bell,
  CalendarPlus,
  Camera,
  Check,
  CircleCheck,
  Clock,
  ChevronDown,
  ChevronUp,
  Copy,
  Ellipsis,
  FileText,
  History,
  ListPlus,
  LockKeyhole,
  Crop,
  Pencil,
  Pin,
  Play,
  Plus,
  SendHorizontal,
  SlidersHorizontal,
  Split,
  Square,
  SquarePen,
  Trash2,
  Volume2,
  X,
} from 'lucide-react-native';
import { AppText, AppButton } from '@/components';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { useThemeMode, useAppStore } from '@/hooks';
import { BorderRadius } from '@/constants';
import { parseReceiptText } from '@/services/ai';
import { speak } from '@/services/device';
import {
  copyText,
  currentLocationText,
  editImage,
  hasCaptureTools,
  openCalendarEvent,
  recognizeText,
} from '@/services/device/captureTools';
import { captureDrafts, type CaptureFields, type SavedCapture } from '@/services/evesense/captureDrafts';
import { captureFieldsError, hasCaptureFieldContent, maskWorkflowField, mergeCaptureFields, standardFieldKey, type WorkflowField } from '@/services/evesense/workflowFields';
import { scheduleQuickReminder } from '@/services/evesense/quickReminder';
import { historyFor, recordTurn, type ChatTurn } from '@/services/evesense/chatTurns';
import { formatVnd, frequentAmounts, maskSensitive, matchSlashCommands, parseAmountDigits } from '@/services/evesense/captureText';
import { jpegRotation, parseImageDataUri } from '@/services/evesense/media';
import { readSharedFiles, type SharedFiles } from '@/services/evesense/nativeMedia';
import type { SharedContent } from '@/services/device/shareIn';
import type { ImageAttachment } from '@/services/evesense/media';
import type { EveSenseTemplateId, InferredIntent } from '@/types/evesense';
import { isAiTemplate } from '@/screens/QuickTaskEditor/aiDestination';
import { useNativeCapture } from './useNativeCapture';
import { useDialogueDraft } from './useDialogueDraft';
import { CapturePhotoViewer } from '../CapturePhotoViewer';
import { missingCaptureInput } from '../../captureRequirements';
import type { CaptureDraft } from '../../types';
import type { MultimodalDialogueSheetProps } from './types';
import { createChatStyles } from './chat/styles';
import { Chip, IconButton, INTENT_ICONS, Wave } from './chat/parts';
import { ConfirmCard } from './chat/ConfirmCard';
import { readPhotoText, taskFor, type PhotoReading } from '@/services/evesense/captureDetection';
import { MessageMenu, type MessageAction } from './chat/MessageMenu';
import { SlashMenu } from './chat/SlashMenu';
import { MicButton } from './chat/MicButton';
import { DestinationPill, DraftCard, SendMenuButton, type DraftRow } from './chat/DraftCard';
import { draftCardLayout } from './chat/draftCardStyles';
import { DiscardDialog } from './chat/DiscardDialog';
import { EmptyState, type TileId } from './chat/EmptyState';
import { FieldPanel, MAX_CUSTOM_FIELDS, type EditableField } from './chat/FieldPanel';
import { WorkflowFieldPanel } from './chat/WorkflowFieldPanel';
import { templateForm } from './chat/workflowForm';
import { changePhotoForm, clearPhotoAmount } from './chat/photoFields';
import { AttachPanel, type AttachAction, type AttachView } from './chat/AttachPanel';
import { SendPanel } from './chat/SendPanel';
import { OptionsPanel } from './chat/OptionsPanel';
import { HistoryPanel, useSavedCaptures } from './chat/HistoryPanel';
import { PhotoEditor } from './chat/PhotoEditor';
import { PastTurns, Suggestions, TypingBubble } from './chat/Thread';

type PanelState = 'attach' | 'send' | 'options' | 'history' | 'editor' | { field: EditableField; index?: number } | { workflowKey: string } | null;

const INTENTS: InferredIntent[] = ['auto', 'expense', 'inventory', 'calendar', 'incident'];
const clockTime = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;
const newCaptureKey = () => `capture-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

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
  const saved = useSavedCaptures();
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  /** Questions the AI asked about the capture being written, after which message. */
  const [asks, setAsks] = useState<{ after: number; text: string; suggestions: string[] }[]>([]);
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
    imageVersion.current += 1;
    setAttachmentReady(false);
    setAttachment(image);
    setAttachmentEditor(false);
    setImageError(false);
  };
  const appendText = (text: string) =>
    setInputQuestion(current => [current.trim(), text].filter(Boolean).join('\n').slice(0, 4000));
  const scanImage = async (image: ImageAttachment) => {
    try {
      const text = (await recognizeText(image.base64)).trim();
      if (text) appendText(text);
      setNotice(t(text ? 'evesense.chat.photo.scanned' : 'evesense.chat.photo.noText'));
    } catch {
      setNotice(t('evesense.chat.photo.failed'));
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
      const accept = (next: ImageAttachment) => {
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
    text => setInputQuestion([dictationBase.current, text].filter(Boolean).join(' ').slice(0, 4000)),
  );

  const completed = transmissionFeedback.type === 'success';
  const savedOnDevice = completed && transmissionFeedback.delivery === 'local';
  const configuredDestination = boundConnection ?? connections.find(item => item.id === selectedTask?.connectionId);
  const needsAiDestination = Boolean(selectedTask && (
    isAiTemplate(selectedTask.templateId) || selectedTask.templateId === 'ai_invoice' || selectedTask.templateId === 'shared_savings'
  ));
  const savedWithoutDestination = savedOnDevice && needsAiDestination && (
    !configuredDestination || configuredDestination.provider === 'device' || !configuredDestination.webhookUrl.trim()
  );
  // Replace only the delivery summary; retain any reply or journal/archive warning below it.
  const feedbackMessage = savedWithoutDestination
    ? [t('evesense.chat.savedWithoutDestination'), ...transmissionFeedback.message.split('\n').slice(1)].join('\n')
    : transmissionFeedback.message;
  const completedStatus = savedOnDevice ? 'local' : transmissionFeedback.processingState ?? 'done';
  const busy = isTransmitting || completed;
  const receipt = useMemo(
    () => (inferredIntent === 'expense' && routingMode !== 'cloud_ai' ? parseReceiptText(note) : undefined),
    [inferredIntent, note, routingMode],
  );
  textAmount.current = receipt?.totalAmount;
  const local =
    routingMode === 'edge_local' ||
    (routingMode === 'hybrid_auto' && (!boundConnection || boundConnection.provider === 'device'));
  const history = useMemo(
    () => (local ? [] : historyFor(turns, boundConnection?.id)),
    [local, turns, boundConnection?.id],
  );
  const draft: CaptureDraft = useMemo(() => {
    const values = Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
    return {
      note,
      conversation: dialogue.conversation,
      files: media.files,
      imageBase64: attachmentReady ? attachment?.base64 : undefined,
      imageMimeType: attachmentReady ? attachment?.mimeType : undefined,
      ...(history.length ? { history } : null),
      ...(Object.keys(values).length ? { fields: values as CaptureFields } : null),
    };
  }, [note, dialogue.conversation, attachment, attachmentReady, media.files, fields, history]);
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
  const invalidField = captureFieldsError(fields);
  const canSend =
    !busy &&
    !closeConfirmation &&
    !photoVisible &&
    editingId === null &&
    deleteMessageId === null &&
    hasContent &&
    !typingCommand &&
    !imageError &&
    (!attachment || attachmentReady) &&
    !attachmentEditor &&
    !media.picking &&
    !media.audioBusy &&
    !missing &&
    !invalidField &&
    !(selectedTask?.archive?.enabled && selectedTask.archive.destination === 'drive' && local);
  const canCommitNote = !busy && Boolean(inputQuestion.trim()) && !media.audioBusy && !media.picking;
  const recording = media.phase !== 'idle' && !media.dictating;
  const cloudConnections = connections.filter(item => item.provider !== 'device');

  useEffect(() => {
    const keepPhoto = visible && wasVisible.current && confirmationTemplate.current !== undefined && confirmationTemplate.current === selectedTask?.templateId;
    confirmationTemplate.current = undefined;
    if (keepPhoto) {
      setFields(current => changePhotoForm(current, templateForm(selectedTask?.templateId, formLanguage.current)));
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
  }, [visible, selectedTask?.id, selectedTask?.templateId, resetDialogue, initialNote, setInputQuestion]);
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
    const trimmed = (inputQuestion.trim() ? inputQuestion.length + 1 : 0) + text.length > 4000;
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
    const problems = [...new Set(incoming.rejected)].map(reason => t(`evesense.chat.shared.reasons.${reason}`));
    setNotice(
      [
        problems.length
          ? t('evesense.chat.shared.skipped', { count: incoming.rejected.length, reason: problems.join(', ') })
          : t('evesense.chat.shared.added'),
        trimmed ? t('evesense.chat.shared.trimmed') : '',
      ]
        .filter(Boolean)
        .join(' '),
    );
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
    };
    setTurns(list => recordTurn(list, turn));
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
  const startNew = (text = '') => {
    setAsks([]);
    resetDialogue();
    setInputQuestion(text);
    media.files.forEach(file => media.remove(file));
    showImage(undefined);
    amountEdited.current = false;
    setFields({ workflow: templateForm(selectedTask?.templateId, i18n.language) });
    setNotice('');
    setImageInput('');
    captureKey.current = newCaptureKey();
    onNewCapture?.();
  };
  const changeText = (text: string) => {
    if (completed) startNew(text);
    else setInputQuestion(text);
  };
  const resume = (entry: SavedCapture) => {
    setPanel(null);
    if (completed) onNewCapture?.();
    setAsks([]);
    resetDialogue();
    setInputQuestion(entry.note);
    showImage(entry.image ? { ...entry.image, uri: `data:${entry.image.mimeType};base64,${entry.image.base64}` } : undefined);
    setFields(entry.fields);
    amountEdited.current = entry.fields.amount !== undefined || Boolean(entry.fields.workflow?.some(field => standardFieldKey(field.key) === 'amount' && field.edited));
    captureKey.current = entry.status === 'draft' ? entry.id : newCaptureKey();
    if (entry.intent !== 'auto') onSelectIntent?.(entry.intent);
  };

  const sendQuestion = () => {
    if (!canCommitNote) return;
    scrollToLatest();
    dialogue.submit();
    setMessageMenu(null);
    setDeleteMessageId(null);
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
      onClose();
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
  const addLocation = async () => {
    // A first fix can take many seconds, so say that something is happening.
    setNotice(t('evesense.chat.locating'));
    try {
      const location = await currentLocationText();
      if (location) {
        setFields(current => ({ ...current, location }));
        setNotice('');
      } else setNotice(t('evesense.chat.locationUnavailable'));
    } catch {
      setNotice(t('evesense.chat.locationUnavailable'));
    }
  };
  const remind = async (text: string) => {
    const opened = await openCalendarEvent(text.split('\n')[0].slice(0, 80), text).catch(() => false);
    if (!opened) setNotice(t('evesense.chat.calendarUnavailable'));
  };
  // One tap: a reminder in the app at 20:00 (or 08:00 tomorrow). The calendar app is the fallback.
  const remindTonight = async (text: string) => {
    const { result, label } = await scheduleQuickReminder(
      t('evesense.localItem.reminder.title'),
      text,
    );
    if (result === 'scheduled') setNotice(t('evesense.chat.reminderSet', { time: label }));
    else await remind(text);
  };
  const copy = async (text: string) => {
    if (await copyText(text).catch(() => false)) setNotice(t('evesense.chat.copied'));
    else Share.share({ message: text }).catch(() => undefined);
  };
  const runTile = (id: TileId) => {
    if (id === 'receipt') {
      onSelectIntent?.('expense');
      media.select('camera');
    } else if (id === 'voice') dictate();
    else if (id === 'scan') {
      scanNext.current = true;
      media.select('camera');
    } else {
      if (id === 'stash') onSelectTemplate?.('inventory');
      else if (id === 'schedule') onSelectTemplate?.('calendar');
      else onSelectTemplate?.('field_report');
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
      if (hasContent) saveDraft().catch(() => undefined);
      onHandsFree?.();
    }
  };

  const canAnswer = !isTransmitting && !media.audioBusy && !media.picking && (!attachment || attachmentReady);
  /** Answering the AI's question: same capture, with the answer added. */
  const answer = async (text: string) => {
    if (!canAnswer) return;
    scrollToLatest();
    const message = dialogue.append(text);
    if (missing) return;
    await onConfirmDispatch({
      ...draft,
      // A tapped answer can ask the AI to fill missing values; it is not a form submission.
      fields: draft.fields ? { ...draft.fields, workflow: draft.fields.workflow?.map(field => field.value.trim() ? field : { ...field, required: false }) } : undefined,
      note: [note, text].filter(Boolean).join('\n'),
      conversation: [...(draft.conversation ?? []), { ...message, role: 'user' }],
    });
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
    else if (canSend) await onConfirmDispatch(draft);
  };
  const afterPanel = (run: (value: CaptureDraft) => unknown, value: CaptureDraft = draft) => {
    setPanel(null);
    if (canSend) {
      photoReadVersion.current += 1;
      run(value);
    }
  };
  const masked = (): CaptureDraft => ({
    ...draft,
    note: maskSensitive(draft.note),
    // History is already masked.
    conversation: draft.conversation?.map(message => ({ ...message, text: maskSensitive(message.text) })),
    fields: draft.fields ? {
      ...draft.fields,
      vendor: draft.fields.vendor ? maskSensitive(draft.fields.vendor) : undefined,
      location: draft.fields.location ? maskSensitive(draft.fields.location) : undefined,
      custom: draft.fields.custom?.map(field => ({ label: maskSensitive(field.label), value: maskSensitive(field.value) })),
      workflow: draft.fields.workflow?.map(maskWorkflowField),
    } : undefined,
  });

  /** The short confirmation replaces the long form once a photo has been read. */
  const confirming = Boolean(
    onPickTask && attachment && reading && !completed && !showDetails && installed.some(task => task.name === selectedTask?.name),
  );
  const archive = selectedTask?.archive;
  const sensitive = maskSensitive(note) !== note;
  const installedTaskName = installed.some(task => task.name === selectedTask?.name) ? selectedTask?.name : undefined;
  const title = archive?.enabled ? selectedTask!.name : installedTaskName ?? (inferredIntent === 'auto' ? t('evesense.chat.newTitle') : activeProfileLabel);
  const count = notes.length + (inputQuestion.trim() && editingId === null ? 1 : 0) + (attachment ? 1 : 0) + media.files.length;
  const showDraft = (hasContent || completed) && !closeConfirmation;
  // The draft card already names the destination, so the header does not repeat it.
  const subtitle = [
    recording
      ? t('evesense.chat.status.recording')
      : completed
      ? t(`evesense.chat.status.${completedStatus}`)
      : count
      ? t('evesense.chat.items', { count })
      : '',
    showDraft || recording ? '' : destinationLabel,
    t(`evesense.router.modes.${routingMode}.short`),
  ]
    .filter(Boolean)
    .join(' · ');
  const TitleIcon = INTENT_ICONS[inferredIntent] ?? INTENT_ICONS.auto;
  const waitingSend = completed && transmissionFeedback.processingState === 'queued';
  /** The workflow answered but says it wrote nothing. */
  const notWritten = completed && Boolean(transmissionFeedback.reply?.trim().startsWith('CHƯA GHI'));
  const timeOfDay = (iso: string) =>
    new Date(iso).toLocaleTimeString(i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' });
  const speakReply = () => {
    const voice = useAppStore.getState().voiceSettings;
    speak(feedbackMessage, voice.aiVoice, voice.speechRate, i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US');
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
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View
          style={[styles.screen, photoVisible && styles.hidden]}
          collapsable={false}
          importantForAccessibility={photoVisible ? 'no-hide-descendants' : 'auto'}
          accessibilityElementsHidden={photoVisible}
          pointerEvents={photoVisible ? 'none' : 'auto'}
        >
          <View style={styles.header}>
            <IconButton styles={styles} icon={X} testID="cancel-capture" label={t('evesense.router.close')} disabled={isTransmitting} onPress={close} />
            <View style={[styles.iconButton, styles.iconSoft]}>
              <TitleIcon size={18} color={styles.accent} />
            </View>
            <TouchableOpacity
              testID="chat-title"
              accessibilityRole="button"
              disabled={busy || !onSelectTemplate}
              style={styles.headerTitle}
              onPress={() => openPanel('attach')}
            >
              <View style={styles.titleRow}>
                <AppText testID="detected-intent" accessibilityLiveRegion="polite" style={styles.title} numberOfLines={1}>
                  {title}
                </AppText>
                <ChevronDown size={14} color={styles.icon} />
              </View>
              <AppText style={styles.subtitle} numberOfLines={1}>{subtitle}</AppText>
            </TouchableOpacity>
            <IconButton styles={styles} icon={History} testID="chat-history" label={t('evesense.chat.history.title')} onPress={() => openPanel('history')} />
            <IconButton
              styles={styles}
              icon={SlidersHorizontal}
              testID="chat-routing-details"
              label={t('evesense.router.chatDetails')}
              accessibilityState={{ expanded: panel === 'options' }}
              onPress={() => (panel === 'options' ? setPanel(null) : openPanel('options'))}
            />
          </View>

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
              <EmptyState styles={styles} entries={saved} onTile={runTile} onResume={resume} onReuse={setInputQuestion} />
            )}
            <PastTurns styles={styles} turns={pastTurns} />
            {firstTime ? (
              <AppText style={styles.centerText}>
                {t('evesense.chat.today', { time: timeOfDay(firstTime) })}
              </AppText>
            ) : null}

            {attachment && (
              <View style={styles.photoCard}>
                <TouchableOpacity
                  testID="open-photo-viewer"
                  accessibilityRole="button"
                  accessibilityLabel={t('evesense.photoViewer.open')}
                  disabled={!attachmentReady || imageError || isTransmitting || media.audioBusy || media.picking}
                  onPress={() => {
                    blurInput();
                    setPhotoVisible(true);
                  }}
                >
                  <Image
                    key={previewVersion}
                    source={{ uri: attachment.uri }}
                    style={styles.photo}
                    accessibilityLabel={t('evesense.router.attachmentPreview')}
                    onLoad={() => {
                      if (previewVersion === imageVersion.current) setAttachmentReady(true);
                    }}
                    onError={() => {
                      if (previewVersion !== imageVersion.current) return;
                      setAttachmentReady(false);
                      setImageError(true);
                    }}
                  />
                </TouchableOpacity>
                <View style={styles.between}>
                  <View style={styles.flex}>
                    <AppText style={styles.strong}>
                      {t(
                        imageError
                          ? 'evesense.router.imageUnreadable'
                          : attachmentReady
                          ? 'evesense.router.imageAttached'
                          : 'evesense.router.imageChecking',
                      )}
                    </AppText>
                    <AppText style={styles.muted}>
                      {attachment.mimeType === 'image/png' ? 'PNG' : 'JPEG'} · {Math.ceil((attachment.base64.length * 3) / 4 / 1024)} KB
                    </AppText>
                  </View>
                  <IconButton
                    styles={styles}
                    icon={Crop}
                    testID="edit-photo"
                    label={t('evesense.chat.photo.title')}
                    disabled={busy || !attachmentReady || imageError || media.audioBusy || media.picking || !hasCaptureTools()}
                    onPress={() => openPanel('editor')}
                  />
                  <IconButton
                    styles={styles}
                    icon={X}
                    testID="remove-attachment"
                    label={t('evesense.router.removeAttachment')}
                    disabled={busy}
                    onPress={() => {
                      showImage(undefined);
                      setImageInput('');
                    }}
                  />
                </View>
              </View>
            )}

            {media.files.map(file => {
              const audio = file.mimeType.startsWith('audio/');
              const size = `${Math.ceil(file.byteLength / 1024)} KB`;
              const playing = media.playingId === file.id;
              const Playing = playing ? Square : Play;
              return (
                <View key={file.id} style={audio ? styles.audioBubble : styles.fileRow}>
                  {audio ? (
                    <>
                      <TouchableOpacity
                        testID="play-audio"
                        accessibilityRole="button"
                        accessibilityLabel={t(playing ? 'evesense.nativeMedia.stopPlayback' : 'evesense.nativeMedia.play')}
                        disabled={busy || media.audioBusy}
                        onPress={() => media.play(file)}
                        style={styles.playButton}
                      >
                        <Playing size={16} color={styles.primary} />
                      </TouchableOpacity>
                      <Wave styles={styles} inverse live={playing} />
                      <AppText style={styles.audioTime} accessibilityLabel={size}>
                        {file.durationMs !== undefined ? clockTime(file.durationMs) : size}
                      </AppText>
                    </>
                  ) : (
                    <>
                      <FileText size={20} color={styles.accent} />
                      <View style={styles.fileName}>
                        <AppText numberOfLines={1} style={styles.strong}>{file.name}</AppText>
                        <AppText style={styles.muted}>{size}</AppText>
                      </View>
                    </>
                  )}
                  <TouchableOpacity
                    testID="remove-file"
                    accessibilityRole="button"
                    accessibilityLabel={t('evesense.nativeMedia.removeFile', { name: file.name })}
                    disabled={busy || media.audioBusy}
                    onPress={() => media.remove(file)}
                    style={[styles.audioRemove, (busy || media.audioBusy) && styles.disabled]}
                  >
                    <X size={18} color={audio ? styles.onPrimary : styles.icon} />
                  </TouchableOpacity>
                </View>
              );
            })}

            {askBubbles(-1)}
            {notes.map((message, index) => (
              <React.Fragment key={message.id}>
              <View style={styles.messageRow}>
                <TouchableOpacity
                  activeOpacity={1}
                  accessible={false}
                  onLongPress={() => openMessageMenu(message.id)}
                  style={[styles.mine, messageMenu === message.id && styles.mineSelected]}
                >
                  <AppText selectable style={styles.mineText}>{message.text}</AppText>
                </TouchableOpacity>
                <View style={styles.messageFooter}>
                  {index === notes.length - 1 && (
                    <AppText style={styles.muted}>
                      {t(
                        completed
                          ? 'evesense.chatDraft.confirmedContent'
                          : index <= (asks[asks.length - 1]?.after ?? -1)
                          ? 'evesense.chat.thread.sent'
                          : 'evesense.chatDraft.unsent',
                      )}
                    </AppText>
                  )}
                  <IconButton
                    styles={styles}
                    icon={Ellipsis}
                    testID={`message-menu-${message.id}`}
                    label={t('evesense.chatDraft.messageActions', { text: message.text.slice(0, 80) })}
                    accessibilityState={{ expanded: messageMenu === message.id }}
                    disabled={!canChangeMessages}
                    onPress={() => openMessageMenu(message.id)}
                  />
                </View>
              </View>
              {askBubbles(index)}
              </React.Fragment>
            ))}

            {imageError && !attachmentEditor && (
              <AppText accessibilityRole="alert" style={styles.error}>{t('evesense.router.imageError')}</AppText>
            )}
            {attachmentEditor && (
              <View style={styles.draftCard}>
                <AppText style={styles.strong}>{t('evesense.router.attachTitle')}</AppText>
                <AppText style={styles.muted}>{t('evesense.router.attachDescription')}</AppText>
                <TextInput
                  testID="attachment-data-uri"
                  accessibilityLabel={t('evesense.router.attachTitle')}
                  value={imageInput}
                  onChangeText={value => {
                    setImageInput(value);
                    setImageError(false);
                  }}
                  placeholder="data:image/jpeg;base64,…"
                  placeholderTextColor={styles.placeholder}
                  autoCapitalize="none"
                  autoCorrect={false}
                  multiline
                  style={[styles.textField, styles.multiline]}
                  editable={!busy}
                />
                {imageError && (
                  <AppText accessibilityRole="alert" style={styles.error}>{t('evesense.router.imageError')}</AppText>
                )}
                <TextLinkButton
                  testID="use-attached-image"
                  title={t('evesense.router.useImage')}
                  disabled={busy}
                  onPress={() => {
                    const parsed = parseImageDataUri(imageInput);
                    if (!parsed) {
                      setImageError(true);
                      return;
                    }
                    showImage(parsed);
                  }}
                />
              </View>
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

            {showDraft && !confirming && (
              <DraftCard
                styles={styles}
                title={t(
                  completed
                    ? savedOnDevice ? 'evesense.chat.status.local' : 'evesense.chat.sentTitle'
                    : asks.length
                    ? 'evesense.chat.thread.waitingAnswer'
                    : 'evesense.chat.draftTitle',
                )}
                rows={completed ? rows.filter(row => row.value !== t('evesense.chat.add')) : rows}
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
                      variant="outline"
                      borderRadius={BorderRadius.md}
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
              <View style={[styles.centerPill, !waitingSend && !notWritten && styles.statusDone]} testID="delivery-status">
                {waitingSend || notWritten ? <Clock size={14} color={styles.icon} /> : <CircleCheck size={14} color={styles.success} />}
                <AppText style={waitingSend || notWritten ? styles.muted : styles.statusDoneText} numberOfLines={1}>
                  {`${notWritten ? t('evesense.confirm.notWritten') : t(`evesense.chat.status.${completedStatus}`)} · ${destinationLabel} · ${timeOfDay(sentAt)}`}
                </AppText>
              </View>
            ) : null}
            {isTransmitting && !local && <TypingBubble styles={styles} destination={destinationLabel} />}
            {transmissionFeedback.type !== 'idle' && !question && (
              <View accessibilityLiveRegion="polite" style={[styles.reply, transmissionFeedback.type === 'error' && styles.replyError]}>
                <AppText selectable style={styles.replyText}>{feedbackMessage}</AppText>
                {completed && (
                  <View style={styles.replyLinks}>
                    <TouchableOpacity testID="reply-speak" accessibilityRole="button" style={styles.textAction} onPress={speakReply}>
                      <Volume2 size={15} color={styles.accent} />
                      <AppText style={styles.link}>{t('evesense.chat.listen')}</AppText>
                    </TouchableOpacity>
                    <TouchableOpacity testID="reply-copy" accessibilityRole="button" style={styles.textAction} onPress={() => copy(feedbackMessage)}>
                      <Copy size={15} color={styles.accent} />
                      <AppText style={styles.link}>{t('evesense.chat.copy')}</AppText>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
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
              <View style={styles.reply} testID="split-reminder">
                <AppText style={styles.replyText}>{t('evesense.chat.splitReminder.question')}</AppText>
                <View style={styles.wrapRow}>
                  <Chip
                    styles={styles}
                    testID="split-reminder-yes"
                    icon={Bell}
                    label={t('evesense.chat.splitReminder.yes')}
                    onPress={() => {
                      setReminderHandled(true);
                      remindTonight(t('evesense.chat.splitReminder.title', { amount }));
                    }}
                  />
                  <Chip styles={styles} testID="split-reminder-no" label={t('evesense.chat.splitReminder.no')} onPress={() => setReminderHandled(true)} />
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.dock}>
            {invalidField && !completed && <AppText testID="workflow-validation" accessibilityRole="alert" style={styles.error}>{t('evesense.chat.workflow.fixField', { field: invalidField })}</AppText>}
            {notice ? <AppText accessibilityLiveRegion="polite" style={styles.notice}>{notice}</AppText> : null}
            {media.error ? (
              <AppText accessibilityRole="alert" testID="capture-error" style={styles.error}>{media.error}</AppText>
            ) : null}
            {(media.picking || media.dictating || (media.audioBusy && media.phase !== 'recording')) && (
              <AppText accessibilityLiveRegion="polite" testID="capture-status" style={styles.notice}>
                {media.picking
                  ? t('evesense.nativeMedia.loading')
                  : media.dictating
                  ? t('evesense.nativeMedia.listening')
                  : t('evesense.nativeMedia.preparing')}
              </AppText>
            )}
            {recording && holding && (
              <View style={styles.lockHint} importantForAccessibility="no-hide-descendants">
                <LockKeyhole size={17} color={styles.accent} />
                <ChevronUp size={17} color={styles.accent} />
              </View>
            )}
            {recording && <AppText style={styles.notice}>{t(holding ? 'evesense.chat.holdHint' : 'evesense.chat.lockedHint')}</AppText>}
            {editingId !== null && (
              <View style={styles.sendBar}>
                <Pencil size={15} color={styles.accent} />
                <AppText style={[styles.muted, styles.flex]}>{t('evesense.chatDraft.editing')}</AppText>
                <IconButton
                  styles={styles}
                  icon={X}
                  testID="cancel-edit-message"
                  label={t('evesense.chatDraft.cancelEdit')}
                  disabled={media.audioBusy || media.picking}
                  onPress={dialogue.cancelEdit}
                />
              </View>
            )}
            {typingCommand && onSelectTemplate && <SlashMenu styles={styles} commands={slash} onPick={applyTemplate} />}
            {completed && (
              <View style={styles.linkRow}>
                {onOpenActivity && (
                  <TouchableOpacity testID="reply-activity" accessibilityRole="button" style={styles.textAction} onPress={onOpenActivity}>
                    <History size={15} color={styles.accent} />
                    <AppText style={styles.link}>{t('evesense.chat.openActivity')}</AppText>
                  </TouchableOpacity>
                )}
                {onNewCapture && (
                  <TouchableOpacity testID="new-capture" accessibilityRole="button" style={styles.textAction} onPress={() => startNew()}>
                    <Plus size={15} color={styles.accent} />
                    <AppText style={styles.link}>{t('evesense.chat.newCapture')}</AppText>
                  </TouchableOpacity>
                )}
              </View>
            )}

            <View style={[styles.composer, recording && styles.recordBar]}>
              {recording ? (
                <View style={styles.recordWave}>
                  <View style={styles.recordDot} />
                  <AppText style={styles.recordText}>{clockTime(media.durationMs)}</AppText>
                  <Wave styles={styles} live />
                  {!holding && (
                    <IconButton styles={styles} icon={Trash2} tone="danger" testID="record-cancel" label={t('evesense.chat.discardRecording')} onPress={() => media.releaseRecording(false)} />
                  )}
                </View>
              ) : (
                <IconButton
                  styles={styles}
                  icon={Plus}
                  testID="attach-image"
                  tone="soft"
                  label={t('evesense.router.attachTitle')}
                  disabled={busy || media.picking || media.audioBusy}
                  onPress={() => {
                    scrollToLatest();
                    setImageError(false);
                    openPanel('attach');
                  }}
                />
              )}
              <TextInput
                ref={inputRef}
                testID="capture-note"
                accessibilityLabel={t('evesense.router.noteLabel')}
                style={[styles.input, recording && styles.hidden]}
                value={inputQuestion}
                onChangeText={changeText}
                placeholder={t(completed ? 'evesense.chat.nextPlaceholder' : hasContent ? 'evesense.chat.morePlaceholder' : 'evesense.router.notePlaceholder')}
                placeholderTextColor={styles.placeholder}
                editable={!isTransmitting && !media.dictating}
                multiline
                maxLength={4000}
              />
              {!recording && !inputQuestion.trim() && (
                <IconButton
                  styles={styles}
                  icon={Camera}
                  testID="composer-camera"
                  label={t('evesense.nativeMedia.camera')}
                  disabled={busy || media.picking || media.audioBusy}
                  onPress={() => media.select('camera')}
                />
              )}
              {inputQuestion.trim() && !media.audioBusy ? (
                <IconButton
                  styles={styles}
                  icon={editingId !== null ? Check : ArrowUp}
                  testID="chat-add-note"
                  tone="plain"
                  label={t(editingId !== null ? 'evesense.chatDraft.saveEdit' : 'evesense.router.addNote')}
                  disabled={!canCommitNote}
                  onPress={sendQuestion}
                />
              ) : (
                <MicButton
                  styles={styles}
                  testID={recording ? 'record-audio' : 'composer-mic'}
                  accessibilityLabel={t(
                    recording
                      ? 'evesense.nativeMedia.stopRecording'
                      : media.dictating
                      ? 'evesense.nativeMedia.stopDictation'
                      : 'evesense.chat.micLabel',
                  )}
                  active={recording || media.dictating}
                  disabled={busy || media.picking || media.phase === 'starting' || media.phase === 'stopping'}
                  onPress={() => (media.phase === 'recording' ? media.toggleRecording() : dictate())}
                  onLongPress={() => {
                    setHolding(true);
                    media.toggleRecording();
                  }}
                  onLock={() => setHolding(false)}
                  onHoldRelease={() => {
                    setHolding(false);
                    media.releaseRecording(true);
                  }}
                  onHoldCancel={() => {
                    setHolding(false);
                    media.releaseRecording(false);
                  }}
                />
              )}
              {recording && inputQuestion.trim() ? (
                <IconButton styles={styles} icon={AudioLines} testID="record-stop" tone="plain" label={t('evesense.nativeMedia.stopRecording')} onPress={() => media.toggleRecording()} />
              ) : null}
            </View>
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
                ...(onHandsFree ? [{ id: 'handsFree' as const, disabled: busy }] : []),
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
              connections={connections}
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
              canSave={Boolean(note.trim() || attachment || hasCaptureFieldContent(fields))}
              disabled={isTransmitting}
              error={notice || undefined}
              onKeep={() => {
                if (!isTransmitting) setCloseConfirmation(false);
              }}
              onSave={() => {
                saveDraft().then(onClose).catch(() => setNotice(t('evesense.storageError')));
              }}
              onDiscard={() => {
                if (!isTransmitting) onClose();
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
