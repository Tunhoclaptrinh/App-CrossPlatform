import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AudioLines,
  Camera,
  CodeXml,
  Ear,
  FileText,
  Image as ImageIcon,
  MapPin,
  Mic,
  Ellipsis,
  ScanText,
  WandSparkles,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import { SLASH_COMMANDS } from '@/services/evesense/captureText';
import type { EveSenseTemplateId } from '@/types/evesense';
import { Panel, Rows, type RowSpec } from './parts';
import { TEMPLATE_ICONS } from './SlashMenu';
import type { ChatStyles } from './styles';

export interface AttachAction {
  id: 'camera' | 'photos' | 'document' | 'record' | 'dictate' | 'handsFree' | 'scan' | 'location' | 'advanced';
  disabled?: boolean;
}

export type AttachView = 'main' | 'voice' | 'templates' | 'other';

const ACTIONS: Record<AttachAction['id'], { icon: LucideIcon; testID: string; label: string }> = {
  camera: { icon: Camera, testID: 'pick-camera', label: 'evesense.nativeMedia.camera' },
  photos: { icon: ImageIcon, testID: 'pick-photos', label: 'evesense.nativeMedia.photos' },
  document: { icon: FileText, testID: 'pick-document', label: 'evesense.nativeMedia.document' },
  record: { icon: Mic, testID: 'attach-record', label: 'evesense.chat.record' },
  dictate: { icon: AudioLines, testID: 'dictate-speech', label: 'evesense.chat.attach.dictate' },
  handsFree: { icon: Ear, testID: 'attach-hands-free', label: 'evesense.handsFree.title' },
  scan: { icon: ScanText, testID: 'attach-scan', label: 'evesense.chat.attach.scan' },
  location: { icon: MapPin, testID: 'attach-location', label: 'evesense.chat.attach.location' },
  advanced: { icon: CodeXml, testID: 'advanced-attachment', label: 'evesense.nativeMedia.advanced' },
};

export const AttachPanel: React.FC<{
  styles: ChatStyles;
  actions: AttachAction[];
  view: AttachView;
  onViewChange: (view: AttachView) => void;
  hasContent: boolean;
  onAction: (id: AttachAction['id']) => void;
  onTemplate: (templateId: EveSenseTemplateId) => void;
  onClose: () => void;
  /** Options for what is being written, moved here to keep the composer clean. */
  children?: React.ReactNode;
}> = ({ styles, actions, view, onViewChange, hasContent, onAction, onTemplate, onClose, children }) => {
  const { t } = useTranslation();
  const otherLabel = t(hasContent ? 'evesense.chat.attach.captureOptions' : 'evesense.chat.attach.other');
  const title = view === 'main'
    ? t('evesense.chat.attach.title')
    : view === 'other'
    ? otherLabel
    : t(`evesense.chat.attach.${view}`);
  const actionRows = (ids: AttachAction['id'][]): RowSpec[] => ids.flatMap(id => {
    const action = actions.find(item => item.id === id);
    if (!action) return [];
    const { icon, testID, label } = ACTIONS[id];
    return [{ key: id, icon, testID, title: t(label), disabled: action.disabled, onPress: () => onAction(id) }];
  });
  const voiceActions = actions.filter(action => ['record', 'dictate', 'handsFree'].includes(action.id));
  const mainRows: RowSpec[] = [
    ...(voiceActions.length ? [{
      key: 'voice', icon: Mic, testID: 'attach-voice', title: t('evesense.chat.attach.voice'), chevron: true,
      disabled: voiceActions.every(action => action.disabled), onPress: () => onViewChange('voice'),
    }] : []),
    ...actionRows(['scan', 'location']),
    { key: 'templates', icon: WandSparkles, testID: 'attach-templates', title: t('evesense.chat.attach.templates'), chevron: true, onPress: () => onViewChange('templates') },
    { key: 'other', icon: Ellipsis, testID: 'attach-other', title: otherLabel, chevron: true, onPress: () => onViewChange('other') },
  ];
  return (
    <Panel
      centered
      styles={styles}
      title={title}
      closeLabel={t('evesense.chat.close')}
      onClose={onClose}
      onBack={view !== 'main' ? () => onViewChange('main') : undefined}
      backTestID="attach-back"
      testID="attach-panel"
    >
      {view === 'main' && <>
        <View style={styles.attachTiles}>
          {(['camera', 'photos', 'document'] as const).flatMap(id => {
            const action = actions.find(item => item.id === id);
            if (!action) return [];
            const { disabled } = action;
            const { icon: Icon, testID, label } = ACTIONS[id];
            return (
              <TouchableOpacity
                key={id}
                testID={testID}
                accessibilityRole="button"
                accessibilityLabel={t(label)}
                accessibilityState={{ disabled: Boolean(disabled) }}
                disabled={disabled}
                onPress={() => onAction(id)}
                style={[styles.attachTile, disabled && styles.disabled]}
              >
                <Icon size={24} color={styles.accent} />
                <AppText style={styles.attachTileText}>{t(label)}</AppText>
              </TouchableOpacity>
            );
          })}
        </View>
        <AppText style={styles.centerText}>{t('evesense.nativeMedia.fileLimit')}</AppText>
        <Rows styles={styles} rows={mainRows} />
      </>}
      {view === 'voice' && <Rows styles={styles} rows={actionRows(['record', 'dictate', 'handsFree'])} />}
      {view === 'templates' && <Rows styles={styles} rows={SLASH_COMMANDS.map(item => ({
        key: item.templateId,
        testID: `attach-template-${item.templateId}`,
        icon: TEMPLATE_ICONS[item.templateId] ?? FileText,
        title: t(`evesense.templates.${item.templateId}.title`),
        onPress: () => onTemplate(item.templateId),
      }))} />}
      {view === 'other' && <>
        {children}
        <Rows styles={styles} rows={actionRows(['advanced'])} />
      </>}
    </Panel>
  );
};
