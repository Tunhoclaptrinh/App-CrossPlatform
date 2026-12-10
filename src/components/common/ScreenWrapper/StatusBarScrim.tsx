import React, { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { styles, createScrimHeightStyle, createBackgroundStyle } from './styles';

interface StatusBarScrimProps {
  color: string;
  height: number;
  /** Flat surface style: one opaque band, no gradient fade. */
  solid?: boolean;
}

/**
 * Near-opaque band behind the status bar (fading out only in the small gap
 * above the header), so scrolled content never collides with the clock and
 * icons while it passes under a floating header. The header pill itself and the
 * space around it stay fully see-through, like the floating bottom nav.
 */
export const StatusBarScrim: React.FC<StatusBarScrimProps> = React.memo(({ color, height, solid = false }) => {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  if (height <= 0) return null;
  if (solid) {
    return (
      <View
        pointerEvents="none"
        style={[styles.scrim, createScrimHeightStyle(height).height, createBackgroundStyle(color).background]}
      />
    );
  }
  return (
    <View pointerEvents="none" style={[styles.scrim, createScrimHeightStyle(height).height]}>
      <Svg width="100%" height={height}>
        <Defs>
          <LinearGradient id={`sb${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={color} stopOpacity={0.97} />
            <Stop offset="72%" stopColor={color} stopOpacity={0.92} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height={height} fill={`url(#sb${id})`} />
      </Svg>
    </View>
  );
});

StatusBarScrim.displayName = 'StatusBarScrim';
