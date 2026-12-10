import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CalendarDays, Camera, CornerDownRight, History, Mic, Package, ScanText } from 'lucide-react-native';
import { AppText } from '@/components';
import { SceneBanner } from '@/screens/EveSenseShared/appearance';
import type { SavedCapture } from '@/services/evesense/captureDrafts';
import { Chip } from './parts';
import { captureTitle } from './HistoryPanel';
import type { ChatStyles } from './styles';

export type TileId = 'receipt' | 'voice' | 'stash' | 'schedule' | 'scan' | 'report';

const TILES = [
  { id: 'receipt' as const, icon: Camera },
  { id: 'voice' as const, icon: Mic },
  { id: 'stash' as const, icon: Package },
  { id: 'schedule' as const, icon: CalendarDays },
  { id: 'scan' as const, icon: ScanText },
  { id: 'report' as const, icon: AlertTriangle },
];
const EXAMPLES = ['expense', 'inventory', 'calendar', 'incident'] as const;

export const EmptyState: React.FC<{
  styles: ChatStyles;
  entries: SavedCapture[];
  onTile: (id: TileId) => void;
  onResume: (entry: SavedCapture) => void;
  onReuse: (text: string) => void;
}> = ({ styles, entries, onTile, onResume, onReuse }) => {
  const { t } = useTranslation();
  const unfinished = entries.find(entry => entry.status === 'draft');
  const recent = entries.filter(entry => entry.status === 'sent' && entry.note.trim()).slice(0, 2);
  const untitled = t('evesense.chat.history.untitled');

  return (
    <View style={styles.hero}>
      <SceneBanner title={t('evesense.chat.emptyTitle')} subtitle={t('evesense.router.reviewDescription')} />
      {unfinished && (
        <TouchableOpacity testID="resume-draft" accessibilityRole="button" style={styles.resume} onPress={() => onResume(unfinished)}>
          <History size={18} color={styles.accent} />
          <View style={styles.tileText}>
            <AppText style={styles.strong}>{t('evesense.chat.unfinished')}</AppText>
            <AppText style={styles.muted} numberOfLines={1}>{captureTitle(unfinished, untitled)}</AppText>
          </View>
          <AppText style={styles.link}>{t('evesense.chat.resume')}</AppText>
        </TouchableOpacity>
      )}
      <View style={styles.tiles}>
        {TILES.map(({ id, icon: Icon }) => (
          <TouchableOpacity key={id} testID={`tile-${id}`} accessibilityRole="button" style={styles.tile} onPress={() => onTile(id)}>
            <View style={[styles.iconButton, styles.iconSoft]}>
              <Icon size={18} color={styles.accent} />
            </View>
            <View style={styles.tileText}>
              <AppText style={styles.strong} numberOfLines={1}>{t(`evesense.chat.tiles.${id}.title`)}</AppText>
              <AppText style={styles.muted} numberOfLines={1}>{t(`evesense.chat.tiles.${id}.hint`)}</AppText>
            </View>
          </TouchableOpacity>
        ))}
      </View>
      {recent.length > 0 && (
        <>
          <AppText style={styles.sectionLabel}>{t('evesense.chat.again')}</AppText>
          <View style={styles.wrapRow}>
            {recent.map(entry => (
              <Chip key={entry.id} testID={`again-${entry.id}`} styles={styles} icon={History} label={captureTitle(entry, untitled).slice(0, 32)} onPress={() => onReuse(entry.note)} />
            ))}
          </View>
        </>
      )}
      <AppText style={styles.sectionLabel}>{t('evesense.chat.examples')}</AppText>
      <View style={styles.wrapRow}>
        {EXAMPLES.map(intent => (
          <Chip key={intent} styles={styles} icon={CornerDownRight} label={t(`evesense.router.intents.${intent}`)} onPress={() => onReuse(t(`evesense.router.examples.${intent}`))} />
        ))}
      </View>
    </View>
  );
};
