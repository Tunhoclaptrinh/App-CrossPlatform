import React from 'react';
import { Pressable, ScrollView, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react-native';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import type { ChatStyles } from './styles';

export interface MessageAction {
  testID: string;
  label: string;
  icon: LucideIcon;
  onPress: () => void;
  danger?: boolean;
}

/** The message lifted over a dimmed chat, with what can be done to it. */
export const MessageMenu: React.FC<{
  styles: ChatStyles;
  text: string;
  actions: MessageAction[];
  disabled: boolean;
  confirmingDelete: boolean;
  onKeep: () => void;
  onDelete: () => void;
  onClose: () => void;
}> = ({ styles, text, actions, disabled, confirmingDelete, onKeep, onDelete, onClose }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.menuOverlay} testID="message-menu">
      <Pressable accessibilityLabel={t('evesense.chat.close')} style={styles.veil} onPress={onClose} />
      <View style={styles.menuStack} pointerEvents="box-none">
        <View style={styles.mine}>
          <AppText style={styles.mineText} numberOfLines={4}>{text}</AppText>
        </View>
        <View style={styles.menu}>
          {confirmingDelete ? (
            <>
              <AppText accessibilityRole="alert" style={styles.centerText}>
                {t('evesense.chatDraft.deleteQuestion')}
              </AppText>
              <View style={styles.buttonRow}>
                <TextLinkButton testID="cancel-delete-message" title={t('evesense.chatDraft.keep')} onPress={onKeep} />
                <AppButton testID="confirm-delete-message" title={t('evesense.chatDraft.delete')} variant="danger" borderRadius={BorderRadius.md} size="sm" disabled={disabled} onPress={onDelete} />
              </View>
            </>
          ) : (
            <ScrollView>
              {actions.map(({ testID, label, icon: Icon, onPress, danger }) => (
                <TouchableOpacity
                  key={testID}
                  testID={testID}
                  accessibilityRole="button"
                  accessibilityState={{ disabled }}
                  disabled={disabled}
                  onPress={onPress}
                  style={styles.menuItem}
                >
                  <AppText style={[styles.menuText, danger && styles.dangerText]}>{label}</AppText>
                  <Icon size={17} color={danger ? styles.danger : styles.icon} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </View>
  );
};
