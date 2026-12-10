import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Archive, EyeOff, Server, Smartphone, Volume2 } from 'lucide-react-native';
import { AppText } from '@/components';
import { useAppStore } from '@/hooks';
import type { AiVoicePersona, AutomationConnection, RoutingMode } from '@/types/evesense';
import { Chip, Panel, Rows, type RowSpec } from './parts';
import type { ChatStyles } from './styles';

const MODES: RoutingMode[] = ['edge_local', 'hybrid_auto', 'cloud_ai'];
const VOICES: AiVoicePersona[] = ['female_warm', 'male_deep', 'synth_modern'];

export const OptionsPanel: React.FC<{
  styles: ChatStyles;
  connections: AutomationConnection[];
  selectedConnectionId?: string;
  local: boolean;
  onSelectDestination?: (id: string) => void;
  stripMetadata?: { value: boolean; onChange: (value: boolean) => void };
  keepArchive?: { value: boolean; onChange: (value: boolean) => void };
  onClose: () => void;
  children?: React.ReactNode;
}> = ({ styles, connections, selectedConnectionId, local, onSelectDestination, stripMetadata, keepArchive, onClose, children }) => {
  const { t } = useTranslation();
  const routingMode = useAppStore(state => state.routingMode);
  const voice = useAppStore(state => state.voiceSettings);

  const destinations: RowSpec[] = onSelectDestination
    ? [
        ...connections
          .filter(item => item.provider !== 'device')
          .map(item => ({
            key: item.id,
            testID: `destination-${item.id}`,
            icon: Server,
            title: item.name,
            checked: !local && selectedConnectionId === item.id,
            onPress: () => onSelectDestination(item.id),
          })),
        {
          key: 'device',
          testID: 'destination-device',
          icon: Smartphone,
          title: t('evesense.chat.deviceOnly'),
          checked: local,
          onPress: () => onSelectDestination('device'),
        },
      ]
    : [];
  const toggles: RowSpec[] = [
    {
      key: 'speak',
      icon: Volume2,
      title: t('evesense.chat.readAloud'),
      toggle: {
        value: voice.autoReadResponses,
        onChange: value => useAppStore.getState().setVoiceSettings({ autoReadResponses: value }),
      },
    },
    ...(stripMetadata ? [{ key: 'strip', icon: EyeOff, title: t('evesense.chat.stripMetadata'), subtitle: t('evesense.chat.stripMetadataHint'), toggle: stripMetadata }] : []),
    ...(keepArchive ? [{ key: 'archive', icon: Archive, title: t('evesense.chat.keepArchive'), toggle: keepArchive }] : []),
  ];

  return (
    <Panel styles={styles} title={t('evesense.chat.options')} closeLabel={t('evesense.chat.close')} onClose={onClose} testID="options-panel">
      {destinations.length > 0 && (
        <>
          <AppText style={styles.sectionLabel}>{t('evesense.chat.destination')}</AppText>
          <Rows styles={styles} rows={destinations} />
        </>
      )}
      <AppText style={styles.sectionLabel}>{t('evesense.chat.processing')}</AppText>
      <View style={styles.wrapRow}>
        {MODES.map(mode => (
          <Chip
            key={mode}
            testID={`mode-${mode}`}
            styles={styles}
            label={t(`evesense.router.modes.${mode}.short`)}
            selected={routingMode === mode}
            onPress={() => useAppStore.getState().setRoutingMode(mode).catch(() => undefined)}
          />
        ))}
      </View>
      <Rows styles={styles} rows={toggles} />
      {voice.autoReadResponses && (
        <View style={styles.wrapRow}>
          {VOICES.map(persona => (
            <Chip
              key={persona}
              testID={`voice-${persona}`}
              styles={styles}
              label={t(`evesense.chat.voices.${persona}`)}
              selected={voice.aiVoice === persona}
              onPress={() => useAppStore.getState().setVoiceSettings({ aiVoice: persona })}
            />
          ))}
        </View>
      )}
      {children}
    </Panel>
  );
};
