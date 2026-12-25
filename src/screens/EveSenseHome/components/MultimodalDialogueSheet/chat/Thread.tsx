import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import type { ChatTurn } from '@/services/evesense/chatTurns';
import { Chip } from './parts';
import type { ChatStyles } from './styles';

/** Exchanges before the capture being written now. */
export const PastTurns: React.FC<{ styles: ChatStyles; turns: ChatTurn[] }> = ({
  styles,
  turns,
}) => (
  <>
    {turns.map(turn => (
      <View key={turn.key} style={styles.turn} testID="past-turn">
        {(turn.messages?.length ? turn.messages : [
          { role: 'user' as const, text: turn.user },
          ...(turn.reply ? [{ role: 'assistant' as const, text: turn.reply }] : []),
        ]).map((message, index) => (
          <View key={index} style={message.role === 'user' ? styles.mine : styles.reply}>
            <AppText selectable style={message.role === 'user' ? styles.mineText : styles.replyText}>
              {message.text}
            </AppText>
          </View>
        ))}
      </View>
    ))}
  </>
);

/** Short answers offered by the workflow; tapping one sends it. */
export const Suggestions: React.FC<{
  styles: ChatStyles;
  items: string[];
  disabled?: boolean;
  onPick: (text: string) => void;
}> = ({ styles, items, disabled, onPick }) =>
  items.length ? (
    <View style={styles.wrapRow}>
      {items.map((item, index) => (
        <Chip
          key={item}
          styles={styles}
          testID={`suggestion-${index}`}
          label={item}
          disabled={disabled}
          onPress={() => onPick(item)}
        />
      ))}
    </View>
  ) : null;

const SLOW_AFTER_MS = 8000;

/** Shown while the destination is working on a reply. */
export const TypingBubble: React.FC<{
  styles: ChatStyles;
  destination: string;
}> = ({ styles, destination }) => {
  const { t } = useTranslation();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.reply, styles.typing]}
      testID="reply-typing"
    >
      <ActivityIndicator size="small" color={styles.accent} />
      <AppText style={styles.replyText}>
        {slow
          ? t('evesense.chat.thread.slow')
          : t('evesense.chat.thread.waiting', { destination })}
      </AppText>
    </View>
  );
};
