import React, { useEffect, useState } from 'react';
import { TextInput, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Pin, PinOff, Search, Trash2 } from 'lucide-react-native';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { captureDrafts, type SavedCapture } from '@/services/evesense/captureDrafts';
import { formatVnd } from '@/services/evesense/captureText';
import { Chip, IconButton, INTENT_ICONS, Panel, TextTabs } from './parts';
import type { ChatStyles } from './styles';
import { localeTag } from '@/utils/localeTag';

type Filter = 'all' | 'draft' | 'sent' | 'pinned';

export function useSavedCaptures() {
  const [entries, setEntries] = useState<SavedCapture[]>([]);
  useEffect(() => {
    let alive = true;
    const load = () =>
      captureDrafts
        .list()
        .then(value => alive && setEntries(value))
        .catch(() => undefined);
    load();
    const unsubscribe = captureDrafts.subscribe(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);
  return entries;
}

export const captureTitle = (entry: SavedCapture, fallback: string) =>
  entry.note.split('\n')[0].slice(0, 60) || fallback;

export const HistoryPanel: React.FC<{
  styles: ChatStyles;
  entries: SavedCapture[];
  onResume: (entry: SavedCapture) => void;
  onOpenActivity?: () => void;
  onClose: () => void;
}> = ({ styles, entries, onResume, onOpenActivity, onClose }) => {
  const { t, i18n } = useTranslation();
  const locale = localeTag(i18n.language);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [removing, setRemoving] = useState<string>();
  const shown = entries.filter(
    entry =>
      (filter === 'all' || (filter === 'pinned' ? entry.pinned : entry.status === filter)) &&
      entry.note.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const when = (iso: string) => {
    const date = new Date(iso);
    return date.toDateString() === new Date().toDateString()
      ? date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
      : date.toLocaleDateString(locale, { day: '2-digit', month: '2-digit' });
  };
  const subtitle = (entry: SavedCapture) =>
    [
      when(entry.updatedAt),
      entry.fields.amount ? formatVnd(Number(entry.fields.amount)) : '',
      entry.image ? t('evesense.chat.photoCount', { count: 1 }) : '',
    ]
      .filter(Boolean)
      .join(' · ');
  const tag = (entry: SavedCapture) =>
    t(
      entry.status === 'draft'
        ? 'evesense.chat.history.draft'
        : entry.delivery === 'local'
        ? 'evesense.chat.history.onDevice'
        : entry.delivery === 'queued'
        ? 'evesense.chat.history.queued'
        : 'evesense.chat.history.sent',
    );

  return (
    <Panel styles={styles} full title={t('evesense.chat.history.title')} closeLabel={t('evesense.chat.close')} onClose={onClose} testID="history-panel">
      <View style={styles.searchBar}>
        <Search size={18} color={styles.icon} />
        <TextInput
          testID="drafts-search"
          value={query}
          onChangeText={setQuery}
          placeholder={t('evesense.chat.history.search')}
          placeholderTextColor={styles.placeholder}
          style={styles.searchInput}
        />
      </View>
      <TextTabs<Filter>
        styles={styles}
        value={filter}
        onChange={setFilter}
        options={(['all', 'draft', 'sent', 'pinned'] as const).map(value => ({ value, label: t(`evesense.chat.history.${value === 'sent' ? 'finished' : value}`) }))}
      />
      {shown.length === 0 && <AppText style={styles.centerText}>{t('evesense.chat.history.empty')}</AppText>}
      {(['draft', 'sent'] as const).map(status => {
        const group = shown.filter(entry => entry.status === status);
        if (!group.length) return null;
        return (
          <React.Fragment key={status}>
            <AppText style={styles.sectionLabel}>{t(status === 'draft' ? 'evesense.chat.history.open' : 'evesense.chat.history.finished')}</AppText>
            <View style={styles.group}>
              {group.map((entry, index) => {
                const Icon = INTENT_ICONS[entry.intent] ?? INTENT_ICONS.auto;
                const title = captureTitle(entry, t('evesense.chat.history.untitled'));
                return (
                  <View key={entry.id} style={index < group.length - 1 ? styles.rowDivider : undefined}>
                    <View style={styles.fieldRow}>
                      <TouchableOpacity testID={`drafts-open-${entry.id}`} accessibilityRole="button" style={styles.rowMain} onPress={() => onResume(entry)}>
                        <View style={styles.rowIcon}>
                          <Icon size={17} color={styles.accent} />
                        </View>
                        <View style={styles.rowText}>
                          <AppText style={styles.strong} numberOfLines={1}>{title}</AppText>
                          <AppText style={styles.muted} numberOfLines={1}>{subtitle(entry)}</AppText>
                          <AppText style={[styles.rowTag, status === 'sent' && styles.rowTagDone]}>{tag(entry)}</AppText>
                        </View>
                      </TouchableOpacity>
                      <IconButton
                        styles={styles}
                        testID={`drafts-pin-${entry.id}`}
                        icon={entry.pinned ? PinOff : Pin}
                        label={t(entry.pinned ? 'evesense.chat.unpin' : 'evesense.chat.pin')}
                        onPress={() => captureDrafts.togglePin(entry.id)}
                      />
                      <IconButton
                        styles={styles}
                        testID={`drafts-delete-${entry.id}`}
                        icon={Trash2}
                        tone="danger"
                        label={t('evesense.chatDraft.delete')}
                        onPress={() => setRemoving(entry.id)}
                      />
                    </View>
                    {removing === entry.id && (
                      <View style={styles.buttonRow}>
                        <TextLinkButton testID={`drafts-keep-${entry.id}`} title={t('evesense.chatDraft.keep')} onPress={() => setRemoving(undefined)} />
                        <AppButton
                          testID={`drafts-confirm-delete-${entry.id}`}
                          title={t('evesense.chatDraft.delete')}
                          variant="danger"
                          borderRadius={BorderRadius.md}
                          size="sm"
                          onPress={() => {
                            setRemoving(undefined);
                            captureDrafts.remove(entry.id);
                          }}
                        />
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          </React.Fragment>
        );
      })}
      <AppText style={styles.centerText}>{t('evesense.chat.history.localNote')}</AppText>
      {onOpenActivity && <Chip styles={styles} label={t('evesense.chat.openActivity')} onPress={onOpenActivity} />}
    </Panel>
  );
};
