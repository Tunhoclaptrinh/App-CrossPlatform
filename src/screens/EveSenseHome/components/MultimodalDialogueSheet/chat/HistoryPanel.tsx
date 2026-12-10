import React, { useEffect, useState } from 'react';
import { TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FileText, Pin, PinOff, Trash2 } from 'lucide-react-native';
import { AppText } from '@/components';
import { captureDrafts, type SavedCapture } from '@/services/evesense/captureDrafts';
import { Chip, IconButton, Panel, Rows } from './parts';
import type { ChatStyles } from './styles';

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
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const shown = entries.filter(
    entry =>
      (filter === 'all' || (filter === 'pinned' ? entry.pinned : entry.status === filter)) &&
      entry.note.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <Panel styles={styles} full title={t('evesense.chat.history.title')} closeLabel={t('evesense.chat.close')} onClose={onClose} testID="history-panel">
      <TextInput
        testID="drafts-search"
        value={query}
        onChangeText={setQuery}
        placeholder={t('evesense.chat.history.search')}
        placeholderTextColor={styles.placeholder}
        style={styles.textField}
      />
      <View style={styles.wrapRow}>
        {(['all', 'draft', 'sent', 'pinned'] as const).map(id => (
          <Chip key={id} testID={`drafts-filter-${id}`} styles={styles} label={t(`evesense.chat.history.${id}`)} selected={filter === id} onPress={() => setFilter(id)} />
        ))}
      </View>
      {shown.length === 0 && <AppText style={styles.centerText}>{t('evesense.chat.history.empty')}</AppText>}
      {shown.map(entry => (
        <View key={entry.id} style={styles.between}>
          <View style={styles.flex}>
            <Rows
              styles={styles}
              rows={[
                {
                  key: entry.id,
                  testID: `drafts-open-${entry.id}`,
                  icon: FileText,
                  title: captureTitle(entry, t('evesense.chat.history.untitled')),
                  subtitle: `${t(`evesense.chat.history.${entry.status}`)} · ${new Date(entry.updatedAt).toLocaleString(i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US')}`,
                  onPress: () => onResume(entry),
                },
              ]}
            />
          </View>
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
            onPress={() => captureDrafts.remove(entry.id)}
          />
        </View>
      ))}
      <AppText style={styles.centerText}>{t('evesense.chat.history.localNote')}</AppText>
      {onOpenActivity && <Chip styles={styles} label={t('evesense.chat.openActivity')} onPress={onOpenActivity} />}
    </Panel>
  );
};
