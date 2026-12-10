import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Image,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  ArrowUp,
  Bot,
  SendHorizontal,
  X,
  CornerDownRight,
  Sparkles,
  Paperclip,
  Image as ImageIcon,
  LockKeyhole,
  Check,
  ArrowUpRight,
  Info,
  Camera,
  FileText,
  Play,
  Square,
  AudioLines,
  Ellipsis,
  Maximize2,
  Pencil,
  Trash2,
} from 'lucide-react-native';
import { GradientSurface, tint } from '@/screens/EveSenseShared';
import { AppText, AppButton, AppScrollView } from '@/components';
import { useThemeMode } from '@/hooks';
import { BorderRadius, Palette } from '@/constants';
import { readableAccentColor } from '@/utils/colorContrast';
import { parseReceiptText } from '@/services/ai';
import { parseImageDataUri } from '@/services/evesense/media';
import type { ImageAttachment } from '@/services/evesense/media';
import { createStyles } from './styles';
import { useNativeCapture } from './useNativeCapture';
import { useDialogueDraft } from './useDialogueDraft';
import { CapturePhotoViewer } from '../CapturePhotoViewer';
import { missingCaptureInput } from '../../captureRequirements';
import type { MultimodalDialogueSheetProps } from './types';

export const MultimodalDialogueSheet: React.FC<
  MultimodalDialogueSheetProps
> = ({
  visible,
  onClose,
  selectedTask,
  initialNote,
  activeProfileLabel,
  activeProfileColor,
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
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const insets = useSafeAreaInsets();
  const accentColor = readableAccentColor(theme);
  const styles = useMemo(
    () => createStyles(theme, isDark, activeProfileColor, insets),
    [theme, isDark, activeProfileColor, insets],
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
  const imageVersion = useRef(0);
  const previewVersion = imageVersion.current;
  const [attachmentMenu, setAttachmentMenu] = useState(false);
  const dictationBase = useRef('');
  const media = useNativeCapture(
    visible,
    selectedTask?.id,
    routingMode === 'edge_local',
    image => {
      setPhotoVisible(false);
      imageVersion.current += 1;
      setAttachmentReady(false);
      setAttachment(image);
      setAttachmentEditor(false);
      setImageError(false);
    },
    text =>
      setInputQuestion(
        [dictationBase.current, text].filter(Boolean).join(' ').slice(0, 4000),
      ),
  );
  const [detailsVisible, setDetailsVisible] = useState(false);
  const completed = transmissionFeedback.type === 'success';
  const busy = isTransmitting || completed;
  const draft = useMemo(
    () => ({
      note,
      conversation: dialogue.conversation,
      files: media.files,
      imageBase64: attachmentReady ? attachment?.base64 : undefined,
      imageMimeType: attachmentReady ? attachment?.mimeType : undefined,
    }),
    [note, dialogue.conversation, attachment, attachmentReady, media.files],
  );
  const receipt = useMemo(
    () =>
      inferredIntent === 'expense' && routingMode !== 'cloud_ai'
        ? parseReceiptText(note)
        : undefined,
    [inferredIntent, note, routingMode],
  );
  const local =
    routingMode === 'edge_local' ||
    (routingMode === 'hybrid_auto' && (!boundConnection || boundConnection.provider === 'device'));
  const canSend =
    !busy &&
    !closeConfirmation &&
    !photoVisible &&
    editingId === null &&
    deleteMessageId === null &&
    Boolean(note.trim() || attachment || media.files.length) &&
    !imageError &&
    (!attachment || attachmentReady) &&
    !attachmentEditor &&
    !media.picking &&
    !media.audioBusy &&
    !missingCaptureInput(selectedTask?.templateId, draft) &&
    !(selectedTask?.archive?.enabled && selectedTask.archive.destination === 'drive' && local);
  const canCommitNote =
    !busy &&
    Boolean(inputQuestion.trim()) &&
    !media.audioBusy &&
    !media.picking;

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
      setAttachmentMenu(false);
      setDetailsVisible(false);
      followLatest.current = true;
      readingEarlier.current = false;
    }
  }, [visible, selectedTask?.id, resetDialogue, initialNote, setInputQuestion]);
  useEffect(() => {
    if (visible) onDraftChange(draft);
  }, [visible, draft, onDraftChange]);

  const sendQuestion = () => {
    if (!canCommitNote) return;
    followLatest.current = true;
    readingEarlier.current = false;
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
    inputRef.current?.blur();
    Keyboard.dismiss();
    setCloseConfirmation(true);
  };
  const handleBack = () => {
    if (photoVisible) {
      setPhotoVisible(false);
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
  const canChangeMessages =
    !busy && !media.audioBusy && !media.picking && editingId === null;
  const openMessageMenu = (id: string) => {
    if (!canChangeMessages) return;
    inputRef.current?.blur();
    Keyboard.dismiss();
    readingEarlier.current = true;
    followLatest.current = false;
    setMessageMenu(current => (current === id ? null : id));
    setDeleteMessageId(null);
  };
  const quickReplies = [
    'expense',
    'inventory',
    'calendar',
    'incident',
  ] as const;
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
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={handleBack}>
          <View style={styles.backdropTouch} />
        </TouchableWithoutFeedback>
        <View style={styles.modalCard}>
          <View
            style={[
              styles.dialogueContent,
              photoVisible && styles.hiddenDialogue,
            ]}
            collapsable={false}
            importantForAccessibility={
              photoVisible ? 'no-hide-descendants' : 'auto'
            }
            accessibilityElementsHidden={photoVisible}
            pointerEvents={photoVisible ? 'none' : 'auto'}
          >
            <View style={styles.grabber} />
            <View style={styles.modalHeader}>
              <View style={styles.headerLeft}>
                <View style={styles.headerIconBadge}>
                  <GradientSurface
                    colors={[tint(theme.primary, 0.15), theme.primary, tint(theme.primary, -0.3)]}
                    glows={[{ x: 90, y: 0, radius: 60, color: '#FFFFFF', opacity: 0.35 }]}
                  />
                  <Sparkles size={18} color={Palette.white} />
                </View>
                <View style={styles.headerTitleCol}>
                  <AppText style={styles.modalTitle} numberOfLines={1}>
                    {selectedTask?.archive ? selectedTask.name : 'EveSense Copilot'}
                  </AppText>
                  {/* One quiet meta line: destination · routing mode · intent */}
                  <View style={styles.metaRow}>
                    <AppText style={styles.metaText} numberOfLines={1}>
                      {destinationLabel}
                    </AppText>
                    <AppText style={styles.metaDot}>·</AppText>
                    <AppText style={styles.metaText} numberOfLines={1}>
                      {t(`evesense.router.modes.${routingMode}.short`)}
                    </AppText>
                    <AppText style={styles.metaDot}>·</AppText>
                    {inferredIntent === 'auto' ? (
                      <Bot size={12} color={accentColor} />
                    ) : (
                      <Check size={12} color={accentColor} />
                    )}
                    <AppText
                      testID="detected-intent"
                      accessibilityLiveRegion="polite"
                      style={styles.metaIntent}
                      numberOfLines={1}
                    >
                      {activeProfileLabel}
                    </AppText>
                  </View>
                </View>
              </View>
              <TouchableOpacity
                testID="chat-routing-details"
                accessibilityRole="button"
                accessibilityLabel={t('evesense.router.chatDetails')}
                accessibilityState={{ expanded: detailsVisible }}
                style={[styles.headerIconBtn, detailsVisible && styles.headerIconBtnActive]}
                onPress={() => {
                  readingEarlier.current = true;
                  followLatest.current = false;
                  setDetailsVisible(value => !value);
                  chatRef.current?.scrollTo({ y: 0, animated: false });
                }}
              >
                <Info
                  size={18}
                  color={detailsVisible ? accentColor : theme.textSecondary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityLabel={t('evesense.router.close')}
                accessibilityRole="button"
                disabled={isTransmitting}
                onPress={close}
                style={styles.headerIconBtn}
              >
                <X size={18} color={theme.textSecondary} />
              </TouchableOpacity>
            </View>
            <AppScrollView
              ref={chatRef}
              style={styles.modalBody}
              contentContainerStyle={styles.modalBodyContent}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              scrollEventThrottle={100}
              onScrollBeginDrag={() => {
                readingEarlier.current = true;
              }}
              onScroll={({ nativeEvent }) => {
                if (readingEarlier.current)
                  followLatest.current =
                    nativeEvent.contentSize.height -
                      nativeEvent.layoutMeasurement.height -
                      nativeEvent.contentOffset.y <
                    48;
              }}
              onContentSizeChange={() => {
                if (followLatest.current)
                  chatRef.current?.scrollToEnd({ animated: false });
              }}
            >
              {detailsVisible && (
                <View style={styles.routingSummary}>
                  <AppText style={styles.modalSubtitle}>{t('evesense.nativeMedia.voiceHint')}</AppText>
                  <View style={styles.routingLabel}>
                    <Sparkles size={14} color={accentColor} />
                    <AppText style={styles.routingLabelText}>
                      {t(`evesense.router.modes.${routingMode}.short`)}
                    </AppText>
                    {inferredIntent !== 'auto' && (
                      <Check size={14} color={theme.successText} />
                    )}
                  </View>
                  <AppText
                    accessibilityLiveRegion="polite"
                    style={styles.intentTitle}
                  >
                    {activeProfileLabel}
                  </AppText>
                  <AppText style={styles.assistantText}>
                    {t(
                      local
                        ? 'evesense.router.dialogueLocal'
                        : inferredIntent === 'auto'
                        ? 'evesense.router.dialogueAuto'
                        : 'evesense.router.dialogueDetected',
                    )}
                  </AppText>
                  {notes.length > 0 && (
                    <AppText style={styles.assistantText}>
                      {t('evesense.router.reviewDescription')}
                    </AppText>
                  )}
                </View>
              )}
              <View
                style={[
                  styles.assistantBubble,
                  notes.length === 0 &&
                    !receipt?.totalAmount &&
                    !attachmentEditor &&
                    transmissionFeedback.type === 'idle' &&
                    styles.emptyWelcome,
                  notes.length > 0 && styles.hiddenDialogue,
                ]}
              >
                {notes.length === 0 && (
                  <View style={styles.assistantHeader}>
                    <View style={styles.assistantAvatar}>
                      <GradientSurface
                        colors={[tint(theme.primary, 0.15), theme.primary, tint(theme.primary, -0.3)]}
                        glows={[{ x: 85, y: 5, radius: 60, color: '#FFFFFF', opacity: 0.35 }]}
                      />
                      <Bot size={28} color={Palette.white} />
                    </View>
                    <AppText style={styles.assistantName}>
                      {t('evesense.router.reviewTitle')}
                    </AppText>
                  </View>
                )}
                {notes.length === 0 && (
                  <AppText style={[styles.assistantText, styles.emptyText]}>
                    {t('evesense.router.reviewDescription')}
                  </AppText>
                )}
                {notes.length === 0 && (
                <AppScrollView
                  horizontal
                  indicatorVisible={false}
                  removeClippedSubviews={false}
                  showsHorizontalScrollIndicator={false}
                  style={styles.quickRepliesScroll}
                  contentContainerStyle={styles.quickRepliesContent}
                >
                  {quickReplies.map(intent => (
                    <TouchableOpacity
                      key={intent}
                      accessibilityRole="button"
                      disabled={busy}
                      style={styles.replyChip}
                      onPress={() =>
                        setInputQuestion(
                          t(`evesense.router.examples.${intent}`),
                        )
                      }
                    >
                      <CornerDownRight size={12} color={accentColor} />
                      <AppText style={styles.replyChipText}>
                        {t(`evesense.router.intents.${intent}`)}
                      </AppText>
                    </TouchableOpacity>
                  ))}
                </AppScrollView>
                )}
              </View>
              {notes.map((message, index) => (
                <View key={message.id} style={styles.messageRow}>
                  <TouchableOpacity
                    activeOpacity={1}
                    accessible={false}
                    onLongPress={() => openMessageMenu(message.id)}
                    style={[
                      styles.userBubble,
                      messageMenu === message.id && styles.selectedBubble,
                    ]}
                  >
                    <AppText selectable style={styles.userBubbleText}>
                      {message.text}
                    </AppText>
                  </TouchableOpacity>
                  <View style={styles.messageFooter}>
                      {/* Status only under the latest message, like messaging apps. */}
                      {index === notes.length - 1 && (
                        <AppText style={styles.messageCaption}>
                          {t(
                            completed
                              ? 'evesense.chatDraft.confirmedContent'
                              : 'evesense.chatDraft.unsent',
                          )}
                        </AppText>
                      )}
                      <TouchableOpacity
                        testID={`message-menu-${message.id}`}
                        accessibilityRole="button"
                        accessibilityLabel={t(
                          'evesense.chatDraft.messageActions',
                          { text: message.text.slice(0, 80) },
                        )}
                        accessibilityState={{
                          expanded: messageMenu === message.id,
                          disabled: !canChangeMessages,
                        }}
                        disabled={!canChangeMessages}
                        style={styles.messageMenuButton}
                        onPress={() => openMessageMenu(message.id)}
                      >
                        <Ellipsis size={16} color={theme.textSecondary} />
                      </TouchableOpacity>
                  </View>
                  {messageMenu === message.id && (
                    <View style={styles.messageActions}>
                      {deleteMessageId === message.id ? (
                        <>
                          <AppText
                            accessibilityRole="alert"
                            style={styles.assistantText}
                          >
                            {t('evesense.chatDraft.deleteQuestion')}
                          </AppText>
                          <View style={styles.messageActionButtons}>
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
                        <View style={styles.messageActionButtons}>
                          <AppButton
                            testID="edit-draft-message"
                            title={t('evesense.chatDraft.edit')}
                            variant="tonal"
                            size="sm"
                            leftIcon={<Pencil size={15} color={accentColor} />}
                            disabled={!canChangeMessages}
                            onPress={() => {
                              dialogue.edit(message.id);
                              setMessageMenu(null);
                              inputRef.current?.focus();
                            }}
                          />
                          <AppButton
                            testID="delete-draft-message"
                            title={t('evesense.chatDraft.delete')}
                            variant="outline"
                            size="sm"
                            leftIcon={
                              <Trash2 size={15} color={theme.errorText} />
                            }
                            textStyle={styles.errorText}
                            disabled={!canChangeMessages}
                            onPress={() => setDeleteMessageId(message.id)}
                          />
                        </View>
                      )}
                    </View>
                  )}
                </View>
              ))}
              {receipt?.totalAmount && (
                <View style={styles.structuredCard}>
                  <AppText style={styles.dataLabel}>
                    {t('evesense.router.localExtraction')}
                  </AppText>
                  <AppText style={styles.dataValueAmount}>
                    {receipt.formattedAmount}
                  </AppText>
                  {receipt.vendor && (
                    <AppText style={styles.assistantText}>
                      {receipt.vendor}
                    </AppText>
                  )}
                </View>
              )}
              {attachment && (
                <View style={styles.photoCard}>
                  <TouchableOpacity
                    testID="open-photo-viewer"
                    accessibilityRole="button"
                    accessibilityLabel={t('evesense.photoViewer.open')}
                    disabled={
                      !attachmentReady ||
                      imageError ||
                      isTransmitting ||
                      media.audioBusy ||
                      media.picking
                    }
                    style={styles.photoButton}
                    onPress={() => {
                      inputRef.current?.blur();
                      Keyboard.dismiss();
                      setPhotoVisible(true);
                    }}
                  >
                    <Image
                      key={previewVersion}
                      source={{ uri: attachment.uri }}
                      style={styles.imagePreview}
                      accessibilityLabel={t(
                        'evesense.router.attachmentPreview',
                      )}
                      onLoad={() => {
                        if (previewVersion === imageVersion.current)
                          setAttachmentReady(true);
                      }}
                      onError={() => {
                        if (previewVersion !== imageVersion.current) return;
                        setAttachmentReady(false);
                        setImageError(true);
                      }}
                    />
                    <View pointerEvents="none" style={styles.photoOpenLabel}>
                      <Maximize2 size={14} color={Palette.white} />
                      <AppText style={styles.photoOpenText}>
                        {t('evesense.photoViewer.open')}
                      </AppText>
                    </View>
                  </TouchableOpacity>
                  <View style={styles.attachmentPreviewRow}>
                    <View style={styles.headerTitleCol}>
                      <AppText style={styles.attachmentPreviewText}>
                        {t(
                          imageError
                            ? 'evesense.router.imageUnreadable'
                            : attachmentReady
                            ? 'evesense.router.imageAttached'
                            : 'evesense.router.imageChecking',
                        )}
                      </AppText>
                      <AppText style={styles.modalSubtitle}>
                        {attachment.mimeType === 'image/png' ? 'PNG' : 'JPEG'} ·{' '}
                        {Math.ceil((attachment.base64.length * 3) / 4 / 1024)}{' '}
                        KB
                      </AppText>
                    </View>
                    <TouchableOpacity
                      testID="remove-attachment"
                      accessibilityLabel={t('evesense.router.removeAttachment')}
                      accessibilityRole="button"
                      disabled={busy}
                      style={styles.closeBtn}
                      onPress={() => {
                        imageVersion.current += 1;
                        setAttachmentReady(false);
                        setAttachment(undefined);
                        setImageInput('');
                        setImageError(false);
                      }}
                    >
                      <X size={16} color={theme.textSecondary} />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              {media.files.map(file => (
                <View key={file.id} style={styles.attachmentPreviewRow}>
                  {file.mimeType.startsWith('audio/') ? (
                    <AudioLines size={20} color={accentColor} />
                  ) : (
                    <FileText size={20} color={accentColor} />
                  )}
                  <View style={styles.headerTitleCol}>
                    <AppText
                      numberOfLines={2}
                      style={styles.attachmentPreviewText}
                    >
                      {file.name}
                    </AppText>
                    <AppText style={styles.modalSubtitle}>
                      {Math.ceil(file.byteLength / 1024)} KB
                      {file.durationMs !== undefined
                        ? ` · ${(file.durationMs / 1000).toFixed(1)} s`
                        : ''}
                    </AppText>
                  </View>
                  {file.mimeType.startsWith('audio/') && (
                    <TouchableOpacity
                      testID="play-audio"
                      accessibilityRole="button"
                      accessibilityLabel={t(
                        media.playingId === file.id
                          ? 'evesense.nativeMedia.stopPlayback'
                          : 'evesense.nativeMedia.play',
                      )}
                      disabled={busy || media.audioBusy}
                      style={styles.closeBtn}
                      onPress={() => {
                        media.play(file);
                      }}
                    >
                      {media.playingId === file.id ? (
                        <Square size={16} color={accentColor} />
                      ) : (
                        <Play size={16} color={accentColor} />
                      )}
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    testID="remove-file"
                    accessibilityRole="button"
                    accessibilityLabel={t('evesense.nativeMedia.removeFile', {
                      name: file.name,
                    })}
                    disabled={busy || media.audioBusy}
                    style={styles.closeBtn}
                    onPress={() => {
                      media.remove(file);
                    }}
                  >
                    <X size={16} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>
              ))}
              {imageError && !attachmentEditor && (
                <AppText accessibilityRole="alert" style={styles.errorText}>
                  {t('evesense.router.imageError')}
                </AppText>
              )}
              {attachmentEditor && (
                <View style={styles.structuredCard}>
                  <View style={styles.assistantHeader}>
                    <ImageIcon size={16} color={accentColor} />
                    <AppText style={styles.assistantName}>
                      {t('evesense.router.attachTitle')}
                    </AppText>
                  </View>
                  <AppText style={styles.assistantText}>
                    {t('evesense.router.attachDescription')}
                  </AppText>
                  <TextInput
                    testID="attachment-data-uri"
                    accessibilityLabel={t('evesense.router.attachTitle')}
                    value={imageInput}
                    onChangeText={value => {
                      setImageInput(value);
                      setImageError(false);
                    }}
                    placeholder="data:image/jpeg;base64,…"
                    placeholderTextColor={theme.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    multiline
                    style={styles.imageInput}
                    editable={!busy}
                  />
                  {imageError && (
                    <AppText accessibilityRole="alert" style={styles.errorText}>
                      {t('evesense.router.imageError')}
                    </AppText>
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
                      imageVersion.current += 1;
                      setAttachmentReady(false);
                      setAttachment(parsed);
                      setImageError(false);
                      setAttachmentEditor(false);
                    }}
                  />
                </View>
              )}
              {transmissionFeedback.type !== 'idle' && (
                <View
                  accessibilityLiveRegion="polite"
                  style={[
                    styles.feedbackAlert,
                    completed ? styles.feedbackSuccess : styles.feedbackError,
                  ]}
                >
                  <AppText
                    selectable
                    style={[
                      styles.feedbackText,
                      completed ? styles.successText : styles.errorText,
                    ]}
                  >
                    {transmissionFeedback.message}
                  </AppText>
                </View>
              )}
              {selectedTask?.archive?.enabled && (
                <AppText testID="capture-archive-target" style={styles.archiveInfo}>
                  {t('evesense.archive.captureTarget', { destination: t(`evesense.archive.destinations.${selectedTask.archive.destination}`) })}
                </AppText>
              )}
              {selectedTask?.archive?.enabled && local && selectedTask.archive.destination !== 'local' && (
                <AppText style={styles.archiveInfo}>
                  {t(selectedTask.archive.destination === 'drive' ? 'evesense.archive.errors.archiveCloudUnavailable' : 'evesense.archive.edgePending')}
                </AppText>
              )}
              {selectedTask?.archive?.enabled && selectedTask.archive.destination !== 'drive' && !local && onSaveArchive && (
                <AppButton testID="save-capture-archive" title={t('evesense.archive.saveOnly')}
                  variant="tonal" fullWidth disabled={!canSend} style={styles.archiveSaveButton}
                  onPress={async () => {
                    if (!canSend) return;
                    inputRef.current?.blur(); Keyboard.dismiss();
                    await onSaveArchive(draft);
                  }} />
              )}
            </AppScrollView>
            <View style={styles.interactionSection}>
              {editingId !== null && (
                <View style={styles.editingBanner}>
                  <Pencil size={15} color={accentColor} />
                  <AppText style={styles.editingText}>
                    {t('evesense.chatDraft.editing')}
                  </AppText>
                  <AppButton
                    testID="cancel-edit-message"
                    variant="ghost"
                    size="sm"
                    style={styles.messageMenuButton}
                    accessibilityLabel={t('evesense.chatDraft.cancelEdit')}
                    leftIcon={<X size={18} color={theme.textSecondary} />}
                    disabled={media.audioBusy || media.picking}
                    onPress={dialogue.cancelEdit}
                  />
                </View>
              )}
              {attachmentMenu && (
                <View style={styles.mediaPanel}>
                  <View style={styles.mediaToolbar}>
                    <AppButton
                      testID="pick-camera"
                      title={t('evesense.nativeMedia.camera')}
                      size="sm"
                      variant="tonal"
                      leftIcon={<Camera size={16} color={accentColor} />}
                      disabled={busy || media.picking || media.audioBusy}
                      onPress={() => {
                        setAttachmentMenu(false);
                        media.select('camera');
                      }}
                    />
                    <AppButton
                      testID="pick-photos"
                      title={t('evesense.nativeMedia.photos')}
                      size="sm"
                      variant="tonal"
                      leftIcon={<ImageIcon size={16} color={accentColor} />}
                      disabled={busy || media.picking || media.audioBusy}
                      onPress={() => {
                        setAttachmentMenu(false);
                        media.select('photos');
                      }}
                    />
                    <AppButton
                      testID="pick-document"
                      title={t('evesense.nativeMedia.document')}
                      size="sm"
                      variant="tonal"
                      leftIcon={<FileText size={16} color={accentColor} />}
                      disabled={busy || media.picking || media.audioBusy}
                      onPress={() => {
                        setAttachmentMenu(false);
                        media.select('document');
                      }}
                    />
                    <AppButton
                      testID="advanced-attachment"
                      title={t('evesense.nativeMedia.advanced')}
                      size="sm"
                      variant="outline"
                      disabled={busy || media.picking || media.audioBusy}
                      onPress={() => {
                        setAttachmentMenu(false);
                        setAttachmentEditor(value => !value);
                      }}
                    />
                  </View>
                  <AppText style={styles.modalSubtitle}>
                    {t('evesense.nativeMedia.fileLimit')}
                  </AppText>
                </View>
              )}
              {media.error ? (
                <AppText
                  accessibilityRole="alert"
                  testID="capture-error"
                  style={styles.errorText}
                >
                  {media.error}
                </AppText>
              ) : null}
              {(media.audioBusy || media.picking) && (
                <AppText
                  accessibilityLiveRegion="polite"
                  testID="capture-status"
                  style={styles.modalSubtitle}
                >
                  {media.picking
                    ? t('evesense.nativeMedia.loading')
                    : media.dictating
                    ? t('evesense.nativeMedia.listening')
                    : media.phase === 'recording'
                    ? t('evesense.nativeMedia.recording', {
                        seconds: (media.durationMs / 1000).toFixed(1),
                      })
                    : t('evesense.nativeMedia.preparing')}
                </AppText>
              )}
              <View style={styles.composer}>
                <TouchableOpacity
                  testID="attach-image"
                  accessibilityLabel={t('evesense.router.attachTitle')}
                  accessibilityRole="button"
                  disabled={busy || media.picking || media.audioBusy}
                  style={[
                    styles.attachmentButton,
                    attachment && styles.attachmentButtonActive,
                  ]}
                  onPress={() => {
                    followLatest.current = true;
                    readingEarlier.current = false;
                    setAttachmentMenu(value => !value);
                    setImageError(false);
                  }}
                >
                  <Paperclip size={20} color={accentColor} />
                </TouchableOpacity>
                <TextInput
                  ref={inputRef}
                  testID="capture-note"
                  accessibilityLabel={t('evesense.router.noteLabel')}
                  style={styles.textInput}
                  value={inputQuestion}
                  onChangeText={setInputQuestion}
                  placeholder={t('evesense.router.notePlaceholder')}
                  placeholderTextColor={theme.textSecondary}
                  editable={!busy && !media.dictating}
                  multiline
                  maxLength={4000}
                />
                <View style={styles.composerTools}>
                    <TouchableOpacity
                      testID="record-audio"
                      accessibilityLabel={t(
                        media.phase === 'recording'
                          ? 'evesense.nativeMedia.stopRecording'
                          : 'evesense.nativeMedia.record',
                      )}
                      accessibilityRole="button"
                      disabled={
                        busy ||
                        media.picking ||
                        media.dictating ||
                        media.phase === 'starting' ||
                        media.phase === 'stopping'
                      }
                      style={[
                        styles.micButton,
                        media.phase === 'recording' &&
                          styles.attachmentButtonActive,
                      ]}
                      onPress={() => {
                        media.toggleRecording();
                      }}
                    >
                      {media.phase === 'recording' ? (
                        <Square size={18} color={theme.errorText} />
                      ) : (
                        <Mic size={20} color={accentColor} />
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      testID="dictate-speech"
                      accessibilityLabel={t(
                        media.dictating
                          ? 'evesense.nativeMedia.stopDictation'
                          : 'evesense.nativeMedia.dictate',
                      )}
                      accessibilityRole="button"
                      disabled={busy || media.picking || media.phase !== 'idle'}
                      style={[
                        styles.micButton,
                        media.dictating && styles.attachmentButtonActive,
                      ]}
                      onPress={() => {
                        if (!media.dictating)
                          dictationBase.current = inputQuestion.trim();
                        media.toggleDictation();
                      }}
                    >
                      <AudioLines size={20} color={accentColor} />
                    </TouchableOpacity>
                </View>
                <TouchableOpacity
                  testID="chat-add-note"
                  accessibilityLabel={t(
                    editingId !== null
                      ? 'evesense.chatDraft.saveEdit'
                      : 'evesense.router.addNote',
                  )}
                  accessibilityRole="button"
                  disabled={!canCommitNote}
                  accessibilityState={{
                    disabled: !canCommitNote,
                  }}
                  style={[
                    styles.miniSendInsideInput,
                    !canCommitNote && styles.disabledControl,
                  ]}
                  onPress={sendQuestion}
                >
                  {editingId !== null ? (
                    <Check size={17} color={Palette.white} />
                  ) : (
                    <ArrowUp size={17} color={Palette.white} />
                  )}
                </TouchableOpacity>
              </View>
              <View style={styles.privacyRow}>
                <LockKeyhole size={12} color={theme.textSecondary} />
                <AppText style={styles.privacyText}>
                  {t(
                    local
                      ? 'evesense.router.localPrivacy'
                      : 'evesense.router.cloudPrivacy',
                  )}
                </AppText>
                <ArrowUpRight size={12} color={theme.textSecondary} />
              </View>
              {missingCaptureInput(selectedTask?.templateId, draft) && (
                <AppText style={styles.archiveInfo}>
                  {t(`evesense.archive.required.${missingCaptureInput(selectedTask?.templateId, draft)}`)}
                </AppText>
              )}
            </View>
            {closeConfirmation && (
              <View style={styles.discardNotice} testID="discard-draft-notice">
                <AppText
                  style={styles.discardTitle}
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                >
                  {t('evesense.chatDraft.discardTitle')}
                </AppText>
                <AppText style={styles.discardDescription}>
                  {t(
                    media.audioBusy
                      ? 'evesense.chatDraft.discardWhileRecording'
                      : 'evesense.chatDraft.discardDescription',
                  )}
                </AppText>
              </View>
            )}
            <View style={styles.pinnedFooter}>
              <View style={styles.actionBtnCol}>
                <AppButton
                  testID={
                    closeConfirmation ? 'keep-capture-draft' : 'cancel-capture'
                  }
                  title={t(
                    closeConfirmation
                      ? 'evesense.chatDraft.keepEditing'
                      : completed
                      ? 'evesense.router.close'
                      : 'evesense.router.cancel',
                  )}
                  variant="outline"
                  borderRadius={BorderRadius.pill}
                  borderWidth={1}
                  borderColor={theme.primary}
                  textStyle={styles.cancelBtnText}
                  leftIcon={
                    closeConfirmation ? (
                      <Pencil size={15} color={theme.text} />
                    ) : (
                      <X size={15} color={theme.text} />
                    )
                  }
                  fullWidth
                  disabled={isTransmitting}
                  onPress={
                    closeConfirmation
                      ? () => setCloseConfirmation(false)
                      : close
                  }
                />
              </View>
              <View style={styles.actionBtnCol}>
                {closeConfirmation ? (
                  <AppButton
                    testID="discard-capture-draft"
                    title={t('evesense.chatDraft.discard')}
                    variant="danger"
                    borderRadius={BorderRadius.pill}
                    leftIcon={<Trash2 size={16} />}
                    fullWidth
                    disabled={isTransmitting}
                    onPress={() => {
                      if (!isTransmitting) onClose();
                    }}
                  />
                ) : (
                  <AppButton
                    testID="confirm-capture"
                    title={t(
                      completed
                        ? transmissionFeedback.processingState === 'accepted'
                          ? 'evesense.delivery.closeReceipt'
                          : 'evesense.router.done'
                        : selectedTask?.archive?.enabled && local && selectedTask.archive.destination !== 'drive'
                        ? 'evesense.archive.saveLocalAction'
                        : local
                        ? 'evesense.router.saveLocal'
                        : 'evesense.router.confirm',
                    )}
                    variant="primary"
                    borderRadius={BorderRadius.pill}
                    textStyle={styles.confirmBtnText}
                    leftIcon={
                      completed ? (
                        <Check size={16} color={Palette.white} />
                      ) : (
                        <SendHorizontal size={16} color={Palette.white} />
                      )
                    }
                    loading={isTransmitting}
                    disabled={!completed && !canSend}
                    fullWidth
                    onPress={async () => {
                      if (completed) close();
                      else if (canSend) await onConfirmDispatch(draft);
                    }}
                  />
                )}
              </View>
            </View>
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
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
