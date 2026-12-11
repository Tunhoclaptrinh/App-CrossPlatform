import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Linking,
  Share,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  ChevronDown,
  ChevronUp,
  FolderArchive,
  Info,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBadge, AppButton, AppCard, AppInput, AppText, CupertinoIconTile } from '@/components';
import { BorderRadius, Palette } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils';
import { evidenceArchive } from '@/services/evesense/evidenceArchiveStorage';
import { ArchiveContents } from './ArchiveContents';
import type { SavedArchive } from './ArchiveContents';
import {
  ARCHIVE_PAGE_SIZE,
  ARCHIVE_PREVIEW_SIZE,
  archiveMatches,
  archiveStateKey,
  archiveTone,
  formatArchiveBytes,
} from './presentation';
import { createStyles } from './styles';

type ActionKind = 'read' | 'remove' | 'share' | 'drive';
type Operation = { kind: ActionKind; id: string };
export function EvidenceArchivePanel({
  onOpenTemplates,
  onRevealSearch,
  query: headerQuery,
  onClearQuery,
}: {
  onOpenTemplates?: () => void;
  onRevealSearch?: (target: React.ComponentRef<typeof View>) => void;
  /** Set when the screen header owns the search box; the card then hides its own. */
  query?: string;
  onClearQuery?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { theme, fontScale } = useThemeMode();
  const dimensions = useWindowDimensions();
  const stackHeader =
    dimensions.fontScale > 1.1 ||
    fontScale === 'large' ||
    dimensions.width < 360;
  const styles = useMemo(
    () => createStyles(theme, stackHeader),
    [theme, stackHeader],
  );
  const accent = readableAccentColor(theme);
  const entries = useAppStore(state => state.evidenceArchiveEntries);
  const [limit, setLimit] = useState(ARCHIVE_PREVIEW_SIZE);
  const [opened, setOpened] = useState<SavedArchive>();
  const [removing, setRemoving] = useState<string>();
  const [pending, setPending] = useState<Operation>();
  const [error, setError] = useState<Operation>();
  const [ownQuery, setQuery] = useState('');
  const headerSearch = headerQuery !== undefined;
  const query = headerQuery ?? ownQuery;
  // A new header search starts again from the first page.
  useEffect(() => {
    setLimit(ARCHIVE_PREVIEW_SIZE);
    setRemoving(undefined);
  }, [headerQuery]);
  const [searchVisible, setSearchVisible] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const alive = useRef(false);
  const sequence = useRef(0);
  const locked = useRef(false);
  const searchField = useRef<React.ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (!searchVisible) return;
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (searchField.current) onRevealSearch?.(searchField.current);
    });
    return () => subscription.remove();
  }, [searchVisible, onRevealSearch]);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      sequence.current += 1;
    };
  }, []);
  const busy = pending !== undefined;
  const locale = i18n.resolvedLanguage?.startsWith('vi') ? 'vi-VN' : 'en-US';
  const results = useMemo(
    () =>
      [...entries]
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
        .filter(entry =>
          archiveMatches(
            entry,
            query,
            t(`evesense.archive.states.${archiveStateKey(entry)}`),
          ),
        ),
    [entries, query, t],
  );
  const run = async (
    kind: ActionKind,
    id: string,
    operation: (current: () => boolean) => Promise<void>,
  ) => {
    if (locked.current) return;
    locked.current = true;
    const request = ++sequence.current;
    const current = () => alive.current && sequence.current === request;
    setPending({ kind, id });
    setError(undefined);
    try {
      await operation(current);
    } catch {
      if (current()) setError({ kind, id });
    } finally {
      locked.current = false;
      if (current()) setPending(undefined);
    }
  };
  const open = (id: string) => {
    if (locked.current) return;
    setRemoving(undefined);
    setError(undefined);
    if (opened?.entry.id === id) {
      setOpened(undefined);
      return;
    }
    return run('read', id, async current => {
      const data = await evidenceArchive.read(id);
      if (!current()) return;
      const latest = useAppStore
        .getState()
        .evidenceArchiveEntries.find(entry => entry.id === id);
      if (
        !latest ||
        latest.revisionId !== data.entry.revisionId ||
        latest.receiptId !== data.entry.receiptId
      )
        throw new Error('staleArchiveRead');
      setOpened({ ...data, entry: latest });
    });
  };
  const remove = (id: string) =>
    run('remove', id, async current => {
      await evidenceArchive.remove(id);
      if (current()) {
        setOpened(value => (value?.entry.id === id ? undefined : value));
        setRemoving(value => (value === id ? undefined : value));
      }
    });
  const closeSearch = () => {
    setQuery('');
    onClearQuery?.();
    setSearchVisible(false);
    setLimit(ARCHIVE_PREVIEW_SIZE);
    setRemoving(undefined);
  };
  return (
    <AppCard surface="theme" gap="md" testID="evidence-archive-panel">
      <View style={styles.header}>
        <View style={styles.headingContent}>
          <CupertinoIconTile icon={FolderArchive} baseColor={Palette.amber[600]} size="md" />
          <View style={styles.titleRow}>
            <AppText
              variant="subtitle"
              style={styles.title}
              accessibilityRole="header"
            >
              {t('evesense.archive.title')}
            </AppText>
            <AppText variant="caption" style={styles.total}>
              {entries.length}
            </AppText>
          </View>
        </View>
        {entries.length > 0 && !headerSearch && (
          <AppButton
            testID="archive-toggle-search"
            variant={searchVisible ? 'tonal' : 'ghost'}
            size="sm"
            style={styles.iconButton}
            borderRadius={BorderRadius.pill}
            accessibilityState={{ expanded: searchVisible }}
            accessibilityLabel={t(
              searchVisible
                ? 'evesense.archive.closeSearch'
                : 'evesense.archive.searchLabel',
            )}
            leftIcon={
              searchVisible ? (
                <X size={18} color={accent} />
              ) : (
                <Search size={18} color={theme.textSecondary} />
              )
            }
            onPress={() =>
              searchVisible ? closeSearch() : setSearchVisible(true)
            }
          />
        )}
      </View>
      <AppText style={styles.secondary}>
        {t('evesense.archive.galleryIntro')}
      </AppText>
      {searchVisible && (
        <View
          ref={searchField}
          testID="archive-search-field"
          collapsable={false}
          onLayout={() => {
            if (Keyboard.isVisible() && searchField.current)
              onRevealSearch?.(searchField.current);
          }}
        >
          <AppInput
            testID="archive-search"
            accessibilityLabel={t('evesense.archive.searchLabel')}
            placeholder={t('evesense.archive.searchPlaceholder')}
            value={query}
            autoFocus
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            variant="filled"
            shadow="none"
            borderRadius={BorderRadius.md}
            leftIcon={<Search size={18} color={theme.textSecondary} />}
            onChangeText={value => {
              setQuery(value);
              setLimit(ARCHIVE_PREVIEW_SIZE);
              setRemoving(undefined);
            }}
            rightIcon={
              query ? (
                <AppButton
                  testID="archive-clear-search"
                  accessibilityLabel={t('evesense.archive.clearSearch')}
                  variant="ghost"
                  size="sm"
                  style={styles.iconButton}
                  leftIcon={<X size={16} color={theme.textSecondary} />}
                  onPress={() => {
                    setQuery('');
                    setLimit(ARCHIVE_PREVIEW_SIZE);
                  }}
                />
              ) : undefined
            }
          />
        </View>
      )}
      {error && (
        <View style={styles.notice}>
          <AppText accessibilityRole="alert" style={styles.error}>
            {t(`evesense.archive.actionErrors.${error.kind}`)}
          </AppText>
          <AppText style={styles.secondary}>
            {entries.find(entry => entry.id === error.id)?.title}
          </AppText>
        </View>
      )}
      {pending && (
        <View style={styles.heading}>
          <ActivityIndicator color={theme.primary} />
          <AppText accessibilityLiveRegion="polite">
            {t(`evesense.archive.progress.${pending.kind}`)}
          </AppText>
        </View>
      )}
      {!entries.length && (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <FolderArchive color={accent} size={28} />
          </View>
          <AppText variant="subtitle">
            {t('evesense.archive.emptyTitle')}
          </AppText>
          <AppText style={styles.emptyText}>
            {t('evesense.archive.emptyHint')}
          </AppText>
          {onOpenTemplates && (
            <AppButton
              testID="archive-browse-templates"
              title={t('evesense.archive.browseTemplates')}
              variant="tonal"
              onPress={onOpenTemplates}
            />
          )}
        </View>
      )}
      {entries.length > 0 &&
        (query.trim() || entries.length > ARCHIVE_PREVIEW_SIZE) && (
          <AppText accessibilityLiveRegion="polite" style={styles.secondary}>
            {t('evesense.archive.resultCount', {
              shown: Math.min(limit, results.length),
              count: results.length,
              total: entries.length,
            })}
          </AppText>
        )}
      {entries.length > 0 && !results.length && (
        <View style={styles.empty}>
          <AppText>{t('evesense.archive.noResults')}</AppText>
          <AppButton
            testID="archive-reset-search"
            title={t('evesense.archive.resetSearch')}
            variant="outline"
            onPress={closeSearch}
          />
        </View>
      )}
      {results.slice(0, limit).map(entry => {
        const expanded = opened?.entry.id === entry.id;
        return (
          <View
            key={entry.id}
            style={styles.row}
            testID={`archive-row-${entry.id}`}
          >
            <AppText variant="subtitle" style={styles.entryTitle}>
              {entry.title}
            </AppText>
            <AppText style={styles.secondary}>
              {new Date(entry.createdAt).toLocaleString(locale)} ·{' '}
              {formatArchiveBytes(entry.bytes, locale)} ·{' '}
              {t('evesense.archive.fileCount', { count: entry.fileCount })}
            </AppText>
            <AppBadge
              label={t(`evesense.archive.states.${archiveStateKey(entry)}`)}
              variant={archiveTone(entry)}
              style={styles.statusBadge}
            />
            <View style={styles.actions}>
              <AppButton
                testID={`open-archive-${entry.id}`}
                title={t(
                  expanded ? 'evesense.archive.close' : 'evesense.archive.open',
                )}
                variant="tonal"
                disabled={busy}
                style={styles.button}
                accessibilityState={{ expanded }}
                rightIcon={
                  expanded ? (
                    <ChevronUp size={16} color={accent} />
                  ) : (
                    <ChevronDown size={16} color={accent} />
                  )
                }
                onPress={() => open(entry.id)}
              />
              <AppButton
                testID={`remove-archive-${entry.id}`}
                title={t('evesense.archive.remove')}
                variant="outline"
                borderColor={theme.borderStrong}
                textStyle={styles.removeText}
                leftIcon={<Trash2 size={15} color={theme.errorText} />}
                disabled={busy}
                style={styles.button}
                onPress={() => {
                  setRemoving(entry.id);
                  setError(undefined);
                }}
              />
            </View>
            {removing === entry.id && (
              <View style={styles.confirmation}>
                <AppText accessibilityRole="alert">
                  {t('evesense.archive.removeQuestion')}
                </AppText>
                <View style={styles.actions}>
                  <AppButton
                    testID={`cancel-remove-archive-${entry.id}`}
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
            {expanded && opened && (
              <ArchiveContents
                key={`${opened.entry.id}-${opened.entry.revisionId}-${
                  opened.entry.receiptId ?? ''
                }`}
                data={opened}
                busy={busy}
                onShare={() => {
                  const data = opened;
                  return run('share', data.entry.id, async () => {
                    await Share.share({
                      message: data.messages
                        .map(
                          message =>
                            `${message.timestamp} · ${message.role}\n${message.text}`,
                        )
                        .join('\n\n'),
                    });
                  });
                }}
                onDrive={id =>
                  run('drive', entry.id, async () => {
                    await Linking.openURL(
                      `https://drive.google.com/file/d/${encodeURIComponent(
                        id,
                      )}/view`,
                    );
                  })
                }
              />
            )}
          </View>
        );
      })}
      {results.length > limit && (
        <AppButton
          testID="archive-show-more"
          title={t('evesense.archive.showMore')}
          variant="outline"
          onPress={() => setLimit(value => value + ARCHIVE_PAGE_SIZE)}
        />
      )}
      {limit > ARCHIVE_PREVIEW_SIZE && (
        <AppButton
          testID="archive-show-less"
          title={t('evesense.archive.showLess')}
          variant="ghost"
          onPress={() => setLimit(ARCHIVE_PREVIEW_SIZE)}
        />
      )}
      <AppButton
        testID="archive-about"
        title={t('evesense.archive.aboutStorage')}
        variant="ghost"
        size="sm"
        style={styles.infoButton}
        textStyle={styles.secondary}
        leftIcon={<Info size={15} color={theme.textSecondary} />}
        accessibilityState={{ expanded: showInfo }}
        onPress={() => setShowInfo(value => !value)}
      />
      {showInfo && (
        <View style={styles.notice}>
          <AppText style={styles.secondary}>
            {t('evesense.archive.galleryHint')}
          </AppText>
          <AppText style={styles.secondary}>
            {t('evesense.archive.localHint')}
          </AppText>
          <AppText style={styles.secondary}>
            {t('evesense.archive.cloudHint')}
          </AppText>
        </View>
      )}
    </AppCard>
  );
}
