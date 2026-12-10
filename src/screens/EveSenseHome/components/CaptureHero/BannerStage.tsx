import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import { PressableScale } from '@/screens/EveSenseShared';
import type { createHeroStyles } from './styles';

export interface BannerItem {
  id: string;
  icon: LucideIcon;
  title: string;
  text: string;
  cta: string;
  onPress: () => void;
}

export const TIP_DELAY_MS = 5000;
export const TIP_INTERVAL_MS = 4500;

export interface BannerStageProps {
  /** Something the user should act on; replaces the greeting and the tips. */
  notice?: BannerItem;
  tips: BannerItem[];
  /** Tips only rotate while the screen is idle and visible. */
  rotate: boolean;
  /** Changes whenever the user does something, which brings the greeting back. */
  restartKey: string;
  animate: boolean;
  styles: ReturnType<typeof createHeroStyles>;
  children: React.ReactNode;
}

/** The centre of the capture banner: greeting, then idle tips, or a notice. */
export const BannerStage: React.FC<BannerStageProps> = ({
  notice, tips, rotate, restartKey, animate, styles, children,
}) => {
  const [step, setStep] = useState(-1);
  const opacity = useRef(new Animated.Value(1)).current;
  const active = rotate && animate && !notice && tips.length > 0;

  useEffect(() => {
    setStep(-1);
  }, [restartKey, active]);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(
      () => setStep(current => (current + 1) % tips.length),
      step < 0 ? TIP_DELAY_MS : TIP_INTERVAL_MS,
    );
    return () => clearTimeout(timer);
  }, [active, step, tips.length]);

  useEffect(() => {
    if (!animate) return;
    opacity.setValue(0);
    const fade = Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true });
    fade.start();
    return () => fade.stop();
  }, [animate, step, opacity]);

  const item = notice ?? (active && step >= 0 ? tips[step] : undefined);
  const Icon = item?.icon;

  return (
    <View style={styles.stage} pointerEvents="box-none">
      <Animated.View style={[styles.stageBody, { opacity }]} pointerEvents="box-none">
        {item && Icon ? (
          <>
            <View style={styles.noticeIcon}>
              <Icon size={30} color={styles.accentColor.color} strokeWidth={1.9} />
            </View>
            <AppText style={styles.prompt}>{item.title}</AppText>
            <AppText style={styles.subPrompt} numberOfLines={2}>{item.text}</AppText>
            <PressableScale
              testID={`banner-${item.id}`}
              accessibilityLabel={item.cta}
              onPress={item.onPress}
              style={styles.cta}
            >
              <AppText style={styles.linkText}>{`${item.cta} →`}</AppText>
            </PressableScale>
          </>
        ) : (
          children
        )}
      </Animated.View>
      {!notice && step >= 0 && (
        <View style={styles.dots} pointerEvents="none">
          {tips.map((tip, index) => (
            <View key={tip.id} style={[styles.dot, index === step && styles.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
};
