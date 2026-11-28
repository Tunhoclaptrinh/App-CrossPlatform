import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpRight,
  Camera,
  MessageSquare,
  Mic,
  ScanLine,
} from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import {
  GradientSurface,
  PressableScale,
  tint,
} from '@/screens/EveSenseShared';
import type { SensingProfile } from '../../types';
import { createHeroStyles } from './styles';

export interface CaptureHeroProps {
  profile: SensingProfile;
  automatic: boolean;
  subPrompt: string;
  destinationLabel: string;
  disabled: boolean;
  recordDisabled: boolean;
  isRecording: boolean;
  onViewfinderPress: () => void;
  onCapture: () => void;
  onRecordPressIn: () => void;
  onRecordPressOut: () => void;
  onRecord: () => void;
  onWrite: () => void;
}

/** Dark mesh-gradient capture card tinted by the active profile. */
export const CaptureHero: React.FC<CaptureHeroProps> = ({
  profile,
  automatic,
  subPrompt,
  destinationLabel,
  disabled,
  recordDisabled,
  isRecording,
  onViewfinderPress,
  onCapture,
  onRecordPressIn,
  onRecordPressOut,
  onRecord,
  onWrite,
}) => {
  const { t } = useTranslation();
  const { reduceMotion } = useThemeMode();
  const focused = useIsFocused();
  const styles = useMemo(() => createHeroStyles(profile.color), [profile.color]);
  const halo = useRef(new Animated.Value(0)).current;
  const Icon = profile.icon;

  useEffect(() => {
    // Only breathe while the Capture tab is visible: saves battery and lets the UI go idle.
    if (reduceMotion || !focused) {
      halo.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(halo, {
        toValue: 1,
        duration: 2200,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [focused, halo, reduceMotion]);

  const haloStyle = useMemo(
    () => ({
      opacity: halo.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
      transform: [
        { scale: halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] }) },
      ],
    }),
    [halo],
  );

  return (
    <View style={styles.card}>
      <GradientSurface
        colors={[tint(profile.color, -0.45), tint(profile.color, -0.75), '#04060B']}
        glows={[
          { x: 88, y: 6, radius: 62, color: profile.color, opacity: 0.7 },
          { x: 0, y: 100, radius: 55, color: tint(profile.color, 0.35), opacity: 0.3 },
        ]}
      />

      <View style={styles.topRow}>
        <View style={styles.glassChip}>
          <ScanLine size={13} color={styles.iconColor.color} />
          <AppText style={styles.glassChipText}>
            {profile.id === 'auto'
              ? t('evesense.home.modeAuto')
              : `${t(
                  automatic ? 'evesense.home.modeAuto' : 'evesense.home.modeManual',
                )} · ${profile.label}`}
          </AppText>
        </View>
      </View>

      <Pressable
        disabled={disabled}
        onPress={onViewfinderPress}
        accessibilityRole="button"
        accessibilityLabel={t('evesense.router.openCapture')}
        style={styles.viewfinder}
      >
        <View style={[styles.corner, styles.cornerTL]} />
        <View style={[styles.corner, styles.cornerTR]} />
        <View style={[styles.corner, styles.cornerBL]} />
        <View style={[styles.corner, styles.cornerBR]} />
        <View style={styles.iconStage}>
          <Animated.View style={[styles.halo, haloStyle]} />
          <View key={profile.id} style={styles.glassIcon}>
            <Icon size={30} color={styles.iconColor.color} strokeWidth={1.8} />
          </View>
        </View>
        <AppText style={styles.prompt}>{profile.prompt}</AppText>
        <AppText style={styles.subPrompt}>{subPrompt}</AppText>
        <View style={styles.destinationPill}>
          <ArrowUpRight size={12} color={styles.iconColor.color} />
          <AppText style={styles.destinationText} numberOfLines={1}>
            {destinationLabel}
          </AppText>
        </View>
      </Pressable>

      <PressableScale
        testID="capture-task"
        accessibilityLabel={t('evesense.router.capture')}
        disabled={disabled}
        onPress={onCapture}
        style={[styles.primaryButton, disabled && styles.disabled]}
      >
        <Camera size={20} color={styles.primaryText.color} strokeWidth={2.2} />
        <AppText style={styles.primaryText}>{t('evesense.router.capture')}</AppText>
      </PressableScale>

      <View style={styles.secondaryRow}>
        <PressableScale
          testID="record-task"
          accessibilityLabel={t('evesense.nativeMedia.record')}
          disabled={recordDisabled}
          onPressIn={onRecordPressIn}
          onPressOut={onRecordPressOut}
          onPress={onRecord}
          containerStyle={styles.flexOne}
          style={[
            styles.glassButton,
            isRecording && styles.glassButtonActive,
            recordDisabled && styles.disabled,
          ]}
        >
          <Mic size={18} color={styles.iconColor.color} />
          <AppText style={styles.glassButtonText}>
            {t('evesense.nativeMedia.record')}
          </AppText>
        </PressableScale>
        <PressableScale
          testID="write-task"
          accessibilityLabel={t('evesense.router.chat')}
          disabled={disabled}
          onPress={onWrite}
          containerStyle={styles.flexOne}
          style={[styles.glassButton, disabled && styles.disabled]}
        >
          <MessageSquare size={18} color={styles.iconColor.color} />
          <AppText style={styles.glassButtonText}>
            {t('evesense.router.writeMessage')}
          </AppText>
        </PressableScale>
      </View>

      <AppText style={styles.hint}>{t('evesense.router.captureHint')}</AppText>
    </View>
  );
};
