import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { AccessibilityState, LayoutChangeEvent } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { LockKeyhole } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import {
  GradientRing,
  GradientSurface,
  PressableScale,
  tint,
} from '@/screens/EveSenseShared';
import { STORY_RING, createStoryStyles } from './styles';

export interface StoryBubbleProps {
  label: string;
  icon: LucideIcon;
  color: string;
  /** `selected` drives the gradient ring; also exposed to assistive tech. */
  accessibilityState?: AccessibilityState;
  locked?: boolean;
  disabled?: boolean;
  testID?: string;
  onPress: () => void;
  onLayout?: (event: LayoutChangeEvent) => void;
}

/** Instagram-style circular shortcut with a gradient ring when active. */
export const StoryBubble: React.FC<StoryBubbleProps> = ({
  label,
  icon: Icon,
  color,
  accessibilityState,
  locked = false,
  disabled,
  testID,
  onPress,
  onLayout,
}) => {
  const selected = !!accessibilityState?.selected;
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(
    () => createStoryStyles(theme, color, isDark),
    [theme, color, isDark],
  );

  return (
    <View onLayout={onLayout} style={styles.item}>
      <PressableScale
        testID={testID}
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        disabled={disabled}
        onPress={onPress}
        pressedScale={0.9}
        style={styles.pressable}
      >
        <View style={styles.ring}>
          {selected ? (
            <GradientRing
              size={STORY_RING}
              strokeWidth={2.5}
              colors={[tint(color, 0.45), color, tint(color, -0.25)]}
            />
          ) : (
            <View style={styles.idleRing} />
          )}
          <View style={styles.bubble}>
            {selected && (
              <GradientSurface colors={[tint(color, 0.25), color, tint(color, -0.3)]} />
            )}
            <Icon
              size={24}
              color={selected ? styles.onColor.color : color}
              strokeWidth={2}
            />
          </View>
          {locked && (
            <View style={styles.lock}>
              <LockKeyhole size={10} color={styles.onColor.color} />
            </View>
          )}
        </View>
        <AppText
          style={[styles.label, selected && styles.labelActive]}
          numberOfLines={1}
        >
          {label}
        </AppText>
      </PressableScale>
    </View>
  );
};
