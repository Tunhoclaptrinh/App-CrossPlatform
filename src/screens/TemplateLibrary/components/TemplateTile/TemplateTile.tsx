import React, { useMemo } from 'react';
import { TouchableOpacity, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import type { EveSenseInput } from '@/types/evesense';
import { TemplateThumb } from '../TemplateThumb/TemplateThumb';
import { createTileStyles } from './styles';

export interface TemplateTileProps {
  title: string;
  summary: string;
  badge?: string;
  icon: LucideIcon;
  color: string;
  input: EveSenseInput;
  onDevice?: boolean;
  /** "In use (n)" when the user has tasks made from this template; pressing it opens them. */
  usage?: string;
  onUsagePress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
  onPress: () => void;
}

/** Quiet card for one template in the grid; one accent for every category. */
export const TemplateTile: React.FC<TemplateTileProps> = ({
  title,
  summary,
  badge,
  icon,
  color,
  input,
  onDevice,
  usage,
  onUsagePress,
  testID,
  accessibilityLabel,
  onPress,
}) => {
  const { theme, isDark, radiusTokens } = useThemeMode();
  const styles = useMemo(
    () => createTileStyles(theme, isDark, radiusTokens),
    [theme, isDark, radiusTokens],
  );
  return (
    <PressableScale
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      containerStyle={styles.container}
      style={styles.tile}
    >
      <TemplateThumb icon={icon} color={color} input={input} onDevice={onDevice} />
      {usage && <TouchableOpacity
        testID={testID && `${testID}-usage`}
        accessibilityRole="button"
        accessibilityLabel={usage}
        hitSlop={6}
        disabled={!onUsagePress}
        onPress={onUsagePress}
        style={styles.usage}
      >
        <View style={styles.usageDot} />
        <AppText style={styles.usageText} numberOfLines={1}>{usage}</AppText>
      </TouchableOpacity>}
      {badge && <View style={styles.badge}>
        <AppText style={styles.badgeText} numberOfLines={1}>{badge}</AppText>
      </View>}
      <AppText style={styles.title} numberOfLines={2}>
        {title}
      </AppText>
      <AppText style={styles.summary} numberOfLines={3}>
        {summary}
      </AppText>
    </PressableScale>
  );
};
