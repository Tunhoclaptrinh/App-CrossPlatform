import React, { useEffect, useRef } from 'react';
import { TextInput, View } from 'react-native';
import { ArrowUp, AudioLines, Camera, Check, Plus, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { IconButton, Wave } from './parts';
import { MicButton } from './MicButton';
import type { ChatStyles } from './styles';

export interface ComposerProps {
  styles: ChatStyles;
  inputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  editable: boolean;
  /** Audio is being recorded: the input hides and a live wave takes its place. */
  recording: boolean;
  /** The mic is held down (not locked), so the recording cannot be discarded from here. */
  holding: boolean;
  recordingClock: string;
  editing: boolean;
  /** Attach, camera and mic are blocked while sending, picking or handling audio. */
  toolsDisabled: boolean;
  micDisabled: boolean;
  micActive: boolean;
  micLabel: string;
  canSend: boolean;
  /** Hide the send arrow while audio is still being handled. */
  audioBusy: boolean;
  onAttach: () => void;
  onCamera: () => void;
  onSend: () => void;
  onDiscardRecording: () => void;
  onStopRecording: () => void;
  onMicPress: () => void;
  onMicLongPress: () => void;
  onMicLock: () => void;
  onMicHoldRelease: () => void;
  onMicHoldCancel: () => void;
}

/** After Enter, the field takes the focus back whenever it unlocks within this time (the reply can take a while). */
const REFOCUS_WINDOW_MS = 60000;

/**
 * Gives the box the focus again. React Native skips focus() for a field it still counts as focused,
 * while Android has moved the keyboard focus elsewhere when the field was locked: blur first.
 */
const takeFocus = (input: React.ComponentRef<typeof TextInput> | null) => {
  if (!input) return;
  input.blur();
  setTimeout(() => input.focus(), 30);
};

/** The input row: attach or recording wave, the note field, camera, and send or mic. */
export const Composer: React.FC<ComposerProps> = props => {
  const { styles, recording, holding, value, editing } = props;
  const { t } = useTranslation();
  const hasText = Boolean(value.trim());
  // Enter can arrive before the keyboard hands over the word being typed (Vietnamese, autocorrect):
  // send on the next frame, with the props of that render.
  const latest = useRef(props);
  latest.current = props;
  const queued = useRef(false);
  // The field is locked while a message goes out, and the keyboard focus moves away; it comes back
  // once the field opens again, so the next message is typed straight away.
  const sentAt = useRef(0);
  const recentlySent = () => Date.now() - sentAt.current < REFOCUS_WINDOW_MS;
  useEffect(() => {
    if (props.editable === false || !recentlySent()) return;
    const timer = setTimeout(() => takeFocus(latest.current.inputRef.current), 50);
    return () => clearTimeout(timer);
  }, [props.editable]);
  const sendFromKeyboard = () => {
    // Some keyboards report Enter twice (commit, then submit): only the first one sends.
    if (queued.current) return;
    queued.current = true;
    setTimeout(() => {
      const now = latest.current;
      if (now.value.trim() && now.canSend && !now.audioBusy) {
        sentAt.current = Date.now();
        now.onSend();
      }
      setTimeout(() => {
        queued.current = false;
        // Field still open (nothing went out yet): give the focus back now.
        if (recentlySent() && latest.current.editable !== false) takeFocus(latest.current.inputRef.current);
      }, 300);
    }, 60);
  };
  return (
    <View style={[styles.composer, recording && styles.recordBar]}>
      {recording ? (
        <View style={styles.recordWave}>
          <View style={styles.recordDot} />
          <AppText style={styles.recordText}>{props.recordingClock}</AppText>
          <Wave styles={styles} live />
          {!holding && (
            <IconButton styles={styles} icon={Trash2} tone="danger" testID="record-cancel" label={t('evesense.chat.discardRecording')} onPress={props.onDiscardRecording} />
          )}
        </View>
      ) : (
        <IconButton
          styles={styles}
          icon={Plus}
          testID="attach-image"
          tone="soft"
          buttonStyle={styles.composerAction}
          label={t('evesense.router.attachTitle')}
          disabled={props.toolsDisabled}
          onPress={props.onAttach}
        />
      )}
      <TextInput
        ref={props.inputRef}
        testID="capture-note"
        accessibilityLabel={t('evesense.router.noteLabel')}
        style={[styles.input, recording && styles.hidden]}
        value={value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={styles.placeholder}
        editable={props.editable}
        multiline
        maxLength={4000}
        // Enter sends, as in a chat; long notes still wrap onto more lines.
        submitBehavior="submit"
        returnKeyType="send"
        onSubmitEditing={sendFromKeyboard}
      />
      {!recording && !hasText && (
        <IconButton
          styles={styles}
          icon={Camera}
          testID="composer-camera"
          label={t('evesense.nativeMedia.camera')}
          disabled={props.toolsDisabled}
          onPress={props.onCamera}
        />
      )}
      {hasText && !props.audioBusy ? (
        <IconButton
          styles={styles}
          icon={editing ? Check : ArrowUp}
          testID="chat-add-note"
          tone="soft"
          buttonStyle={styles.composerAction}
          label={t(editing ? 'evesense.chatDraft.saveEdit' : 'evesense.router.addNote')}
          disabled={!props.canSend}
          onPress={props.onSend}
        />
      ) : (
        <MicButton
          styles={styles}
          testID={recording ? 'record-audio' : 'composer-mic'}
          accessibilityLabel={props.micLabel}
          active={props.micActive}
          disabled={props.micDisabled}
          onPress={props.onMicPress}
          onLongPress={props.onMicLongPress}
          onLock={props.onMicLock}
          onHoldRelease={props.onMicHoldRelease}
          onHoldCancel={props.onMicHoldCancel}
        />
      )}
      {recording && hasText ? (
        <IconButton styles={styles} icon={AudioLines} testID="record-stop" tone="plain" label={t('evesense.nativeMedia.stopRecording')} onPress={props.onStopRecording} />
      ) : null}
    </View>
  );
};
