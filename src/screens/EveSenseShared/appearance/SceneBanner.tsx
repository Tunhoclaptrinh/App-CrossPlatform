import React, { useId, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { AppText } from '@/components';
import { Palette } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils';
import { PressableScale } from '../PressableScale';
import { JadeRabbit } from './JadeRabbit';
import { SceneBackdrop } from './SceneBackdrop';
import { createBannerStyles } from './styles';

export interface SceneBannerProps {
  eyebrow?: string;
  title: string;
  subtitle: string;
  /** Link-style action; the whole card is the touch target. */
  link?: string;
  onPress?: () => void;
  testID?: string;
}

const RABBIT_SIZE = 92;

/** Fades the scenery behind the copy so text keeps its contrast; art stays clear on the right. */
const TextVeil: React.FC<{ color: string }> = ({ color }) => {
  const id = `veil${useId().replace(/:/g, '')}`;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={color} stopOpacity={0.86} />
            <Stop offset="65%" stopColor={color} stopOpacity={0.66} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
};

/** Compact scenery card that follows the user's chosen scene and mascot. */
export const SceneBanner: React.FC<SceneBannerProps> = ({ eyebrow, title, subtitle, link, onPress, testID }) => {
  const { theme, isDark, radiusTokens } = useThemeMode();
  const appearance = useAppStore(state => state.homeAppearance);
  const styles = useMemo(() => createBannerStyles(theme, isDark, radiusTokens), [theme, isDark, radiusTokens]);
  const body = (
    <>
      {appearance.scene !== 'none' && <SceneBackdrop scene={appearance.scene} isDark={isDark} />}
      {appearance.scene !== 'none' && <TextVeil color={isDark ? Palette.slate[900] : Palette.white} />}
      <View style={styles.copy}>
        {eyebrow ? <AppText style={styles.eyebrow}>{eyebrow}</AppText> : null}
        <AppText style={styles.title} accessibilityRole="header">{title}</AppText>
        <AppText style={styles.subtitle} numberOfLines={3}>{subtitle}</AppText>
        {link ? <AppText style={[styles.link, { color: readableAccentColor(theme) }]}>{link} →</AppText> : null}
      </View>
      {appearance.mascot && <JadeRabbit size={RABBIT_SIZE} orbColor={theme.primary} />}
    </>
  );
  return onPress ? (
    <PressableScale
      testID={testID}
      accessibilityLabel={[eyebrow, title].filter(Boolean).join(': ')}
      onPress={onPress}
      pressedScale={0.98}
      style={styles.card}
    >
      {body}
    </PressableScale>
  ) : (
    <View testID={testID} style={styles.card}>{body}</View>
  );
};
