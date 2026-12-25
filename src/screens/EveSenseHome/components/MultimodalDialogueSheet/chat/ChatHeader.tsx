import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { ChevronDown, History, SlidersHorizontal, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { IconButton } from './parts';
import type { ChatStyles } from './styles';

export interface ChatHeaderProps {
  styles: ChatStyles;
  icon: LucideIcon;
  title: string;
  subtitle: string;
  /** Closing is blocked while a send is in flight. */
  closeDisabled: boolean;
  /** The title opens the template picker only when one can be chosen. */
  titleDisabled: boolean;
  optionsOpen: boolean;
  onClose: () => void;
  onTitlePress: () => void;
  onHistory: () => void;
  onToggleOptions: () => void;
}

/** Top bar of the capture chat: close, task title, history and routing details. */
export const ChatHeader: React.FC<ChatHeaderProps> = ({
  styles,
  icon: TitleIcon,
  title,
  subtitle,
  closeDisabled,
  titleDisabled,
  optionsOpen,
  onClose,
  onTitlePress,
  onHistory,
  onToggleOptions,
}) => {
  const { t } = useTranslation();
  return (
    <View style={styles.header}>
      <IconButton styles={styles} icon={X} testID="cancel-capture" label={t('evesense.router.close')} disabled={closeDisabled} onPress={onClose} />
      <View style={[styles.iconButton, styles.headerTaskIcon]}>
        <TitleIcon size={18} color={styles.accent} />
      </View>
      <TouchableOpacity
        testID="chat-title"
        accessibilityRole="button"
        disabled={titleDisabled}
        style={styles.headerTitle}
        onPress={onTitlePress}
      >
        <View style={styles.titleRow}>
          <AppText testID="detected-intent" accessibilityLiveRegion="polite" style={styles.title} numberOfLines={2}>
            {title}
          </AppText>
          <ChevronDown size={14} color={styles.icon} />
        </View>
        <AppText style={styles.subtitle} numberOfLines={2}>{subtitle}</AppText>
      </TouchableOpacity>
      <IconButton styles={styles} icon={History} testID="chat-history" label={t('evesense.chat.history.title')} onPress={onHistory} />
      <IconButton
        styles={styles}
        icon={SlidersHorizontal}
        testID="chat-routing-details"
        label={t('evesense.router.chatDetails')}
        accessibilityState={{ expanded: optionsOpen }}
        onPress={onToggleOptions}
      />
    </View>
  );
};
