import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Camera, MapPin, ArrowUp } from 'lucide-react-native';
import { BorderRadius } from '@/constants';
import { useThemeMode } from '@/hooks/useThemeMode';
import { readableAccentColor, readableOnColor } from '@/utils/colorContrast';
import { AppInput } from '../AppInput';
import { AppButton } from '../AppButton';
import { AppText } from '../AppText';
import type { AppMessageComposerProps } from './types';
import { styles, createComposerStyles } from './styles';

/** Controlled draft; the caller owns async send/retry and clears text only after success. */
export function AppMessageComposer({
  value,
  inputVariant,
  compact = false,
  onChangeText,
  onSend,
  onImagePress,
  onLocationPress,
  busy = false,
  error,
}: AppMessageComposerProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const composer = useMemo(() => createComposerStyles(theme), [theme]);
  const send = () => {
    if (!busy && value.trim()) onSend(value.trim());
  };
  if (compact) {
    return (
      <View style={styles.container}>
        <View style={composer.capsule}>
          {onImagePress && (
            <AppButton
              accessibilityLabel={t('messaging.image')}
              leftIcon={<Camera size={20} color={readableAccentColor(theme)} />}
              variant="tonal"
              size="md"
              style={styles.circle}
              borderRadius={BorderRadius.pill}
              disabled={busy}
              onPress={onImagePress}
            />
          )}
          {onLocationPress && (
            <AppButton
              accessibilityLabel={t('messaging.location')}
              leftIcon={<MapPin size={20} color={readableAccentColor(theme)} />}
              variant="tonal"
              size="md"
              style={styles.circle}
              borderRadius={BorderRadius.pill}
              disabled={busy}
              onPress={onLocationPress}
            />
          )}
          <AppInput
            variant="standard"
            multiline
            multilineDensity="compact"
            borderRadius={BorderRadius.pill}
            borderWidth={0}
            backgroundColor="transparent"
            shadow="none"
            containerStyle={styles.compactInput}
            maxLength={4000}
            placeholder={t('messaging.message')}
            accessibilityLabel={t('messaging.message')}
            value={value}
            onChangeText={onChangeText}
            disabled={busy}
          />
          <AppButton
            testID="message-send"
            accessibilityLabel={t('messaging.send')}
            leftIcon={
              <ArrowUp size={20} color={readableOnColor(theme.primary)} />
            }
            size="md"
            style={styles.circle}
            borderRadius={BorderRadius.pill}
            loading={busy}
            disabled={busy || !value.trim()}
            onPress={send}
          />
        </View>
        {!!error && (
          <AppText accessibilityRole="alert" color={theme.errorText}>
            {error}
          </AppText>
        )}
      </View>
    );
  }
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
            leftIcon={<Camera size={20} color={readableAccentColor(theme)} />}
            variant="outline"
            onPress={onImagePress}
            disabled={busy}
          />
        )}
        {onLocationPress && (
          <AppButton
            title={t('messaging.location')}
            leftIcon={<MapPin size={20} color={readableAccentColor(theme)} />}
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
          onPress={send}
        />
      </View>
    </View>
  );
}
