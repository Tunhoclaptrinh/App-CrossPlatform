import React, { useState } from 'react';
import { ScrollView, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CalendarDays, Camera, CornerDownRight, History, Mic, Package, ScanText } from 'lucide-react-native';
import { AppText } from '@/components';
import { SceneBanner } from '@/screens/EveSenseShared/appearance';
import type { SavedCapture } from '@/services/evesense/captureDrafts';
import { formatVnd } from '@/services/evesense/captureText';
import { Chip, INTENT_ICONS } from './parts';
import { captureTitle } from './HistoryPanel';
import type { ChatStyles } from './styles';
import { localeTag } from '@/utils/localeTag';

export type TileId = 'receipt' | 'voice' | 'stash' | 'schedule' | 'scan' | 'report';

const TILES = [
  { id: 'receipt' as const, icon: Camera },
  { id: 'voice' as const, icon: Mic },
  { id: 'stash' as const, icon: Package },
  { id: 'schedule' as const, icon: CalendarDays },
  { id: 'scan' as const, icon: ScanText },
  { id: 'report' as const, icon: AlertTriangle },
];
/** Intents that have a readable task name; 'auto' (unclassified) does not. */
const INTENT_NAMED = new Set<string>(['expense', 'inventory', 'calendar', 'incident']);
const EXAMPLES = ['expense', 'inventory', 'calendar', 'incident'] as const;

export const EmptyState: React.FC<{
  styles: ChatStyles;
  entries: SavedCapture[];
  onTile: (id: TileId) => void;
  onResume: (entry: SavedCapture) => void;
  onReuse: (text: string) => void;
  /** In the chat with the flow picker: the user's tasks, so they know where notes can go. */
  tasks?: { id: string; name: string; description?: string }[];
  onTask?: (id: string) => void;
  subtitle?: string;
}> = ({ styles, entries, onTile, onResume, onReuse, tasks = [], onTask, subtitle }) => {
  const { t, i18n } = useTranslation();
  const [ideas, setIdeas] = useState(false);
  const unfinished = entries.find(entry => entry.status === 'draft');
  // Newest first: the same capture sent twice is one choice.
  const seen = new Set<string>();
  const recent = entries
    .filter(entry => {
      const key = `${entry.intent}|${entry.note.trim().toLowerCase()}`;
      if (entry.status !== 'sent' || !entry.note.trim() || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 3);
  const untitled = t('evesense.chat.history.untitled');
  const locale = localeTag(i18n.language);
  const again = (entry: SavedCapture) => {
    const text = captureTitle(entry, untitled);
    const short = text.length > 24 ? `${text.slice(0, 23)}…` : text;
    const task = INTENT_NAMED.has(entry.intent) ? `${t(`evesense.router.intents.${entry.intent}`)} · ` : '';
    return `${task}${short}${entry.fields.amount ? ` · ${formatVnd(Number(entry.fields.amount))}` : ''}`;
  };
  /** The same capture as before, except where it was made. */
  const repeat = (entry: SavedCapture) => onResume({ ...entry, fields: { ...entry.fields, location: undefined } });

  return (
    <View style={styles.hero}>
      <SceneBanner title={t('evesense.chat.emptyTitle')} subtitle={subtitle ?? t('evesense.router.reviewDescription')} />
      {unfinished && (
        <TouchableOpacity testID="resume-draft" accessibilityRole="button" style={styles.resume} onPress={() => onResume(unfinished)}>
          <View style={styles.rowIcon}>
            <History size={17} color={styles.accent} />
          </View>
          <View style={styles.tileText}>
            <AppText style={styles.strong} numberOfLines={1}>
              {t('evesense.chat.unfinishedAt', { time: new Date(unfinished.updatedAt).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) })}
            </AppText>
            <AppText style={styles.muted} numberOfLines={1}>{captureTitle(unfinished, untitled)}</AppText>
          </View>
          <AppText style={styles.link}>{t('evesense.chat.resume')}</AppText>
        </TouchableOpacity>
      )}
      {recent.length > 0 && (
        <>
          <AppText style={styles.sectionLabel}>{t('evesense.chat.again')}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.rail} contentContainerStyle={styles.railRow}>
            {recent.map(entry => (
              <Chip key={entry.id} testID={`again-${entry.id}`} styles={styles} icon={INTENT_ICONS[entry.intent] ?? History} label={again(entry)} onPress={() => repeat(entry)} />
            ))}
          </ScrollView>
        </>
      )}
      {tasks.length > 0 && onTask && (
        <>
          <AppText style={styles.sectionLabel}>{t('evesense.chat.yourFlows')}</AppText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.rail} contentContainerStyle={styles.railRow}>
            {tasks.map(task => (
              <Chip key={task.id} testID={`flow-${task.id}`} styles={styles} icon={CornerDownRight} label={task.name} onPress={() => onTask(task.id)} />
            ))}
          </ScrollView>
        </>
      )}
      <TouchableOpacity testID="chat-ideas" accessibilityRole="button" accessibilityState={{ expanded: ideas }} style={styles.textAction} onPress={() => setIdeas(value => !value)}>
        <AppText style={styles.link}>{t(ideas ? 'evesense.confirm.hideIdeas' : 'evesense.confirm.ideas')}</AppText>
      </TouchableOpacity>
      {ideas && (
        <>
      <View style={styles.tiles}>
        {TILES.map(({ id, icon: Icon }) => (
          <TouchableOpacity key={id} testID={`tile-${id}`} accessibilityRole="button" style={styles.tile} onPress={() => onTile(id)}>
            <View style={[styles.iconButton, styles.iconSoft]}>
              <Icon size={18} color={styles.accent} />
            </View>
            <View style={styles.tileCopy}>
              <AppText style={styles.strong} numberOfLines={1}>{t(`evesense.chat.tiles.${id}.title`)}</AppText>
              <AppText style={styles.muted} numberOfLines={1}>{t(`evesense.chat.tiles.${id}.hint`)}</AppText>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      <AppText style={styles.sectionLabel}>{t('evesense.chat.examples')}</AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.rail} contentContainerStyle={styles.railRow}>
        {EXAMPLES.map(intent => (
          <Chip key={intent} styles={styles} icon={CornerDownRight} label={t(`evesense.router.intents.${intent}`)} onPress={() => onReuse(t(`evesense.router.examples.${intent}`))} />
        ))}
      </ScrollView>
        </>
      )}
    </View>
  );
};
