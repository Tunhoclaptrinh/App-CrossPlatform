import React from 'react';
import { TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Mic, Smartphone, Square } from 'lucide-react-native';
import { AppText } from '@/components';
import { readableOnColor } from '@/utils';
import type { createStyles } from './styles';
import type { useMicTest } from './useMicTest';
import type { ShakeTestStatus } from './useShakeTest';

export interface TryOutCardProps {
  styles: ReturnType<typeof createStyles>;
  accentColor: string;
  mic: ReturnType<typeof useMicTest>;
  shakeStatus: ShakeTestStatus;
  onShakeTest: () => void;
  /** Name of the task a shake opens; undefined while shake-to-run is off. */
  shakeActionName?: string;
}

/** Real checks of the microphone and the shake sensor; nothing is saved. */
export const TryOutCard: React.FC<TryOutCardProps> = ({
  styles,
  accentColor,
  mic,
  shakeStatus,
  onShakeTest,
  shakeActionName,
}) => {
  const { t } = useTranslation();
  const onAccent = readableOnColor(accentColor);
  const micActive = mic.phase !== 'idle';
  const waiting = shakeStatus === 'waiting';
  const micStatus =
    mic.phase === 'preparing'
      ? 'micPreparing'
      : mic.phase === 'listening'
      ? 'micListening'
      : 'micStart';
  const shakeMessage =
    shakeStatus === 'idle'
      ? undefined
      : shakeStatus === 'waiting'
      ? t('evesense.voiceLab.shakeWaiting')
      : shakeStatus === 'timeout'
      ? t('evesense.voiceLab.shakeTimeout')
      : shakeStatus === 'unavailable'
      ? t('evesense.voiceLab.shakeUnavailable')
      : shakeActionName
      ? t('evesense.voiceLab.shakeDetected', { action: shakeActionName })
      : t('evesense.voiceLab.shakeDetectedOff');
  return (
    <View style={styles.hero}>
      <View style={styles.heroHeading}>
        <AppText style={styles.heroTitle}>
          {t('evesense.voiceLab.title')}
        </AppText>
        <AppText style={styles.heroDescription}>
          {t('evesense.voiceLab.description')}
        </AppText>
      </View>
      <TouchableOpacity
        testID="try-mic"
        accessibilityRole="button"
        accessibilityLabel={t(
          micActive
            ? 'evesense.voiceLab.micStop'
            : 'evesense.voiceLab.micStart',
        )}
        style={styles.heroMic}
        onPress={mic.toggle}
      >
        {micActive ? (
          <Square size={26} color={onAccent} />
        ) : (
          <Mic size={30} color={onAccent} />
        )}
      </TouchableOpacity>
      <AppText style={styles.heroMeta} accessibilityLiveRegion="polite">
        {t(`evesense.voiceLab.${micStatus}`)}
      </AppText>
      {mic.heard ? (
        <View style={styles.heroResult}>
          <AppText style={styles.heroMeta}>
            {t('evesense.voiceLab.heard')}
          </AppText>
          <AppText testID="mic-heard" style={styles.heroResultText}>
            {mic.heard}
          </AppText>
        </View>
      ) : null}
      {mic.error ? (
        <AppText accessibilityRole="alert" style={styles.heroResultText}>
          {t(`evesense.nativeMedia.errors.${mic.error}`, {
            defaultValue: t('evesense.nativeMedia.errors.captureFailed'),
          })}
        </AppText>
      ) : null}
      <TouchableOpacity
        testID="try-shake"
        accessibilityRole="button"
        accessibilityState={{ selected: waiting }}
        style={[styles.heroPill, waiting && styles.heroPillActive]}
        onPress={onShakeTest}
      >
        <Smartphone size={15} color={styles.heroPillText.color} />
        <AppText style={styles.heroPillText}>
          {t(
            waiting ? 'evesense.voiceLab.shakeStop' : 'evesense.voiceLab.shake',
          )}
        </AppText>
      </TouchableOpacity>
      {shakeMessage ? (
        <AppText accessibilityLiveRegion="polite" style={styles.heroResultText}>
          {shakeMessage}
        </AppText>
      ) : null}
    </View>
  );
};
