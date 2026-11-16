import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  AppCard,
  AppText,
  AppMessageBubble,
  AppMessageComposer,
  AppInboxItem,
  AppButton,
} from '@/components';
import type { ChatMessage } from '@/types/messaging';
import { styles } from './styles';

export function MessagingPreview() {
  const { t } = useTranslation();
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState<ChatMessage | null>(null);
  const [unread, setUnread] = useState(2);
  return (
    <AppCard>
      <View style={styles.container}>
        <AppText variant="h3">{t('messaging.demoTitle')}</AppText>
        <AppText>{t('messaging.demoDescription')}</AppText>
        <AppInboxItem
          title={t('messaging.demoSender')}
          preview={
            sent?.type === 'text' ? sent.text : t('messaging.demoMessage')
          }
          timeLabel="10:30"
          unreadCount={unread}
          online
          typing={unread === 0}
          onPress={() => setUnread(0)}
        />
        <AppMessageBubble
          message={{
            id: 'demo-incoming',
            type: 'text',
            text: t('messaging.demoMessage'),
            senderId: 'demo-peer',
            createdAt: 1,
            recalled: false,
            reactions: { one: '👍', two: '👍' },
          }}
          own={false}
          senderName={t('messaging.demoSender')}
          timeLabel="10:30"
        />
        {sent && (
          <AppMessageBubble
            message={sent}
            own
            timeLabel="10:31"
            statusLabel={t('messaging.sent')}
            status="sent"
          />
        )}
        <AppMessageComposer
          compact
          value={draft}
          onChangeText={setDraft}
          onSend={text => {
            setSent({
              id: 'demo-outgoing',
              senderId: 'demo-self',
              type: 'text',
              text,
              createdAt: 2,
              recalled: false,
            });
            setDraft('');
          }}
        />
        <AppButton
          title={t('messaging.resetDemo')}
          variant="outline"
          onPress={() => {
            setDraft('');
            setSent(null);
            setUnread(2);
          }}
        />
      </View>
    </AppCard>
  );
}
