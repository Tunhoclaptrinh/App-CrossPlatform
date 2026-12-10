import React, { useMemo } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components';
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

/** Compact scenery card that follows the user's chosen scene and mascot. */
export const SceneBanner: React.FC<SceneBannerProps> = ({ eyebrow, title, subtitle, link, onPress, testID }) => {
  const { theme, isDark, radiusTokens } = useThemeMode();
  const appearance = useAppStore(state => state.homeAppearance);
  const styles = useMemo(() => createBannerStyles(theme, isDark, radiusTokens), [theme, isDark, radiusTokens]);
  const body = (
    <>
      {appearance.scene !== 'none' && <SceneBackdrop scene={appearance.scene} isDark={isDark} />}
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
