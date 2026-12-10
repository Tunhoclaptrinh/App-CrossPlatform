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
  Bot,
  CalendarPlus,
  Camera,
  Check,
  ChevronDown,
  Copy,
  Ellipsis,
  FileText,
  History,
  ListPlus,
  LockKeyhole,
  Crop,
  MapPin,
  Pencil,
  Pin,
  Play,
  Plus,
  SendHorizontal,
  SlidersHorizontal,
  Sparkles,
  Split,
  Square,
  SquarePen,
  Trash2,
  Volume2,
  X,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText, AppButton } from '@/components';
import { useThemeMode, useAppStore } from '@/hooks';
import { BorderRadius, Palette } from '@/constants';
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
import { formatVnd, frequentAmounts, maskSensitive, matchSlashCommands, parseAmountDigits } from '@/services/evesense/captureText';
import { parseImageDataUri } from '@/services/evesense/media';
import type { ImageAttachment } from '@/services/evesense/media';
import type { EveSenseTemplateId, InferredIntent } from '@/types/evesense';
import { useNativeCapture } from './useNativeCapture';
import { useDialogueDraft } from './useDialogueDraft';
import { CapturePhotoViewer } from '../CapturePhotoViewer';
import { missingCaptureInput } from '../../captureRequirements';
import type { CaptureDraft } from '../../types';
import type { MultimodalDialogueSheetProps } from './types';
import { createChatStyles } from './chat/styles';
import { Chip, IconButton, Wave } from './chat/parts';
import { MicButton } from './chat/MicButton';
import { DraftCard, SendMenuButton, type DraftRow } from './chat/DraftCard';
import { EmptyState, type TileId } from './chat/EmptyState';
import { FieldPanel, MAX_CUSTOM_FIELDS, type EditableField } from './chat/FieldPanel';
import { AttachPanel, type AttachAction } from './chat/AttachPanel';
import { SendPanel } from './chat/SendPanel';
import { OptionsPanel } from './chat/OptionsPanel';
import { HistoryPanel, useSavedCaptures } from './chat/HistoryPanel';
import { PhotoEditor } from './chat/PhotoEditor';

type PanelState = 'attach' | 'send' | 'options' | 'history' | 'editor' | { field: EditableField; index?: number } | null;

const INTENTS: InferredIntent[] = ['auto', 'expense', 'inventory', 'calendar', 'incident'];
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
  onConfirmDispatch,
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
  const [fields, setFields] = useState<CaptureFields>({});
  const [notice, setNotice] = useState('');
  const [sentAt, setSentAt] = useState('');
  const [reminderHandled, setReminderHandled] = useState(false);
  const [stripMetadata, setStripMetadata] = useState(true);
  const imageVersion = useRef(0);
  const previewVersion = imageVersion.current;
  const dictationBase = useRef('');
  const scanNext = useRef(false);
  const captureKey = useRef(newCaptureKey());
  const recordedKey = useRef('');
  const saved = useSavedCaptures();

  const showImage = (image: ImageAttachment | undefined) => {
    setPhotoVisible(false);
    imageVersion.current += 1;
    setAttachmentReady(false);
    setAttachment(image);
    setAttachmentEditor(false);
    setImageError(false);
  };
  const appendText = (text: string) =>
    setInputQuestion([inputQuestion.trim(), text].filter(Boolean).join('\n').slice(0, 4000));
  const scanImage = async (image: ImageAttachment) => {
    try {
      const text = (await recognizeText(image.base64)).trim();
      if (text) appendText(text);
      setNotice(t(text ? 'evesense.chat.photo.scanned' : 'evesense.chat.photo.noText'));
    } catch {
      setNotice(t('evesense.chat.photo.failed'));
    }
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
      // Re-encoding drops the photo's location and camera details.
      editImage(image.base64, {})
        .then(result => accept({ base64: result.base64, mimeType: 'image/jpeg', uri: `data:image/jpeg;base64,${result.base64}` }))
        .catch(() => accept(image));
    },
    text => setInputQuestion([dictationBase.current, text].filter(Boolean).join(' ').slice(0, 4000)),
  );

  const completed = transmissionFeedback.type === 'success';
  const busy = isTransmitting || completed;
  const receipt = useMemo(
    () => (inferredIntent === 'expense' && routingMode !== 'cloud_ai' ? parseReceiptText(note) : undefined),
    [inferredIntent, note, routingMode],
  );
  const draft: CaptureDraft = useMemo(() => {
    const values = Object.fromEntries(Object.entries(fields).filter(([, value]) => value));
    return {
      note,
      conversation: dialogue.conversation,
      files: media.files,
      imageBase64: attachmentReady ? attachment?.base64 : undefined,
      imageMimeType: attachmentReady ? attachment?.mimeType : undefined,
      ...(Object.keys(values).length ? { fields: values as CaptureFields } : null),
    };
  }, [note, dialogue.conversation, attachment, attachmentReady, media.files, fields]);
  const local =
    routingMode === 'edge_local' ||
    (routingMode === 'hybrid_auto' && (!boundConnection || boundConnection.provider === 'device'));
  const missing = missingCaptureInput(selectedTask?.templateId, draft);
  const hasContent = Boolean(note.trim() || attachment || media.files.length);
  const canSend =
    !busy &&
    !closeConfirmation &&
    !photoVisible &&
    editingId === null &&
    deleteMessageId === null &&
    hasContent &&
    !imageError &&
    (!attachment || attachmentReady) &&
    !attachmentEditor &&
    !media.picking &&
    !media.audioBusy &&
    !missing &&
    !(selectedTask?.archive?.enabled && selectedTask.archive.destination === 'drive' && local);
  const canCommitNote = !busy && Boolean(inputQuestion.trim()) && !media.audioBusy && !media.picking;
  const recording = media.phase !== 'idle' && !media.dictating;
  const slash = matchSlashCommands(inputQuestion);
  const cloudConnections = connections.filter(item => item.provider !== 'device');

  useEffect(() => {
    imageVersion.current += 1;
    setAttachmentReady(false);
    if (visible) {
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
      setFields({});
      setNotice('');
      scanNext.current = false;
      captureKey.current = newCaptureKey();
      followLatest.current = true;
      readingEarlier.current = false;
    }
  }, [visible, selectedTask?.id, resetDialogue, initialNote, setInputQuestion]);
  useEffect(() => {
    if (visible) onDraftChange(draft);
  }, [visible, draft, onDraftChange]);
  // Once sent, what was still in the box joins the thread and the box is free again.
  const submitSent = useRef(dialogue.submit);
  submitSent.current = dialogue.submit;
  useEffect(() => {
    if (completed) submitSent.current();
    setSentAt(completed ? new Date().toISOString() : '');
    setReminderHandled(false);
  }, [completed]);
  // Keep the text of what was sent, for "send again" and the history list.
  useEffect(() => {
    if (!completed || recordedKey.current === captureKey.current || !note.trim()) return;
    recordedKey.current = captureKey.current;
    captureDrafts
      .save({ id: captureKey.current, status: 'sent', intent: inferredIntent, note, fields })
      .catch(() => undefined);
  }, [completed, note, inferredIntent, fields]);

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
    resetDialogue();
    setInputQuestion(text);
    media.files.forEach(file => media.remove(file));
    showImage(undefined);
    setFields({});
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
    resetDialogue();
    setInputQuestion(entry.note);
    setFields(entry.fields);
    showImage(entry.image ? { ...entry.image, uri: `data:${entry.image.mimeType};base64,${entry.image.base64}` } : undefined);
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
        inputQuestion.trim() ||
        attachment ||
        media.files.length ||
        imageInput.trim() ||
        media.audioBusy ||
        media.picking,
    );
    if (completed || !hasUnsentContent) {
      onClose();
      return;
    }
    blurInput();
    setPanel(null);
    setCloseConfirmation(true);
  };
  const handleBack = () => {
    if (photoVisible) {
      setPhotoVisible(false);
      return;
    }
    if (panel !== null) {
      setPanel(null);
      return;
    }
    if (closeConfirmation) {
      setCloseConfirmation(false);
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

  const confirm = async () => {
    if (completed) close();
    else if (canSend) await onConfirmDispatch(draft);
  };
  const afterPanel = (run: (value: CaptureDraft) => unknown, value: CaptureDraft = draft) => {
    setPanel(null);
    if (canSend) run(value);
  };
  const masked = (): CaptureDraft => ({
    ...draft,
    note: maskSensitive(draft.note),
    conversation: draft.conversation?.map(message => ({ ...message, text: maskSensitive(message.text) })),
  });

  const archive = selectedTask?.archive;
  const sensitive = maskSensitive(note) !== note;
  const title = archive?.enabled ? selectedTask!.name : inferredIntent === 'auto' ? t('evesense.chat.newTitle') : activeProfileLabel;
  const count = notes.length + (inputQuestion.trim() && editingId === null ? 1 : 0) + (attachment ? 1 : 0) + media.files.length;
  const subtitle = [
    destinationLabel,
    t(`evesense.router.modes.${routingMode}.short`),
    count ? t('evesense.chat.items', { count }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const amount = fields.amount ? formatVnd(Number(fields.amount)) : receipt?.totalAmount ? receipt.formattedAmount : undefined;
  const vendor = fields.vendor || receipt?.vendor;
  const isExpense = inferredIntent === 'expense' || Boolean(fields.amount);
  const audioCount = media.files.filter(file => file.mimeType.startsWith('audio/')).length;
  const attachments = [
    attachment ? t('evesense.chat.photoCount', { count: 1 }) : '',
    audioCount ? t('evesense.chat.audioCount', { count: audioCount }) : '',
    media.files.length - audioCount ? t('evesense.chat.fileCount', { count: media.files.length - audioCount }) : '',
  ]
    .filter(Boolean)
    .join(' · ');
  const showEmpty = !hasContent && !notes.length && !attachmentEditor && transmissionFeedback.type === 'idle';
  const editField = (field: EditableField) => (busy ? undefined : () => openPanel({ field }));
  const rows: DraftRow[] = [
    { id: 'type', label: t('evesense.chat.fields.type'), value: activeProfileLabel, onPress: busy ? undefined : onSelectIntent ? () => openPanel({ field: 'type' }) : () => openPanel('attach') },
    ...(isExpense
      ? [
          { id: 'amount', label: t('evesense.chat.fields.amount'), value: amount ?? t('evesense.chat.add'), onPress: editField('amount') },
          { id: 'vendor', label: t('evesense.chat.fields.vendor'), value: vendor ?? t('evesense.chat.add'), onPress: editField('vendor') },
          { id: 'category', label: t('evesense.chat.fields.category'), value: fields.category ?? t('evesense.chat.add'), onPress: editField('category') },
        ]
      : []),
    ...(fields.location
      ? [{ id: 'location', label: t('evesense.chat.fields.location'), value: fields.location, onPress: busy ? undefined : () => setFields(current => ({ ...current, location: undefined })) }]
      : []),
    ...(fields.custom ?? []).map((item, index) => ({
      id: `custom-${index}`,
      label: item.label,
      value: item.value,
      onPress: busy ? undefined : () => openPanel({ field: 'custom', index }),
    })),
    ...(attachments ? [{ id: 'attachments', label: t('evesense.chat.fields.attachments'), value: attachments }] : []),
  ];

  const menuItem = (testID: string, label: string, Icon: LucideIcon, onPress: () => void, danger = false) => (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled: !canChangeMessages }}
      disabled={!canChangeMessages}
      onPress={onPress}
      style={styles.menuItem}
    >
      <AppText style={[styles.menuText, danger && styles.dangerText]}>{label}</AppText>
      <Icon size={17} color={danger ? styles.danger : styles.icon} />
    </TouchableOpacity>
  );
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
        if (triggerSource === 'push_to_talk') {
          media.toggleRecording();
        } else if (triggerSource === 'manual_fab') {
          media.select('camera');
        } else if (triggerSource === 'quick_chip') {
          inputRef.current?.focus();
        }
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
              {inferredIntent === 'auto' ? <Sparkles size={18} color={styles.accent} /> : <Bot size={18} color={styles.accent} />}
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
            {firstTime ? (
              <AppText style={styles.centerText}>
                {t('evesense.chat.today', { time: new Date(firstTime).toLocaleTimeString(i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' }) })}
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
                    tone="soft"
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
              return (
                <View key={file.id} style={styles.fileRow}>
                  {audio ? (
                    <IconButton
                      styles={styles}
                      icon={media.playingId === file.id ? Square : Play}
                      testID="play-audio"
                      tone="soft"
                      label={t(media.playingId === file.id ? 'evesense.nativeMedia.stopPlayback' : 'evesense.nativeMedia.play')}
                      disabled={busy || media.audioBusy}
                      onPress={() => media.play(file)}
                    />
                  ) : (
                    <FileText size={20} color={styles.accent} />
                  )}
                  <View style={styles.fileName}>
                    {audio ? (
                      <Wave styles={styles} />
                    ) : (
                      <AppText numberOfLines={1} style={styles.strong}>{file.name}</AppText>
                    )}
                    <AppText style={styles.muted}>
                      {Math.ceil(file.byteLength / 1024)} KB
                      {file.durationMs !== undefined ? ` · ${(file.durationMs / 1000).toFixed(1)} s` : ''}
                    </AppText>
                  </View>
                  <IconButton
                    styles={styles}
                    icon={X}
                    testID="remove-file"
                    label={t('evesense.nativeMedia.removeFile', { name: file.name })}
                    disabled={busy || media.audioBusy}
                    onPress={() => media.remove(file)}
                  />
                </View>
              );
            })}

            {notes.map((message, index) => (
              <View key={message.id} style={styles.messageRow}>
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
                      {t(completed ? 'evesense.chatDraft.confirmedContent' : 'evesense.chatDraft.unsent')}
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
                {messageMenu === message.id && (
                  <View style={styles.menu}>
                    {deleteMessageId === message.id ? (
                      <>
                        <AppText accessibilityRole="alert" style={styles.centerText}>
                          {t('evesense.chatDraft.deleteQuestion')}
                        </AppText>
                        <View style={styles.buttonRow}>
                          <AppButton
                            testID="cancel-delete-message"
                            title={t('evesense.chatDraft.keep')}
                            variant="outline"
                            size="sm"
                            onPress={() => {
                              setDeleteMessageId(null);
                              setMessageMenu(null);
                            }}
                          />
                          <AppButton
                            testID="confirm-delete-message"
                            title={t('evesense.chatDraft.delete')}
                            variant="danger"
                            size="sm"
                            disabled={!canChangeMessages}
                            onPress={() => {
                              dialogue.remove(message.id);
                              setDeleteMessageId(null);
                              setMessageMenu(null);
                            }}
                          />
                        </View>
                      </>
                    ) : (
                      <>
                        {menuItem('edit-draft-message', t('evesense.chatDraft.edit'), Pencil, () => {
                          dialogue.edit(message.id);
                          setMessageMenu(null);
                          inputRef.current?.focus();
                        })}
                        {menuItem('copy-draft-message', t('evesense.chat.copy'), Copy, () => {
                          setMessageMenu(null);
                          copy(message.text);
                        })}
                        {menuItem('pin-draft', t('evesense.chat.pinDraft'), Pin, () => {
                          setMessageMenu(null);
                          captureDrafts
                            .save({ id: captureKey.current, status: 'draft', intent: inferredIntent, note, fields, pinned: true })
                            .then(() => setNotice(t('evesense.chat.draftSaved')))
                            .catch(() => undefined);
                        })}
                        {onSelectTemplate &&
                          menuItem('message-to-calendar', t('evesense.chat.toCalendar'), CalendarPlus, () => {
                            setMessageMenu(null);
                            onSelectTemplate('calendar');
                          })}
                        {hasCaptureTools() &&
                          menuItem('message-remind', t('evesense.chat.remindMe'), Bell, () => {
                            setMessageMenu(null);
                            remind(message.text);
                          })}
                        {menuItem('message-split-off', t('evesense.chat.splitOff'), SquarePen, () => {
                          setMessageMenu(null);
                          captureDrafts
                            .save({ id: newCaptureKey(), status: 'draft', intent: 'auto', note: message.text, fields: {} })
                            .then(() => dialogue.remove(message.id))
                            .catch(() => undefined);
                        })}
                        {menuItem('delete-draft-message', t('evesense.chatDraft.delete'), Trash2, () => setDeleteMessageId(message.id), true)}
                      </>
                    )}
                  </View>
                )}
              </View>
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
                <AppButton
                  testID="use-attached-image"
                  title={t('evesense.router.useImage')}
                  variant="tonal"
                  size="sm"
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

            {(hasContent || completed) && !closeConfirmation && (
              <DraftCard
                styles={styles}
                title={t(completed ? 'evesense.chat.sentTitle' : 'evesense.chat.draftTitle')}
                caption={
                  completed && sentAt
                    ? `${destinationLabel} · ${new Date(sentAt).toLocaleTimeString(i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US', { hour: '2-digit', minute: '2-digit' })}`
                    : receipt?.totalAmount
                    ? t('evesense.router.localExtraction')
                    : undefined
                }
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
                  <TouchableOpacity testID="send-masked-hint" accessibilityRole="button" disabled={!canSend} onPress={() => onConfirmDispatch(masked())}>
                    <AppText style={styles.link}>{t('evesense.chat.sensitiveHint')}</AppText>
                  </TouchableOpacity>
                )}
                {archive?.enabled && archive.destination !== 'drive' && !local && onSaveArchive && (
                  <AppButton
                    testID="save-capture-archive"
                    title={t('evesense.archive.saveOnly')}
                    variant="tonal"
                    fullWidth
                    disabled={!canSend}
                    onPress={async () => {
                      if (!canSend) return;
                      blurInput();
                      await onSaveArchive(draft);
                    }}
                  />
                )}
                <View style={styles.buttonRow}>
                  <View style={styles.flex}>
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
                          : 'evesense.router.confirm',
                      )}
                      variant="primary"
                      borderRadius={BorderRadius.pill}
                      leftIcon={completed ? <Check size={16} color={Palette.white} /> : <SendHorizontal size={16} color={Palette.white} />}
                      loading={isTransmitting}
                      disabled={!completed && !canSend}
                      fullWidth
                      onPress={confirm}
                    />
                  </View>
                  {!completed && (
                    <SendMenuButton styles={styles} label={t('evesense.chat.send.title')} disabled={!canSend} onPress={() => openPanel('send')} />
                  )}
                </View>
                {!completed && (
                  <View style={styles.between}>
                    <LockKeyhole size={12} color={styles.icon} />
                    <AppText style={[styles.muted, styles.flex]}>
                      {t(local ? 'evesense.router.localPrivacy' : 'evesense.router.cloudPrivacy')}
                    </AppText>
                  </View>
                )}
              </DraftCard>
            )}

            {transmissionFeedback.type !== 'idle' && (
              <View accessibilityLiveRegion="polite" style={[styles.reply, transmissionFeedback.type === 'error' && styles.replyError]}>
                <AppText selectable style={styles.replyText}>{transmissionFeedback.message}</AppText>
              </View>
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
                      remind(t('evesense.chat.splitReminder.title', { amount }));
                    }}
                  />
                  <Chip styles={styles} testID="split-reminder-no" label={t('evesense.chat.splitReminder.no')} onPress={() => setReminderHandled(true)} />
                </View>
              </View>
            )}
            {completed && (
              <View style={styles.wrapRow}>
                <Chip styles={styles} testID="reply-speak" icon={Volume2} label={t('evesense.chat.listen')}
                  onPress={() => {
                    const voice = useAppStore.getState().voiceSettings;
                    speak(transmissionFeedback.message, voice.aiVoice, voice.speechRate, i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US');
                  }} />
                <Chip styles={styles} testID="reply-copy" icon={Copy} label={t('evesense.chat.copy')} onPress={() => copy(transmissionFeedback.message)} />
                {onOpenActivity && <Chip styles={styles} testID="reply-activity" icon={History} label={t('evesense.chat.openActivity')} onPress={onOpenActivity} />}
                {onNewCapture && <Chip styles={styles} testID="new-capture" icon={Plus} label={t('evesense.chat.newCapture')} onPress={() => startNew()} />}
              </View>
            )}
          </ScrollView>

          <View style={styles.dock}>
            {notice ? <AppText accessibilityLiveRegion="polite" style={styles.notice}>{notice}</AppText> : null}
            {media.error ? (
              <AppText accessibilityRole="alert" testID="capture-error" style={styles.error}>{media.error}</AppText>
            ) : null}
            {(media.audioBusy || media.picking) && (
              <AppText accessibilityLiveRegion="polite" testID="capture-status" style={styles.notice}>
                {media.picking
                  ? t('evesense.nativeMedia.loading')
                  : media.dictating
                  ? t('evesense.nativeMedia.listening')
                  : media.phase === 'recording'
                  ? t('evesense.nativeMedia.recording', { seconds: (media.durationMs / 1000).toFixed(1) })
                  : t('evesense.nativeMedia.preparing')}
              </AppText>
            )}
            {recording && <AppText style={styles.notice}>{t('evesense.chat.holdHint')}</AppText>}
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
            {slash.length > 0 && onSelectTemplate && (
              <View style={styles.sendBar}>
                <View style={[styles.wrapRow, styles.flex]}>
                  {slash.map(item => (
                    <Chip
                      key={item.command}
                      testID={`slash-${item.templateId}`}
                      styles={styles}
                      label={`${item.command} · ${t(`evesense.templates.${item.templateId}.title`)}`}
                      onPress={() => applyTemplate(item.templateId)}
                    />
                  ))}
                </View>
              </View>
            )}
            {!closeConfirmation && !completed && (
              <ScrollView
                horizontal
                keyboardShouldPersistTaps="handled"
                showsHorizontalScrollIndicator={false}
                style={styles.chipRail}
                contentContainerStyle={styles.chipRow}
              >
                {!hasContent
                  ? onSelectIntent &&
                    INTENTS.map(intent => (
                      <Chip
                        key={intent}
                        testID={`chat-intent-${intent}`}
                        styles={styles}
                        label={t(intent === 'auto' ? 'evesense.router.auto' : `evesense.router.intents.${intent}`)}
                        selected={inferredIntent === intent}
                        onPress={() => onSelectIntent(intent)}
                      />
                    ))
                  : (
                    <>
                      {hasCaptureTools() && <Chip styles={styles} testID="pill-remind" icon={Bell} label={t('evesense.chat.remind')} onPress={() => remind(note || title)} />}
                      <Chip styles={styles} testID="pill-split" icon={Split} label={t('evesense.chat.fields.split')} onPress={() => openPanel({ field: 'split' })} />
                      {onToggleArchive && (
                        <Chip styles={styles} testID="pill-archive" icon={Archive} selected={Boolean(archive?.enabled)} label={t('evesense.chat.keepArchive')} onPress={() => onToggleArchive(!archive?.enabled)} />
                      )}
                      {hasCaptureTools() && <Chip styles={styles} testID="pill-location" icon={MapPin} label={t('evesense.chat.location')} onPress={addLocation} />}
                      <Chip
                        styles={styles}
                        testID="pill-field"
                        icon={ListPlus}
                        label={t('evesense.chat.addField')}
                        disabled={(fields.custom?.length ?? 0) >= MAX_CUSTOM_FIELDS}
                        onPress={() => openPanel({ field: 'custom' })}
                      />
                    </>
                  )}
              </ScrollView>
            )}

            {closeConfirmation ? (
              <View style={styles.sendBar} testID="discard-draft-notice">
                <View style={[styles.draftCard, styles.flex]}>
                  <AppText style={styles.strong} accessibilityRole="alert" accessibilityLiveRegion="polite">
                    {t('evesense.chatDraft.discardTitle')}
                  </AppText>
                  <AppText style={styles.muted}>
                    {t(media.audioBusy ? 'evesense.chatDraft.discardWhileRecording' : 'evesense.chatDraft.discardDescription')}
                  </AppText>
                  <View style={styles.buttonRow}>
                    <AppButton testID="keep-capture-draft" title={t('evesense.chatDraft.keepEditing')} variant="outline" size="sm" disabled={isTransmitting} onPress={() => setCloseConfirmation(false)} />
                    <AppButton
                      testID="save-capture-draft"
                      title={t('evesense.chat.saveDraft')}
                      variant="tonal"
                      size="sm"
                      disabled={isTransmitting || !(note.trim() || attachment)}
                      onPress={() => {
                        saveDraft().then(onClose).catch(() => setNotice(t('evesense.storageError')));
                      }}
                    />
                    <AppButton
                      testID="discard-capture-draft"
                      title={t('evesense.chatDraft.discard')}
                      variant="danger"
                      size="sm"
                      disabled={isTransmitting}
                      onPress={() => {
                        if (!isTransmitting) onClose();
                      }}
                    />
                  </View>
                </View>
              </View>
            ) : null}

            <View style={[styles.composer, recording && styles.recordBar]}>
              {recording ? (
                <View style={styles.recordWave}>
                  <View style={styles.recordDot} />
                  <AppText style={styles.recordText}>{`${(media.durationMs / 1000).toFixed(0)} s`}</AppText>
                  <Wave styles={styles} />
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
                placeholder={t(completed ? 'evesense.chat.nextPlaceholder' : 'evesense.router.notePlaceholder')}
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
                  tone="solid"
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
                  onLongPress={() => media.toggleRecording()}
                  onHoldRelease={() => media.releaseRecording(true)}
                  onHoldCancel={() => media.releaseRecording(false)}
                />
              )}
              {recording && inputQuestion.trim() ? (
                <IconButton styles={styles} icon={AudioLines} testID="record-stop" tone="solid" label={t('evesense.nativeMedia.stopRecording')} onPress={() => media.toggleRecording()} />
              ) : null}
            </View>
          </View>

          {panel === 'attach' && (
            <AttachPanel
              styles={styles}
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
            />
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
          {panel && typeof panel === 'object' && (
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
                  : fields.amount ?? String(parseAmountDigits(amount ?? '') ?? '')
              }
              frequent={frequentAmounts(saved, fields.amount)}
              category={fields.category}
              onCategory={label => setFields(current => ({ ...current, category: label }))}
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
                setFields(current => ({ ...current, [key]: key === 'amount' ? String(parseAmountDigits(value) ?? '') : value }));
                setPanel(null);
              }}
              onSplit={line => {
                appendText(line);
                setPanel(null);
              }}
              onClose={() => setPanel(null)}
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
