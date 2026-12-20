import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, HardDriveDownload, EyeOff, SendHorizontal, Split, Wifi, Server } from 'lucide-react-native';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import type { AutomationConnection } from '@/types/evesense';
import { Panel, Rows, type RowSpec } from './parts';
import type { ChatStyles } from './styles';
import { localeTag } from '@/utils/localeTag';

export interface ScheduleChoice {
  at?: string;
  wifiOnly?: boolean;
}

/** "Tonight" moves to tomorrow once 20:00 has passed. */
export const sendTimes = (now = new Date()) => {
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  const tonight = new Date(now);
  tonight.setHours(20, 0, 0, 0);
  if (tonight <= now) tonight.setDate(tonight.getDate() + 1);
  const morning = new Date(now);
  morning.setDate(morning.getDate() + 1);
  morning.setHours(8, 0, 0, 0);
  return { inOneHour, tonight, morning };
};

export const SendPanel: React.FC<{
  styles: ChatStyles;
  destination: string;
  connections: AutomationConnection[];
  canSend: boolean;
  canCloud: boolean;
  onNow: () => void;
  onLocal?: () => void;
  onMasked: () => void;
  onSchedule?: (choice: ScheduleChoice) => void;
  onMany?: (connectionIds: string[]) => void;
  onClose: () => void;
}> = ({ styles, destination, connections, canSend, canCloud, onNow, onLocal, onMasked, onSchedule, onMany, onClose }) => {
  const { t, i18n } = useTranslation();
  const locale = localeTag(i18n.language);
  const [view, setView] = useState<'main' | 'time' | 'many'>('main');
  const [chosen, setChosen] = useState<string[]>([]);
  const times = sendTimes();
  const cloudRows = canSend && canCloud;

  const rows: RowSpec[] =
    view === 'time'
      ? (['inOneHour', 'tonight', 'morning'] as const).map(id => ({
          key: id,
          testID: `send-at-${id}`,
          icon: Clock,
          title: t(`evesense.chat.send.${id}`),
          subtitle: times[id].toLocaleString(locale, { weekday: 'short', hour: '2-digit', minute: '2-digit' }),
          onPress: () => onSchedule?.({ at: times[id].toISOString() }),
        }))
      : view === 'many'
        ? connections.map(connection => ({
            key: connection.id,
            testID: `send-many-${connection.id}`,
            icon: Server,
            title: connection.name,
            radio: true,
            checked: chosen.includes(connection.id),
            onPress: () =>
              setChosen(current =>
                current.includes(connection.id) ? current.filter(id => id !== connection.id) : [...current, connection.id],
              ),
          }))
        : [
            { key: 'now', testID: 'send-now', icon: SendHorizontal, title: t('evesense.chat.send.now'), subtitle: destination, disabled: !canSend, onPress: onNow },
            ...(onSchedule
              ? [
                  { key: 'later', testID: 'send-later', icon: Clock, title: t('evesense.chat.send.later'), subtitle: t('evesense.chat.send.laterHint', { time: times.tonight.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' }) }), disabled: !cloudRows, onPress: () => setView('time') },
                  { key: 'wifi', testID: 'send-wifi', icon: Wifi, title: t('evesense.chat.send.wifi'), subtitle: t('evesense.chat.send.queueHint'), disabled: !cloudRows, onPress: () => onSchedule({ wifiOnly: true }) },
                ]
              : []),
            ...(onMany && connections.length > 1
              ? [{ key: 'many', testID: 'send-many', icon: Split, title: t('evesense.chat.send.many'), subtitle: t('evesense.chat.send.manyHint'), disabled: !cloudRows, onPress: () => setView('many') }]
              : []),
            ...(onLocal ? [{ key: 'local', testID: 'send-local', icon: HardDriveDownload, title: t('evesense.chat.send.local'), subtitle: t('evesense.chat.send.localHint'), disabled: !canSend, onPress: onLocal }] : []),
            { key: 'masked', testID: 'send-masked', icon: EyeOff, title: t('evesense.chat.send.masked'), subtitle: t('evesense.chat.send.maskedHint'), disabled: !canSend, onPress: onMasked },
          ];

  return (
    <Panel centered styles={styles} textClose title={t('evesense.chat.send.title')} closeLabel={t('evesense.chat.close')} onClose={onClose} testID="send-panel">
      {view !== 'main' && (
        <TextLinkButton testID="send-back" title={t('evesense.chat.send.back')} icon={ArrowLeft} onPress={() => setView('main')} />
      )}
      <Rows styles={styles} rows={rows} />
      {view === 'main' && !canCloud && <AppText style={styles.centerText}>{t('evesense.chat.send.deviceMode')}</AppText>}
      {view === 'many' && (
        <AppButton
          testID="send-many-confirm"
          borderRadius={BorderRadius.md}
          style={styles.primaryButton}
          title={t('evesense.chat.send.manyConfirm', { count: chosen.length })}
          disabled={chosen.length === 0}
          onPress={() => onMany?.(chosen)}
        />
      )}
      {view === 'time' && <AppText style={styles.centerText}>{t('evesense.chat.send.appMustRun')}</AppText>}
    </Panel>
  );
};
