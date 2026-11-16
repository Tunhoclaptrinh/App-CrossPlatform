import React from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppInput } from '../AppInput';
import { AppButton } from '../AppButton';
import type { AppMessageComposerProps } from './types';
import { styles } from './styles';

/** Controlled draft; the caller owns async send/retry and clears text only after success. */
export function AppMessageComposer({
  value,
  inputVariant,
  onChangeText,
  onSend,
  onImagePress,
  onLocationPress,
  busy = false,
  error,
}: AppMessageComposerProps) {
  const { t } = useTranslation();
  return (
    <View style={styles.container}>
      <AppInput
        variant={inputVariant}
        multiline
        maxLength={4000}
        label={t('messaging.message')}
        accessibilityLabel={t('messaging.message')}
        value={value}
        onChangeText={onChangeText}
        error={error}
        disabled={busy}
      />
      <View style={styles.actions}>
        {onImagePress && (
          <AppButton
            title={t('messaging.image')}
            variant="outline"
            onPress={onImagePress}
            disabled={busy}
          />
        )}
        {onLocationPress && (
          <AppButton
            title={t('messaging.location')}
            variant="outline"
            onPress={onLocationPress}
            disabled={busy}
          />
        )}
        <AppButton
          testID="message-send"
          title={t('messaging.send')}
          loading={busy}
          disabled={busy || !value.trim()}
          onPress={() => {
            if (!busy && value.trim()) onSend(value.trim());
          }}
        />
      </View>
    </View>
  );
}
