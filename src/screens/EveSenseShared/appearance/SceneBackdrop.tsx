import React, { useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { SCENE_PALETTES, type PaintedScene } from './scenePalettes';
import { styles } from './styles';

export interface SceneBackdropProps {
  scene: PaintedScene;
  isDark: boolean;
}

const PETALS: Array<[number, number, number]> = [
  [34, 112, 30], [150, 72, -20], [364, 176, -40], [24, 214, 15], [250, 78, 35],
];

/** Soft fairyland landscape that fills its parent; purely decorative. */
export const SceneBackdrop: React.FC<SceneBackdropProps> = ({ scene, isDark }) => {
  const gradientId = `sky${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const c = SCENE_PALETTES[scene][isDark ? 'dark' : 'light'];
  return (
    <View
      pointerEvents="none"
      style={styles.fill}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width="100%" height="100%" viewBox="0 0 390 300" preserveAspectRatio="xMidYMax slice">
        <Defs>
          <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0.15" stopColor={c.sky} />
            <Stop offset="0.85" stopColor={c.glow} />
          </LinearGradient>
        </Defs>
        <Rect width="390" height="300" fill={`url(#${gradientId})`} />
        <Circle cx="266" cy="118" r="30" fill={c.orb} />
        <Path fill={c.far} opacity={0.7} d="M0 224Q40 150 86 214Q130 252 170 206Q214 170 250 232Q300 250 390 192V300H0z" />
        <Path fill={c.mid} opacity={0.55} d="M0 258Q50 200 108 252Q170 284 232 254Q300 200 390 248V300H0z" />
        <Path fill={c.near} opacity={0.5} d="M0 282Q80 250 160 280Q260 294 390 266V300H0z" />
        {PETALS.map(([x, y, angle]) => (
          <Ellipse key={`${x}-${y}`} cx={x} cy={y} rx={6} ry={3.4} fill={c.petal} transform={`rotate(${angle} ${x} ${y})`} />
        ))}
      </Svg>
    </View>
  );
};
