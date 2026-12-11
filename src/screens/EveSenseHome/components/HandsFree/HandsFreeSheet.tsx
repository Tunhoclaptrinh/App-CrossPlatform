import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import { AppButton, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import { JadeRabbit, SceneBackdrop } from '@/screens/EveSenseShared/appearance';
import { createHandsFreeStyles } from './styles';
import { useHandsFree } from './useHandsFree';

export interface HandsFreeSheetProps {
  visible: boolean;
  offline: boolean;
  /** The reply just given, kept in sight while listening for the next turn. */
  reply?: string;
  onClose: () => void;
  /** Opens the normal review sheet; nothing is sent from here. */
  onReview: (transcript: string) => void;
}

export const HandsFreeSheet: React.FC<HandsFreeSheetProps> = ({ visible, offline, reply, onClose, onReview }) => {
  const { t, i18n } = useTranslation();
  const { theme, isDark, reduceMotion, radiusTokens } = useThemeMode();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createHandsFreeStyles(theme, radiusTokens, insets, isDark), [theme, radiusTokens, insets, isDark]);
  const voice = useHandsFree({
    active: visible,
    offline,
    locale: i18n.language.startsWith('vi') ? 'vi-VN' : 'en-US',
    onCommand: (command, text) => {
      if (command === 'discard' || !text) onClose();
      else onReview(text);
    },
  });
  const pulse = useRef(new Animated.Value(0)).current;
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!visible) setSeconds(0);
  }, [visible]);
  // Time spent in this conversation; it stands still while the microphone is off.
  useEffect(() => {
    if (!visible || voice.paused) return;
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, [visible, voice.paused]);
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
    () => ({
      opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
      transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
    }),
    [pulse],
  );

  const status = voice.error
    ? t(`evesense.nativeMedia.errors.${voice.error}`, {
        defaultValue: t('evesense.nativeMedia.errors.captureFailed'),
      })
    : voice.paused
      ? t('evesense.handsFree.paused')
      : voice.listening
        ? t('evesense.handsFree.listeningTimed', { time: elapsed })
        : t('evesense.handsFree.preparing');

  return (
    <Modal visible={visible} animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      <View style={styles.root} testID="hands-free">
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <AppText style={styles.title}>{t('evesense.handsFree.title')}</AppText>
            <AppText style={styles.status} accessibilityLiveRegion="polite">{status}</AppText>
          </View>
          <PressableScale testID="hands-free-close" accessibilityLabel={t('evesense.handsFree.close')} onPress={onClose} style={styles.close}>
            <X size={22} color={theme.textSecondary} />
          </PressableScale>
        </View>

        <View style={styles.stage}>
          <SceneBackdrop scene="moon" isDark />
          <Animated.View style={[styles.ring, ringStyle]} />
          <View style={styles.orb}>
            <JadeRabbit size={104} orbColor={theme.primary} />
          </View>
        </View>

        <ScrollView style={styles.transcriptBox} contentContainerStyle={styles.transcriptContent}>
          {voice.transcript ? (
            <AppText style={styles.label}>{t('evesense.handsFree.youSaid')}</AppText>
          ) : reply ? (
            <View testID="hands-free-reply" style={styles.replyBox}>
              <AppText style={styles.label}>{t('evesense.handsFree.lastReply')}</AppText>
              <AppText style={styles.reply} numberOfLines={4}>{reply}</AppText>
            </View>
          ) : null}
          <AppText testID="hands-free-transcript" style={voice.transcript ? styles.transcript : styles.placeholder}>
            {voice.transcript ? `“${voice.transcript}”` : t('evesense.handsFree.hint')}
          </AppText>
        </ScrollView>

        <AppText style={styles.footnote}>{t('evesense.handsFree.footnote')}</AppText>
        <AppButton
          title={t('evesense.handsFree.review')}
          disabled={!voice.transcript}
          onPress={() => onReview(voice.transcript)}
        />
        <AppButton
          title={t(voice.paused ? 'evesense.handsFree.resume' : 'evesense.handsFree.stop')}
          variant="outline"
          onPress={voice.paused ? voice.resume : voice.pause}
        />
      </View>
    </Modal>
  );
};
