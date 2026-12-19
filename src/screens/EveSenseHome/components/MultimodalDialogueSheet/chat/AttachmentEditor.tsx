import React from 'react';
import { TextInput, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppText } from '@/components';
import { TextLinkButton } from '@/screens/EveSenseShared/TextLinkButton';
import { parseImageDataUri, type ImageAttachment } from '@/services/evesense/media';
import type { ChatStyles } from './styles';

export interface AttachmentEditorProps {
  styles: ChatStyles;
  value: string;
  error: boolean;
  disabled: boolean;
  onChange: (value: string) => void;
  onUse: (image: ImageAttachment) => void;
  onInvalid: () => void;
}

/** Paste a base64 data URI to attach an image by hand. */
export const AttachmentEditor: React.FC<AttachmentEditorProps> = ({ styles, value, error, disabled, onChange, onUse, onInvalid }) => {
  const { t } = useTranslation();
  return (
    <View style={styles.draftCard}>
      <AppText style={styles.strong}>{t('evesense.router.attachTitle')}</AppText>
      <AppText style={styles.muted}>{t('evesense.router.attachDescription')}</AppText>
      <TextInput
        testID="attachment-data-uri"
        accessibilityLabel={t('evesense.router.attachTitle')}
        value={value}
        onChangeText={onChange}
        placeholder="data:image/jpeg;base64,…"
        placeholderTextColor={styles.placeholder}
        autoCapitalize="none"
        autoCorrect={false}
        multiline
        style={[styles.textField, styles.multiline]}
        editable={!disabled}
      />
      {error && (
        <AppText accessibilityRole="alert" style={styles.error}>{t('evesense.router.imageError')}</AppText>
      )}
      <TextLinkButton
        testID="use-attached-image"
        title={t('evesense.router.useImage')}
        disabled={disabled}
        onPress={() => {
          const parsed = parseImageDataUri(value);
          if (parsed) onUse(parsed);
          else onInvalid();
        }}
      />
    </View>
  );
};
