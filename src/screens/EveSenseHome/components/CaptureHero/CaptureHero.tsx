import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import {
  ArrowUpRight,
  Camera,
  ChevronUp,
  CloudOff,
  Lock,
  MessageSquare,
  Mic,
  ScanLine,
} from 'lucide-react-native';
import { AppText } from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import { HomeBackdrop, JadeRabbit } from '@/screens/EveSenseShared/appearance';
import type { SensingProfile } from '../../types';
import { BannerStage, type BannerItem } from './BannerStage';
import { createHeroStyles, MASCOT_SIZE } from './styles';

/** Upward travel that locks hands-free listening. */
const LOCK_DISTANCE = 56;
const DESTINATION_HIT_SLOP = { top: 14, bottom: 14, left: 8, right: 8 };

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
  /** Swipe up from the mic: keep listening hands-free. */
  onLockVoice: () => void;
  onWrite: () => void;
  /** Live "detected: X" line shown inside the viewfinder (auto mode). */
  statusText?: string;
  /** Opens connection setup from the destination link. */
  onDestinationPress?: () => void;
  destinationAccessibilityLabel?: string;
  /** Actionable state shown instead of the greeting. */
  notice?: BannerItem;
  tips?: BannerItem[];
  /** Warn that nothing receives captures in the cloud yet. */
  destinationWarning?: boolean;
  /** Rows that continue the capture panel, under its three buttons. */
  footer?: React.ReactNode;
}

/**
 * Capture banner (scenery, status links, greeting or tips) above one pill dock:
 * voice, a raised shutter and message.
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
  onLockVoice,
  onWrite,
  statusText,
  onDestinationPress,
  destinationAccessibilityLabel,
  destinationWarning = false,
  footer,
  notice,
  tips = [],
}) => {
  const { t } = useTranslation();
  const { reduceMotion, theme, isDark, radiusTokens, globalControlSize } = useThemeMode();
  const focused = useIsFocused();
  const scene = useAppStore(state => state.homeAppearance.scene);
  const mascot = useAppStore(state => state.homeAppearance.mascot);
  const styles = useMemo(
    () => createHeroStyles(profile.color, theme, isDark, radiusTokens, globalControlSize),
    [profile.color, theme, isDark, radiusTokens, globalControlSize],
  );
  const halo = useRef(new Animated.Value(0)).current;
  const lockRef = useRef(onLockVoice);
  lockRef.current = onLockVoice;
  const [dragging, setDragging] = useState(false);
  // Takes the touch over from the button only once it clearly moves upwards.
  const micDrag = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) => gesture.dy < -12,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => setDragging(true),
        onPanResponderRelease: (_, gesture) => {
          setDragging(false);
          if (gesture.dy < -LOCK_DISTANCE) lockRef.current();
        },
        onPanResponderTerminate: () => setDragging(false),
      }),
    [],
  );
  const Icon = profile.icon;

  useEffect(() => {
    // Only breathe while the Capture tab is visible: saves battery and lets the UI go idle.
    if (reduceMotion || !focused || mascot) {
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
  }, [focused, halo, mascot, reduceMotion]);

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
        <HomeBackdrop scene={scene} isDark={isDark} />
        <View pointerEvents="box-none" style={styles.overlayRow}>
          <View style={styles.status}>
            <ScanLine size={14} color={styles.linkText.color} />
            <AppText style={styles.linkText} numberOfLines={1}>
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
            hitSlop={DESTINATION_HIT_SLOP}
            accessibilityRole={onDestinationPress ? 'link' : undefined}
            accessibilityLabel={destinationAccessibilityLabel}
            style={styles.status}
          >
            {destinationWarning && <CloudOff size={13} color={styles.warningText.color} />}
            <AppText
              style={[styles.linkText, styles.underline, destinationWarning && styles.warningText]}
              numberOfLines={1}
            >
              {destinationLabel}
            </AppText>
            {!destinationWarning && <ArrowUpRight size={13} color={styles.linkText.color} />}
          </Pressable>
        </View>
        <BannerStage
          notice={notice}
          tips={tips}
          rotate={focused && !disabled && !isRecording && automatic && profile.id === 'auto'}
          restartKey={`${profile.id}:${subPrompt}`}
          animate={!reduceMotion}
          styles={styles}
        >
          {mascot ? (
            <View testID="capture-mascot" style={styles.mascot}>
              <JadeRabbit size={MASCOT_SIZE} orbColor={profile.color} />
            </View>
          ) : (
            <View style={styles.iconStage}>
              <Animated.View style={[styles.halo, haloStyle]} />
              <View key={profile.id} style={styles.stageIcon}>
                <Icon size={26} color={styles.accentColor.color} strokeWidth={1.9} />
              </View>
            </View>
          )}
          <AppText style={styles.prompt}>{profile.prompt}</AppText>
          <AppText style={styles.subPrompt} numberOfLines={2}>
            {subPrompt}
          </AppText>
          {statusText ? (
            <AppText accessibilityLiveRegion="polite" style={styles.statusText}>
              {statusText}
            </AppText>
          ) : null}
        </BannerStage>
        <AppText style={styles.hint}>{t('evesense.router.captureHint')}</AppText>
      </Pressable>

      {/* One panel for everything under the scenery, so Home reads as two blocks. */}
      <View style={styles.panel}>
      <View style={styles.dock}>
        <View style={styles.sideSlot} {...(recordDisabled ? undefined : micDrag.panHandlers)}>
          {(isRecording || dragging) && (
            <View style={styles.lockHint} pointerEvents="none">
              <Lock size={18} color={styles.accentColor.color} />
              <ChevronUp size={18} color={styles.accentColor.color} />
              <AppText style={styles.lockText}>{t('evesense.handsFree.swipeUp')}</AppText>
            </View>
          )}
        <PressableScale
          testID="record-task"
          accessibilityLabel={t('evesense.nativeMedia.record')}
          disabled={recordDisabled}
          onPressIn={onRecordPressIn}
          onPressOut={onRecordPressOut}
          onPress={onRecord}
          style={[
            styles.sideAction,
            isRecording && styles.sideActionActive,
            recordDisabled && styles.disabled,
          ]}
        >
          <Mic size={18} color={isRecording ? styles.onColor.color : styles.accentColor.color} />
          <AppText style={[styles.actionLabel, isRecording && styles.onColor]}>
            {t('evesense.nativeMedia.record')}
          </AppText>
        </PressableScale>
        </View>

        <View style={styles.shutterSlot}>
          <PressableScale
            testID="capture-task"
            containerStyle={styles.shutterTarget}
            accessibilityLabel={t('evesense.router.capture')}
            disabled={disabled}
            onPress={onCapture}
            style={[styles.shutter, disabled && styles.disabled]}
          >
            <View style={styles.shutterCore}>
              <Camera size={22} color={styles.onShutter.color} strokeWidth={2.2} />
            </View>
          </PressableScale>
        </View>

        <PressableScale
          testID="write-task"
          containerStyle={styles.sideSlot}
          accessibilityLabel={t('evesense.router.chat')}
          disabled={disabled}
          onPress={onWrite}
          style={[styles.sideAction, disabled && styles.disabled]}
        >
          <MessageSquare size={18} color={styles.accentColor.color} />
          <AppText style={styles.actionLabel} numberOfLines={1}>
            {t('evesense.router.writeMessage')}
          </AppText>
        </PressableScale>
      </View>
      {footer}
      </View>
    </View>
  );
};
