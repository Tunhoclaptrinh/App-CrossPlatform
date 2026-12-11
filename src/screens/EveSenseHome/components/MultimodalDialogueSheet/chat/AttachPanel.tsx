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
  ScanText,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import { SLASH_COMMANDS } from '@/services/evesense/captureText';
import type { EveSenseTemplateId } from '@/types/evesense';
import { Chip, Panel } from './parts';
import { TEMPLATE_ICONS } from './SlashMenu';
import type { ChatStyles } from './styles';

export interface AttachAction {
  id: 'camera' | 'photos' | 'document' | 'record' | 'dictate' | 'handsFree' | 'scan' | 'location' | 'advanced';
  disabled?: boolean;
}

const ACTIONS: Record<AttachAction['id'], { icon: LucideIcon; testID: string; label: string }> = {
  camera: { icon: Camera, testID: 'pick-camera', label: 'evesense.nativeMedia.camera' },
  photos: { icon: ImageIcon, testID: 'pick-photos', label: 'evesense.nativeMedia.photos' },
  document: { icon: FileText, testID: 'pick-document', label: 'evesense.nativeMedia.document' },
  record: { icon: Mic, testID: 'attach-record', label: 'evesense.chat.record' },
  dictate: { icon: AudioLines, testID: 'dictate-speech', label: 'evesense.chat.dictate' },
  handsFree: { icon: Ear, testID: 'attach-hands-free', label: 'evesense.handsFree.title' },
  scan: { icon: ScanText, testID: 'attach-scan', label: 'evesense.chat.scan' },
  location: { icon: MapPin, testID: 'attach-location', label: 'evesense.chat.location' },
  advanced: { icon: CodeXml, testID: 'advanced-attachment', label: 'evesense.nativeMedia.advanced' },
};

export const AttachPanel: React.FC<{
  styles: ChatStyles;
  actions: AttachAction[];
  onAction: (id: AttachAction['id']) => void;
  onTemplate: (templateId: EveSenseTemplateId) => void;
  onClose: () => void;
}> = ({ styles, actions, onAction, onTemplate, onClose }) => {
  const { t } = useTranslation();
  return (
    <Panel styles={styles} title={t('evesense.chat.addTitle')} closeLabel={t('evesense.chat.close')} onClose={onClose} testID="attach-panel">
      <View style={styles.actions}>
        {actions.map(({ id, disabled }) => {
          const { icon: Icon, testID, label } = ACTIONS[id];
          return (
            <TouchableOpacity
              key={id}
              testID={testID}
              accessibilityRole="button"
              accessibilityLabel={t(label)}
              disabled={disabled}
              onPress={() => onAction(id)}
              style={[styles.action, disabled && styles.disabled]}
            >
              <View style={styles.actionIcon}>
                <Icon size={22} color={styles.accent} />
              </View>
              <AppText style={styles.muted} numberOfLines={1}>{t(label)}</AppText>
            </TouchableOpacity>
          );
        })}
      </View>
      <AppText style={styles.centerText}>{t('evesense.nativeMedia.fileLimit')}</AppText>
      <AppText style={styles.sectionLabel}>{t('evesense.chat.useTemplate')}</AppText>
      <View style={styles.wrapRow}>
        {SLASH_COMMANDS.map(item => (
          <Chip
            key={item.templateId}
            testID={`attach-template-${item.templateId}`}
            styles={styles}
            icon={TEMPLATE_ICONS[item.templateId]}
            label={t(`evesense.templates.${item.templateId}.title`)}
            onPress={() => onTemplate(item.templateId)}
          />
        ))}
      </View>
    </Panel>
  );
};
