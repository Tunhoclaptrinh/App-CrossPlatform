import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FileText, Mic, Play, Square } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { createNativePlayer } from '@/services/evesense/nativeMedia';
import type { AttachmentBytes } from '@/services/evesense/fileAttachments';
import { formatArchiveBytes } from '@/screens/EveSenseHome/components/EvidenceArchivePanel/presentation';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { createStyles } from './styles';

/** One attached file; recordings can be played from a temporary copy. */
export function FileRow({ file }: { file: AttachmentBytes }) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const cleanup = useRef<(() => void) | undefined>(undefined);
  const audio = file.mimeType.startsWith('audio/');
  const Icon = audio ? Mic : FileText;
  const stop = () => {
    cleanup.current?.();
    cleanup.current = undefined;
    setPlaying(false);
  };
  useEffect(() => () => cleanup.current?.(), []);

  const play = async () => {
    setFailed(false);
    setPlaying(true);
    try {
      const { Dirs, FileSystem } =
        require('react-native-file-access') as typeof import('react-native-file-access');
      const extension = { 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/aac': 'aac' }[
        file.mimeType as string
      ] ?? 'm4a';
      const path = `${Dirs.CacheDir}/evesense-play-${file.id.replace(/[^A-Za-z0-9_-]/g, '')}.${extension}`;
      await FileSystem.writeFile(path, file.base64, 'base64');
      const player = await createNativePlayer(stop);
      cleanup.current = () => {
        player
          .dispose()
          .catch(() => undefined)
          .finally(() => FileSystem.unlink(path).catch(() => undefined));
      };
      await player.play(`file://${path}`);
    } catch {
      stop();
      setFailed(true);
    }
  };

  return (
    <View>
      <View style={styles.row}>
        <Icon size={16} color={theme.textSecondary} />
        <View style={styles.grow}>
          <AppText style={styles.blockTitle} numberOfLines={2}>
            {/* Our own recordings are named by id, which means nothing to people. */}
            {audio && file.name.startsWith('evesense-')
              ? t('evesense.localItem.recording')
              : file.name}
          </AppText>
          <AppText style={styles.meta}>
            {formatArchiveBytes(file.byteLength, i18n.language)}
          </AppText>
        </View>
        {audio && (
          <TextLinkButton
            testID={`play-file-${file.id}`}
            title={t(playing ? 'evesense.localItem.stop' : 'evesense.localItem.play')}
            icon={playing ? Square : Play}
            onPress={playing ? stop : play}
          />
        )}
      </View>
      {file.textContent ? (
        <AppText selectable style={styles.meta}>
          {file.textContent.slice(0, 2000)}
        </AppText>
      ) : null}
      {failed && (
        <AppText accessibilityRole="alert" style={styles.warning}>
          {t('evesense.localItem.playError')}
        </AppText>
      )}
    </View>
  );
}
