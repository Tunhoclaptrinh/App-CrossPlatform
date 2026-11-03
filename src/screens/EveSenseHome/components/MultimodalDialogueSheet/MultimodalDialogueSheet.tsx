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
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { AppText, AppButton } from '@/components';
import { useThemeMode } from '@/hooks';
import { BorderRadius, Palette } from '@/constants';
import { readableAccentColor } from '@/utils/colorContrast';
import { parseReceiptText } from '@/services/ai';
import { parseImageDataUri } from '@/services/evesense/media';
import type { ImageAttachment } from '@/services/evesense/media';
import { createStyles } from './styles';
import type { MultimodalDialogueSheetProps } from './types';

export const MultimodalDialogueSheet: React.FC<
  MultimodalDialogueSheetProps
> = ({
  visible,
  onClose,
  selectedTask,
  activeProfileLabel,
  activeProfileColor,
  boundConnection,
  destinationLabel,
  triggerSource = 'manual_fab',
  routingMode,
  inferredIntent,
  onDraftChange,
  onConfirmDispatch,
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
  const [inputQuestion, setInputQuestion] = useState('');
  const [notes, setNotes] = useState<string[]>([]);
  const [attachment, setAttachment] = useState<ImageAttachment>();
  const [attachmentEditor, setAttachmentEditor] = useState(false);
  const [imageInput, setImageInput] = useState('');
  const [imageError, setImageError] = useState(false);
  const [attachmentReady, setAttachmentReady] = useState(false);
  const imageVersion = useRef(0);
  const previewVersion = imageVersion.current;
  const [dictationHint, setDictationHint] = useState(false);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const completed = transmissionFeedback.type === 'success';
  const busy = isTransmitting || completed;
  const note = [...notes, inputQuestion.trim()].filter(Boolean).join('\n');
  const draft = useMemo(
    () => ({
      note,
      imageBase64: attachmentReady ? attachment?.base64 : undefined,
      imageMimeType: attachmentReady ? attachment?.mimeType : undefined,
    }),
    [note, attachment, attachmentReady],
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
    (routingMode === 'hybrid_auto' && !boundConnection);
  const canSend =
    !busy &&
    Boolean(note.trim() || attachment) &&
    !imageError &&
    (!attachment || attachmentReady) &&
    !attachmentEditor;

  useEffect(() => {
    imageVersion.current += 1;
    setAttachmentReady(false);
    if (visible) {
      setInputQuestion('');
      setNotes([]);
      setAttachment(undefined);
      setAttachmentEditor(false);
      setImageInput('');
      setImageError(false);
      setDictationHint(false);
      setDetailsVisible(false);
      followLatest.current = true;
      readingEarlier.current = false;
    }
  }, [visible, selectedTask?.id]);
  useEffect(() => {
    if (visible) onDraftChange(draft);
  }, [visible, draft, onDraftChange]);

  const sendQuestion = () => {
    const text = inputQuestion.trim();
    if (!text || busy) return;
    followLatest.current = true;
    readingEarlier.current = false;
    setNotes(previous => [...previous, text]);
    setInputQuestion('');
  };
  const close = () => {
    if (!isTransmitting) onClose();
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
      statusBarTranslucent
      hardwareAccelerated
      animationType="fade"
      onRequestClose={close}
      onShow={() => {
        if (triggerSource === 'push_to_talk') {
          inputRef.current?.focus();
          setDictationHint(true);
        }
      }}
    >
      <KeyboardAvoidingView
        style={styles.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={close}>
          <View style={styles.backdropTouch} />
        </TouchableWithoutFeedback>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconBadge}>
                <Sparkles size={18} color={Palette.white} />
              </View>
              <View style={styles.headerTitleCol}>
                <AppText style={styles.modalTitle}>EveSense Copilot</AppText>
                <AppText style={styles.modalSubtitle} numberOfLines={1}>
                  {destinationLabel}
                </AppText>
              </View>
            </View>
            <TouchableOpacity
              accessibilityLabel={t('evesense.router.close')}
              accessibilityRole="button"
              disabled={isTransmitting}
              onPress={close}
              style={styles.closeBtn}
            >
              <X size={18} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.contextBar}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.contextChips}
              style={styles.contextScroll}
            >
              <View style={styles.contextChip}>
                <Sparkles size={13} color={accentColor} />
                <AppText style={styles.contextChipText}>
                  {t(`evesense.router.modes.${routingMode}.short`)}
                </AppText>
              </View>
              <View style={styles.contextChip}>
                {inferredIntent === 'auto' ? (
                  <Bot size={13} color={accentColor} />
                ) : (
                  <Check size={13} color={accentColor} />
                )}
                <AppText
                  testID="detected-intent"
                  accessibilityLiveRegion="polite"
                  style={styles.contextChipText}
                >
                  {activeProfileLabel}
                </AppText>
              </View>
            </ScrollView>
            <TouchableOpacity
              testID="chat-routing-details"
              accessibilityRole="button"
              accessibilityLabel={t('evesense.router.chatDetails')}
              accessibilityState={{ expanded: detailsVisible }}
              style={styles.detailsButton}
              onPress={() => {
                readingEarlier.current = true;
                followLatest.current = false;
                setDetailsVisible(value => !value);
                chatRef.current?.scrollTo({ y: 0, animated: false });
              }}
            >
              <Info size={14} color={theme.textSecondary} />
              <AppText style={styles.detailsText}>
                {t('evesense.router.chatDetails')}
              </AppText>
              {detailsVisible ? (
                <ChevronUp size={13} color={theme.textSecondary} />
              ) : (
                <ChevronDown size={13} color={theme.textSecondary} />
              )}
            </TouchableOpacity>
          </View>
          <ScrollView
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
              ]}
            >
              {notes.length === 0 && (
                <View style={styles.assistantHeader}>
                  <Bot size={16} color={accentColor} />
                  <AppText style={styles.assistantName}>
                    {t('evesense.router.reviewTitle')}
                  </AppText>
                </View>
              )}
              {notes.length === 0 && (
                <AppText style={styles.assistantText}>
                  {t('evesense.router.reviewDescription')}
                </AppText>
              )}
              <ScrollView
                horizontal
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
                      setInputQuestion(t(`evesense.router.examples.${intent}`))
                    }
                  >
                    <CornerDownRight size={12} color={accentColor} />
                    <AppText style={styles.replyChipText}>
                      {t(`evesense.router.intents.${intent}`)}
                    </AppText>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {notes.map((text, index) => (
              <View key={index} style={styles.userBubble}>
                <AppText selectable style={styles.userBubbleText}>
                  {text}
                </AppText>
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
              <View style={styles.attachmentPreviewRow}>
                <Image
                  key={previewVersion}
                  source={{ uri: attachment.uri }}
                  style={styles.imagePreview}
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
                <View style={styles.headerTitleCol}>
                  <AppText style={styles.attachmentPreviewText}>
                    {t(imageError ? 'evesense.router.imageUnreadable' : attachmentReady ? 'evesense.router.imageAttached' : 'evesense.router.imageChecking')}
                  </AppText>
                  <AppText style={styles.modalSubtitle}>
                    {attachment.mimeType === 'image/png' ? 'PNG' : 'JPEG'} ·{' '}
                    {Math.ceil((attachment.base64.length * 3) / 4 / 1024)} KB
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
            )}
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
          </ScrollView>
          <View style={styles.interactionSection}>
            {dictationHint && (
              <AppText style={styles.modalSubtitle}>
                {t('evesense.router.dictationHint')}
              </AppText>
            )}
            <View style={styles.composer}>
              <TextInput
                ref={inputRef}
                testID="capture-note"
                accessibilityLabel={t('evesense.router.noteLabel')}
                style={styles.textInput}
                value={inputQuestion}
                onChangeText={setInputQuestion}
                placeholder={t('evesense.router.notePlaceholder')}
                placeholderTextColor={theme.textSecondary}
                editable={!busy}
                multiline
                maxLength={4000}
              />
              <View style={styles.inputBarContainer}>
                <View style={styles.composerTools}>
                  <TouchableOpacity
                    testID="attach-image"
                    accessibilityLabel={t('evesense.router.attachTitle')}
                    accessibilityRole="button"
                    disabled={busy}
                    style={[
                      styles.attachmentButton,
                      attachment && styles.attachmentButtonActive,
                    ]}
                    onPress={() => {
                      followLatest.current = true;
                      readingEarlier.current = false;
                      setAttachmentEditor(value => !value);
                      setImageError(false);
                    }}
                  >
                    <Paperclip size={20} color={accentColor} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityLabel={t('evesense.router.dictate')}
                    accessibilityRole="button"
                    disabled={busy}
                    style={styles.micButton}
                    onPress={() => {
                      inputRef.current?.focus();
                      setDictationHint(true);
                    }}
                  >
                    <Mic size={20} color={accentColor} />
                  </TouchableOpacity>
                </View>
                <TouchableOpacity
                  testID="chat-add-note"
                  accessibilityLabel={t('evesense.router.addNote')}
                  accessibilityRole="button"
                  disabled={busy || !inputQuestion.trim()}
                  accessibilityState={{
                    disabled: busy || !inputQuestion.trim(),
                  }}
                  style={[
                    styles.miniSendInsideInput,
                    (busy || !inputQuestion.trim()) && styles.disabledControl,
                  ]}
                  onPress={sendQuestion}
                >
                  <ArrowUp size={17} color={Palette.white} />
                </TouchableOpacity>
              </View>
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
          </View>
          <View style={styles.pinnedFooter}>
            <View style={styles.actionBtnCol}>
              <AppButton
                title={t(
                  completed
                    ? 'evesense.router.close'
                    : 'evesense.router.cancel',
                )}
                variant="outline"
                borderRadius={BorderRadius.pill}
                borderWidth={1}
                borderColor={theme.primary}
                textStyle={styles.cancelBtnText}
                leftIcon={<X size={15} color={theme.text} />}
                fullWidth
                disabled={isTransmitting}
                onPress={close}
              />
            </View>
            <View style={styles.actionBtnCol}>
              <AppButton
                testID="confirm-capture"
                title={t(
                  completed
                    ? transmissionFeedback.processingState === 'accepted'
                      ? 'evesense.delivery.closeReceipt'
                      : 'evesense.router.done'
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
                disabled={!canSend}
                fullWidth
                onPress={async () => {
                  if (canSend) await onConfirmDispatch(draft);
                }}
              />
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
