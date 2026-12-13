import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Mic, MicOff, Volume2, X } from 'lucide-react-native';
import { AppButton, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale, TextLinkButton } from '@/screens/EveSenseShared';
import { JadeRabbit, SceneBackdrop } from '@/screens/EveSenseShared/appearance';
import { createHandsFreeStyles, createPulseStyle } from './styles';
import { useSmartSpeaker } from './useSmartSpeaker';
import type { SpeakerReview } from './speakerCommands';

export interface HandsFreeSheetProps {
  visible: boolean;
  offline: boolean;
  /** The reply just given, kept in sight while listening for the next turn. */
  reply?: string;
  onClose: () => void;
  /** Opens the normal review sheet; nothing is sent from here. */
  onReview: (transcript: string, review?: SpeakerReview) => void;
  onOpenActivity?: () => void;
}

export const HandsFreeSheet: React.FC<HandsFreeSheetProps> = ({ visible, offline, reply, onClose, onReview, onOpenActivity }) => {
  const { t } = useTranslation();
  const { theme, isDark, reduceMotion, radiusTokens } = useThemeMode();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createHandsFreeStyles(theme, radiusTokens, insets, isDark), [theme, radiusTokens, insets, isDark]);
  const voice = useSmartSpeaker({ active: visible, offline, reply, onClose, onReview, onOpenActivity });
  const pulse = useRef(new Animated.Value(0)).current;
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!visible) setSeconds(0);
  }, [visible]);
  // Time spent in this conversation; it stands still while the microphone is off.
  useEffect(() => {
    if (!visible || !voice.listening) return;
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [visible, voice.listening]);
  const elapsed = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

  useEffect(() => {
    if (!visible || !voice.listening || reduceMotion) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [visible, voice.listening, reduceMotion, pulse]);

  const ringStyle = useMemo(
    () => createPulseStyle(pulse),
    [pulse],
  );

  const status = t(`evesense.speaker.states.${voice.phase}`);
  const StateIcon = voice.phase === 'speaking' ? Volume2 : voice.listening ? Mic : MicOff;

  return (
    <Modal visible={visible} animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={voice.close}>
      <View style={styles.root} testID="hands-free">
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <AppText style={styles.title}>{t('evesense.handsFree.title')}</AppText>
            <AppText testID="hands-free-phase" style={styles.status} accessibilityLiveRegion="polite">{status}</AppText>
          </View>
          <PressableScale testID="hands-free-close" accessibilityLabel={t('evesense.handsFree.close')} onPress={voice.close} style={styles.close}>
            <X size={22} color={theme.textSecondary} />
          </PressableScale>
        </View>

        <View style={styles.stage}>
          <SceneBackdrop scene="moon" isDark />
          <Animated.View style={[styles.ring, ringStyle]} />
          <PressableScale testID="hands-free-wake" accessibilityRole="button" accessibilityLabel={t('evesense.speaker.tapToWake')}
            disabled={voice.phase === 'understanding' || voice.phase === 'speaking'} onPress={voice.wake} style={styles.orb}>
            <JadeRabbit size={104} orbColor={theme.primary} />
            <StateIcon size={24} color={theme.primary} />
          </PressableScale>
        </View>

        <ScrollView style={styles.transcriptBox} contentContainerStyle={styles.transcriptContent}>
          {reply ? (
            <View testID="hands-free-reply" style={styles.replyBox}>
              <AppText style={styles.label}>{t('evesense.handsFree.lastReply')}</AppText>
              <AppText style={styles.reply} numberOfLines={4}>{reply}</AppText>
            </View>
          ) : null}
          {voice.text ? <AppText style={styles.label}>{t('evesense.handsFree.youSaid')}</AppText> : null}
          <AppText testID="hands-free-transcript" style={voice.text ? styles.transcript : styles.placeholder}>
            {voice.text ? `“${voice.text}”` : t('evesense.speaker.tapToWake')}
          </AppText>
          {voice.message ? <AppText testID="hands-free-prompt" style={styles.reply} accessibilityLiveRegion="polite">{voice.message}</AppText> : null}
          {voice.error ? <AppText style={styles.error} accessibilityRole="alert">{t(`evesense.nativeMedia.errors.${voice.error}`, { defaultValue: t('evesense.nativeMedia.errors.captureFailed') })}</AppText> : null}
          {voice.listening ? <AppText testID="hands-free-listening" style={styles.label}>{t('evesense.handsFree.listeningTimed', { time: elapsed })}</AppText> : null}
        </ScrollView>

        <AppText style={styles.footnote}>{t('evesense.handsFree.footnote')}</AppText>
        <AppButton
          title={t('evesense.handsFree.review')}
          testID="hands-free-review"
          disabled={!voice.text || voice.phase === 'understanding' || Boolean(voice.pending && voice.pending.kind !== 'review')}
          onPress={voice.review}
        />
        <View style={styles.links}>
          <TextLinkButton testID="hands-free-stop" title={t('evesense.handsFree.stop')} icon={MicOff} onPress={voice.pause} />
          <TextLinkButton testID="hands-free-resume" title={t('evesense.handsFree.resume')} icon={Mic} onPress={voice.wake} />
          <TextLinkButton testID="hands-free-examples" title={t('evesense.speaker.showExamples')} onPress={voice.examples} />
        </View>
      </View>
    </Modal>
  );
};
