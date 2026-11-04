import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Linking, Share, View } from 'react-native';
import { FolderArchive } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppButton, AppCard, AppText } from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { evidenceArchive } from '@/services/evesense/evidenceArchiveStorage';
import { createStyles } from './styles';

type SavedArchive = Awaited<ReturnType<typeof evidenceArchive.read>>;
export function EvidenceArchivePanel() {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const entries = useAppStore(state => state.evidenceArchiveEntries);
  const [limit, setLimit] = useState(3);
  const [opened, setOpened] = useState<SavedArchive>();
  const [removing, setRemoving] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const alive = useRef(true);
  const businessState = (state: string) =>
    t(
      `evesense.delivery.states.${
        [
          'accepted',
          'completed',
          'review_required',
          'remote_error',
          'unknown',
          'local',
          'queued',
        ].includes(state)
          ? state
          : 'unknown'
      }`,
    );
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const open = async (id: string) => {
    setBusy(true);
    setError(false);
    try {
      const data = await evidenceArchive.read(id);
      if (alive.current) setOpened(data);
    } catch {
      if (alive.current) setError(true);
    } finally {
      if (alive.current) setBusy(false);
    }
  };
  const remove = async (id: string) => {
    setBusy(true);
    setError(false);
    try {
      await evidenceArchive.remove(id);
      if (alive.current) {
        setOpened(undefined);
        setRemoving(undefined);
      }
    } catch {
      if (alive.current) setError(true);
    } finally {
      if (alive.current) setBusy(false);
    }
  };
  return (
    <AppCard surface="theme" gap="md" testID="evidence-archive-panel">
      <View style={styles.heading}>
        <FolderArchive color={theme.primary} size={22} />
        <AppText variant="subtitle" style={styles.title}>
          {t('evesense.archive.title')}
        </AppText>
        <AppBadge label={String(entries.length)} variant="neutral" />
      </View>
      <AppText style={styles.secondary}>
        {t('evesense.archive.galleryHint')}
      </AppText>
      {error && (
        <AppText accessibilityRole="alert" style={styles.error}>
          {t('evesense.archive.errors.archiveReadFailed')}
        </AppText>
      )}
      {busy && (
        <View style={styles.heading}>
          <ActivityIndicator color={theme.primary} />
          <AppText accessibilityLiveRegion="polite">
            {t('evesense.archive.loading')}
          </AppText>
        </View>
      )}
      {!entries.length && <AppText>{t('evesense.archive.empty')}</AppText>}
      {entries.slice(0, limit).map(entry => (
        <View key={entry.id} style={styles.row}>
          <AppText variant="subtitle">{entry.title}</AppText>
          <AppText style={styles.secondary}>
            {new Date(entry.createdAt).toLocaleString()} ·{' '}
            {(entry.bytes / 1024).toFixed(1)} KB ·{' '}
            {t('evesense.archive.fileCount', { count: entry.fileCount })}
          </AppText>
          <AppText>
            {t(
              `evesense.archive.states.${
                entry.destination === 'both' && entry.status === 'cloud_pending'
                  ? 'both_pending'
                  : entry.destination === 'both' &&
                    entry.status === 'cloud_saved'
                  ? 'both_saved'
                  : entry.status
              }`,
            )}
          </AppText>
          <View style={styles.actions}>
            <AppButton
              testID={`open-archive-${entry.id}`}
              title={t('evesense.archive.open')}
              variant="tonal"
              disabled={busy}
              style={styles.button}
              onPress={() =>
                opened?.entry.id === entry.id
                  ? setOpened(undefined)
                  : open(entry.id)
              }
            />
            <AppButton
              testID={`remove-archive-${entry.id}`}
              title={t('evesense.archive.remove')}
              variant="outline"
              disabled={busy}
              style={styles.button}
              onPress={() => setRemoving(entry.id)}
            />
          </View>
          {removing === entry.id && (
            <View style={styles.body}>
              <AppText accessibilityRole="alert">
                {t('evesense.archive.removeQuestion')}
              </AppText>
              <View style={styles.actions}>
                <AppButton
                  title={t('common.cancel')}
                  variant="outline"
                  disabled={busy}
                  onPress={() => setRemoving(undefined)}
                />
                <AppButton
                  testID={`confirm-remove-archive-${entry.id}`}
                  title={t('evesense.archive.confirmRemove')}
                  variant="danger"
                  disabled={busy}
                  onPress={() => remove(entry.id)}
                />
              </View>
            </View>
          )}
          {opened?.entry.id === entry.id && (
            <View style={styles.body}>
              <AppText selectable style={styles.secondary}>
                {t('evesense.archive.eventId')}: {entry.eventId}
              </AppText>
              {opened.receipt && (
                <AppText style={styles.secondary}>
                  {t('evesense.archive.receiptState', {
                    state: businessState(opened.receipt.processingState),
                  })}
                  {opened.receipt.httpStatus
                    ? ` · HTTP ${opened.receipt.httpStatus}`
                    : ''}
                </AppText>
              )}
              {!opened.messages.length && (
                <AppText style={styles.secondary}>
                  {t('evesense.archive.noLocalConversation')}
                </AppText>
              )}
              {opened.messages.map((message, n) => (
                <View key={`${message.id}-${n}`} style={styles.message}>
                  <AppText style={styles.secondary}>
                    {t(`evesense.archive.roles.${message.role}`)} ·{' '}
                    {new Date(message.timestamp).toLocaleString()}
                  </AppText>
                  <AppText selectable>{message.text}</AppText>
                </View>
              ))}
              {opened.files.map(file => (
                <View key={file.sourceId} style={styles.row}>
                  <AppText>
                    {file.sourceId === 'photo'
                      ? t('evesense.archive.savedPhoto')
                      : file.displayName}{' '}
                    · {(file.bytes / 1024).toFixed(1)} KB
                  </AppText>
                  {file.preview !== undefined ? (
                    <AppText selectable>{file.preview}</AppText>
                  ) : file.uri && file.mimeType.startsWith('image/') ? (
                    <Image
                      source={{ uri: file.uri }}
                      resizeMode="contain"
                      style={styles.image}
                      accessibilityLabel={t('evesense.archive.savedPhoto')}
                      onError={() => setError(true)}
                    />
                  ) : (
                    <AppText style={styles.secondary}>
                      {file.uri
                        ? t('evesense.archive.binarySaved')
                        : t('evesense.archive.cloudOnlyMedia')}
                    </AppText>
                  )}
                </View>
              ))}
              {opened.messages.length > 0 && (
                <AppButton
                  testID="share-archive-conversation"
                  title={t('evesense.archive.shareText')}
                  variant="outline"
                  onPress={async () => {
                    try {
                      await Share.share({
                        message: opened.messages
                          .map(m => `${m.timestamp} · ${m.role}\n${m.text}`)
                          .join('\n\n'),
                      });
                    } catch {
                      setError(true);
                    }
                  }}
                />
              )}
              {(entry.cloudFileIds ?? []).map((id, n) => (
                <AppButton
                  key={id}
                  title={t('evesense.archive.openDrive', { number: n + 1 })}
                  variant="outline"
                  onPress={async () => {
                    try {
                      await Linking.openURL(
                        `https://drive.google.com/file/d/${id}/view`,
                      );
                    } catch {
                      setError(true);
                    }
                  }}
                />
              ))}
            </View>
          )}
        </View>
      ))}
      {entries.length > limit && (
        <AppButton
          title={t('evesense.archive.showMore')}
          variant="outline"
          onPress={() => setLimit(value => value + 10)}
        />
      )}
    </AppCard>
  );
}
