import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { FileText, Play, Square, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import type { CapturedFile } from '@/services/evesense/fileAttachments';
import { Wave } from './parts';
import type { ChatStyles } from './styles';

export interface MediaFileRowProps {
  styles: ChatStyles;
  file: CapturedFile;
  playing: boolean;
  disabled: boolean;
  /** Formats a duration in ms as m:ss. */
  formatDuration: (ms: number) => string;
  onPlay: (file: CapturedFile) => void;
  onRemove: (file: CapturedFile) => void;
}

/** One attached file: a playable voice bubble for audio, a named row for anything else. */
export const MediaFileRow: React.FC<MediaFileRowProps> = ({ styles, file, playing, disabled, formatDuration, onPlay, onRemove }) => {
  const { t } = useTranslation();
  const audio = file.mimeType.startsWith('audio/');
  const size = `${Math.ceil(file.byteLength / 1024)} KB`;
  const PlayIcon = playing ? Square : Play;
  return (
    <View style={audio ? styles.audioBubble : styles.fileRow}>
      {audio ? (
        <>
          <TouchableOpacity
            testID="play-audio"
            accessibilityRole="button"
            accessibilityLabel={t(playing ? 'evesense.nativeMedia.stopPlayback' : 'evesense.nativeMedia.play')}
            disabled={disabled}
            onPress={() => onPlay(file)}
            style={styles.playButton}
          >
            <PlayIcon size={16} color={styles.primary} />
          </TouchableOpacity>
          <Wave styles={styles} inverse live={playing} />
          <AppText style={styles.audioTime} accessibilityLabel={size}>
            {file.durationMs !== undefined ? formatDuration(file.durationMs) : size}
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
        disabled={disabled}
        onPress={() => onRemove(file)}
        style={[styles.audioRemove, disabled && styles.disabled]}
      >
        <X size={18} color={audio ? styles.onPrimary : styles.icon} />
      </TouchableOpacity>
    </View>
  );
};
