import React, { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { FileText, ImageIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { useThemeMode, useToast } from '@/hooks';
import { copyText } from '@/services/device/captureTools';
import type { evidenceArchive } from '@/services/evesense/evidenceArchiveStorage';
import { formatArchiveBytes } from './presentation';
import { createStyles } from './styles';
import { localeTag } from '@/utils/localeTag';

export type SavedArchive = Awaited<ReturnType<typeof evidenceArchive.read>>;
function ArchiveFile({ file }: { file: SavedArchive['files'][number] }) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [imageFailed, setImageFailed] = useState(false);
  const name =
    file.sourceId === 'photo'
      ? t('evesense.archive.savedPhoto')
      : file.displayName;
  return (
    <View style={styles.file}>
      <View style={styles.heading}>
        {file.mimeType.startsWith('image/') ? (
          <ImageIcon size={16} color={theme.textSecondary} />
        ) : (
          <FileText size={16} color={theme.textSecondary} />
        )}
        <AppText style={styles.fileTitle}>{name}</AppText>
      </View>
      <AppText style={styles.secondary}>
        {formatArchiveBytes(file.bytes, i18n.resolvedLanguage ?? 'vi')}
      </AppText>
      {file.preview !== undefined ? (
        <>
          <AppText style={styles.secondary}>
            {t('evesense.archive.textPreview')}
          </AppText>
          <AppText selectable>{file.preview}</AppText>
        </>
      ) : file.uri && file.mimeType.startsWith('image/') ? (
        imageFailed ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {t('evesense.archive.imageUnavailable')}
          </AppText>
        ) : (
          <Image
            source={{ uri: file.uri }}
            resizeMode="contain"
            style={styles.image}
            accessibilityLabel={name}
            onError={() => setImageFailed(true)}
          />
        )
      ) : (
        <AppText style={styles.secondary}>
          {t(
            file.uri
              ? 'evesense.archive.binarySaved'
              : 'evesense.archive.cloudOnlyMedia',
          )}
        </AppText>
      )}
    </View>
  );
}

/** Long event ids are noise; show the first 8 characters, the full id stays copyable. */
export const shortEventId = (id: string) => (id.length > 8 ? `${id.slice(0, 8)}…` : id);

export function ArchiveContents({
  data,
  busy,
  onShare,
  onDrive,
}: {
  data: SavedArchive;
  busy: boolean;
  onShare(): void;
  onDrive(id: string): void;
}) {
  const { t, i18n } = useTranslation();
  const { theme } = useThemeMode();
  const toast = useToast();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const [messageLimit, setMessageLimit] = useState(10);
  const locale = localeTag(i18n.resolvedLanguage);
  const state = data.receipt?.processingState ?? 'unknown';
  const knownState = [
    'accepted',
    'completed',
    'review_required',
    'remote_error',
    'unknown',
    'local',
    'queued',
  ].includes(state)
    ? state
    : 'unknown';
  return (
    <View style={styles.body} testID={`archive-contents-${data.entry.id}`}>
      <AppText style={styles.secondary} testID="archive-event-id">
        {t('evesense.archive.eventId')}: {shortEventId(data.entry.eventId ?? '')}
      </AppText>
      <View style={styles.copyIdRow}>
        <TextLinkButton
          title={t('evesense.archive.copyEventId')}
          testID="archive-copy-event-id"
          onPress={async () => {
            const ok = await copyText(data.entry.eventId ?? '').catch(() => false);
            toast.show(
              ok ? 'success' : 'error',
              t(ok ? 'evesense.archive.eventIdCopied' : 'evesense.archive.eventIdCopyFailed'),
            );
          }}
        />
      </View>
      {data.entry.status === 'cloud_pending' && (
        <AppText style={styles.secondary}>
          {t('evesense.archive.pending')}
        </AppText>
      )}
      {data.receipt && (
        <AppText style={styles.secondary}>
          {t('evesense.archive.receiptState', {
            state: t(`evesense.delivery.states.${knownState}`),
          })}
          {data.receipt.httpStatus ? ` · HTTP ${data.receipt.httpStatus}` : ''}
        </AppText>
      )}
      <AppText variant="subtitle">
        {t('evesense.archive.conversationTitle', {
          count: data.messages.length,
        })}
      </AppText>
      {!data.messages.length && (
        <AppText style={styles.secondary}>
          {t('evesense.archive.noLocalConversation')}
        </AppText>
      )}
      {data.messages.slice(0, messageLimit).map((message, index) => (
        <View
          key={`${message.id}-${index}`}
          style={[
            styles.message,
            message.role === 'user' && styles.userMessage,
          ]}
        >
          <AppText style={styles.secondary}>
            {t(`evesense.archive.roles.${message.role}`)} ·{' '}
            {new Date(message.timestamp).toLocaleString(locale)}
          </AppText>
          <AppText selectable>{message.text}</AppText>
        </View>
      ))}
      {data.messages.length > messageLimit && (
        <TextLinkButton
          testID="archive-more-messages"
          title={t('evesense.archive.moreMessages', {
            count: Math.min(10, data.messages.length - messageLimit),
          })}
          onPress={() => setMessageLimit(value => value + 10)}
        />
      )}
      {messageLimit > 10 && (
        <TextLinkButton
          testID="archive-collapse-messages"
          title={t('evesense.archive.lessMessages')}
          onPress={() => setMessageLimit(10)}
        />
      )}
      {data.messages.length > 0 && (
        <TextLinkButton
          testID="share-archive-conversation"
          title={t('evesense.archive.shareText')}
          disabled={busy}
          onPress={onShare}
        />
      )}
      {data.files.length > 0 && (
        <AppText variant="subtitle">
          {t('evesense.archive.filesTitle', { count: data.files.length })}
        </AppText>
      )}
      {data.files.map(file => (
        <ArchiveFile
          key={`${data.entry.revisionId}-${file.sourceId}`}
          file={file}
        />
      ))}
      {(data.entry.cloudFileIds ?? []).map((id, index) => (
        <TextLinkButton
          key={id}
          testID={`archive-drive-${data.entry.id}-${index}`}
          title={t('evesense.archive.openDrive', { number: index + 1 })}
          disabled={busy}
          onPress={() => onDrive(id)}
        />
      ))}
    </View>
  );
}
