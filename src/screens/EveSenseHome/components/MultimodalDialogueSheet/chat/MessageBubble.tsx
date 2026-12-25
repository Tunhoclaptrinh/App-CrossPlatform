import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Ellipsis } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { IconButton, bubbleText } from './parts';
import type { ChatStyles } from './styles';

export type MessageState = 'confirmed' | 'sent' | 'unsent';

const STATE_KEYS: Record<MessageState, string> = {
  confirmed: 'evesense.chatDraft.confirmedContent',
  sent: 'evesense.chat.thread.sent',
  unsent: 'evesense.chatDraft.unsent',
};

export interface MessageBubbleProps {
  styles: ChatStyles;
  id: string;
  text: string;
  selected: boolean;
  /** Only the newest message shows whether it has been sent. */
  state?: MessageState;
  menuDisabled: boolean;
  onOpenMenu: (id: string) => void;
}

/** One note the user wrote, with its send state and a long-press / "…" menu. */
export const MessageBubble: React.FC<MessageBubbleProps> = ({ styles, id, text, selected, state, menuDisabled, onOpenMenu }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.messageRow}>
      <TouchableOpacity
        activeOpacity={1}
        accessible={false}
        onLongPress={() => onOpenMenu(id)}
        style={[styles.mine, selected && styles.mineSelected]}
      >
        <AppText selectable style={styles.mineText}>{bubbleText(text)}</AppText>
      </TouchableOpacity>
      <View style={styles.messageFooter}>
        {state && <AppText style={styles.muted}>{t(STATE_KEYS[state])}</AppText>}
        <IconButton
          styles={styles}
          icon={Ellipsis}
          testID={`message-menu-${id}`}
          label={t('evesense.chatDraft.messageActions', { text: text.slice(0, 80) })}
          accessibilityState={{ expanded: selected }}
          disabled={menuDisabled}
          compact
          onPress={() => onOpenMenu(id)}
        />
      </View>
    </View>
  );
};
