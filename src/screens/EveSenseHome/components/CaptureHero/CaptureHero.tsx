import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpRight,
  Camera,
  CloudOff,
  MessageSquare,
  Mic,
  ScanLine,
} from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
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
  /** Live "detected: X" line shown inside the viewfinder (auto mode). */
  statusText?: string;
  /** Makes the destination chip a button (e.g. open connection setup). */
  onDestinationPress?: () => void;
  destinationAccessibilityLabel?: string;
  /** Warn that nothing receives captures in the cloud yet. */
  destinationWarning?: boolean;
}

/**
 * Locket-style capture: a large frameless viewfinder tinted by the active
 * profile (mode + destination chips overlaid on top), then one big shutter
 * (photo) flanked by two compact actions (voice, message).
 */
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
  statusText,
  onDestinationPress,
  destinationAccessibilityLabel,
  destinationWarning = false,
}) => {
  const { t } = useTranslation();
  const { reduceMotion, theme, isDark } = useThemeMode();
  const focused = useIsFocused();
  const styles = useMemo(
    () => createHeroStyles(profile.color, theme, isDark),
    [profile.color, theme, isDark],
  );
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
      opacity: halo.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }),
      transform: [
        { scale: halo.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) },
      ],
    }),
    [halo],
  );

  return (
    <View style={styles.root}>
      <Pressable
        disabled={disabled}
        onPress={onViewfinderPress}
        accessibilityRole="button"
        accessibilityLabel={t('evesense.router.openCapture')}
        style={styles.viewfinder}
      >
        <View pointerEvents="box-none" style={styles.overlayRow}>
          <View style={styles.chip}>
            <ScanLine size={13} color={styles.chipIcon.color} />
            <AppText style={styles.chipText} numberOfLines={1}>
              {profile.id === 'auto'
                ? t('evesense.home.modeAuto')
                : `${t(
                    automatic ? 'evesense.home.modeAuto' : 'evesense.home.modeManual',
                  )} · ${profile.label}`}
            </AppText>
          </View>
          <Pressable
            disabled={!onDestinationPress}
            onPress={onDestinationPress}
            accessibilityRole={onDestinationPress ? 'button' : undefined}
            accessibilityLabel={destinationAccessibilityLabel}
            style={[styles.chip, destinationWarning && styles.chipWarning]}
          >
            {destinationWarning ? (
              <CloudOff size={12} color={styles.warningIcon.color} />
            ) : (
              <ArrowUpRight size={12} color={styles.chipIcon.color} />
            )}
            <AppText style={styles.chipText} numberOfLines={1}>
              {destinationLabel}
            </AppText>
          </Pressable>
        </View>
        <View style={styles.iconStage}>
          <Animated.View style={[styles.halo, haloStyle]} />
          <View key={profile.id} style={styles.stageIcon}>
            <Icon size={26} color={styles.accentColor.color} strokeWidth={1.9} />
          </View>
        </View>
        <AppText style={styles.prompt}>{profile.prompt}</AppText>
        <AppText style={styles.subPrompt} numberOfLines={2}>
          {subPrompt}
        </AppText>
        {statusText ? (
          <AppText accessibilityLiveRegion="polite" style={styles.statusText}>
            {statusText}
          </AppText>
        ) : null}
        <AppText style={styles.hint}>{t('evesense.router.captureHint')}</AppText>
      </Pressable>

      <View style={styles.controls}>
        <View style={styles.control}>
          <View style={styles.buttonSlot}>
            <PressableScale
              testID="record-task"
              accessibilityLabel={t('evesense.nativeMedia.record')}
              disabled={recordDisabled}
              onPressIn={onRecordPressIn}
              onPressOut={onRecordPressOut}
              onPress={onRecord}
              style={[
                styles.sideButton,
                isRecording && styles.sideButtonActive,
                recordDisabled && styles.disabled,
              ]}
            >
              <Mic
                size={22}
                color={isRecording ? styles.onColor.color : styles.sideIcon.color}
              />
            </PressableScale>
          </View>
          <AppText style={styles.controlLabel}>
            {t('evesense.nativeMedia.record')}
          </AppText>
        </View>

        <View style={styles.control}>
          <View style={styles.buttonSlot}>
            <PressableScale
              testID="capture-task"
              accessibilityLabel={t('evesense.router.capture')}
              disabled={disabled}
              onPress={onCapture}
              style={[styles.shutter, disabled && styles.disabled]}
            >
              <View style={styles.shutterCore}>
                <Camera size={26} color={styles.onColor.color} strokeWidth={2.2} />
              </View>
            </PressableScale>
          </View>
          <AppText style={[styles.controlLabel, styles.controlLabelPrimary]}>
            {t('evesense.router.capture')}
          </AppText>
        </View>

        <View style={styles.control}>
          <View style={styles.buttonSlot}>
            <PressableScale
              testID="write-task"
              accessibilityLabel={t('evesense.router.chat')}
              disabled={disabled}
              onPress={onWrite}
              style={[styles.sideButton, disabled && styles.disabled]}
            >
              <MessageSquare size={22} color={styles.sideIcon.color} />
            </PressableScale>
          </View>
          <AppText style={styles.controlLabel}>
            {t('evesense.router.writeMessage')}
          </AppText>
        </View>
      </View>

    </View>
  );
};
