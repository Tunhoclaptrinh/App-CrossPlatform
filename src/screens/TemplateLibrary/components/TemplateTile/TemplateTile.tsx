import React, { useMemo } from 'react';
import { View } from 'react-native';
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
