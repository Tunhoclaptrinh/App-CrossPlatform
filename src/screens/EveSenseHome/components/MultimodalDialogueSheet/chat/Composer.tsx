import React from 'react';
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

/** The input row: attach or recording wave, the note field, camera, and send or mic. */
export const Composer: React.FC<ComposerProps> = props => {
  const { styles, recording, holding, value, editing } = props;
  const { t } = useTranslation();
  const hasText = Boolean(value.trim());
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
