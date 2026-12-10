import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { ArrowRight, Sparkles } from 'lucide-react-native';
import { AppText, CupertinoIconTile } from '@/components';
import { useThemeMode } from '@/hooks';
import {
  GlassSheen,
  GradientSurface,
  PressableScale,
  tint,
  vividBase,
  withAlpha,
} from '@/screens/EveSenseShared';
import { createTileStyles } from './styles';

export interface TemplateTileProps {
  title: string;
  summary: string;
  badge: string;
  icon: LucideIcon;
  color: string;
  testID?: string;
  accessibilityLabel?: string;
  onPress: () => void;
}

/** Softly tinted glass tile for one template in the grid. */
export const TemplateTile: React.FC<TemplateTileProps> = ({
  title,
  summary,
  badge,
  icon,
  color,
  testID,
  accessibilityLabel,
  onPress,
}) => {
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(
    () => createTileStyles(theme, color, isDark),
    [theme, color, isDark],
  );
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      containerStyle={styles.container}
      style={styles.tile}
    >
      <GradientSurface
        colors={[
          withAlpha(color, isDark ? 0.32 : 0.16),
          withAlpha(color, isDark ? 0.1 : 0.04),
        ]}
        glows={[{ x: 100, y: 0, radius: 45, color, opacity: isDark ? 0.35 : 0.22 }]}
      />
      <GlassSheen tone={isDark ? 'vivid' : 'soft'} />
      <CupertinoIconTile icon={icon} baseColor={color} size="md" />
      <AppText style={styles.title} numberOfLines={2}>
        {title}
      </AppText>
      <AppText style={styles.summary} numberOfLines={3}>
        {summary}
      </AppText>
      <View style={styles.footer}>
        <View style={styles.badge}>
          <AppText style={styles.badgeText}>{badge}</AppText>
        </View>
      </View>
    </PressableScale>
  );
};

export interface FeaturedTemplateCardProps {
  eyebrow: string;
  title: string;
  summary: string;
  action: string;
  icon: LucideIcon;
  color: string;
  onPress: () => void;
}

/** Large gradient spotlight card shown above the grid. */
export const FeaturedTemplateCard: React.FC<FeaturedTemplateCardProps> = ({
  eyebrow,
  title,
  summary,
  action,
  icon: Icon,
  color,
  onPress,
}) => {
  const { theme, isDark } = useThemeMode();
  const base = useMemo(() => vividBase(color), [color]);
  const styles = useMemo(
    () => createTileStyles(theme, base, isDark),
    [theme, base, isDark],
  );
  return (
    <PressableScale
      testID="featured-template"
      accessibilityLabel={`${eyebrow}: ${title}`}
      onPress={onPress}
      pressedScale={0.98}
      style={styles.featured}
    >
      <GradientSurface
        colors={[base, tint(base, -0.25), tint(base, -0.45)]}
        glows={[{ x: 100, y: 0, radius: 60, color: '#FFFFFF', opacity: 0.12 }]}
      />
      <GlassSheen />
      <View style={styles.featuredText}>
        <View style={styles.eyebrow}>
          <Sparkles size={12} color={styles.onColor.color} />
          <AppText style={styles.eyebrowText}>{eyebrow}</AppText>
        </View>
        <AppText style={styles.featuredTitle}>{title}</AppText>
        <AppText style={styles.featuredSummary} numberOfLines={2}>
          {summary}
        </AppText>
        <View style={styles.featuredAction}>
          <AppText style={styles.featuredActionText}>{action}</AppText>
          <ArrowRight size={14} color={styles.featuredActionText.color} />
        </View>
      </View>
      <View style={styles.featuredIcon}>
        <Icon size={44} color={styles.onColor.color} strokeWidth={1.6} />
      </View>
    </PressableScale>
  );
};
