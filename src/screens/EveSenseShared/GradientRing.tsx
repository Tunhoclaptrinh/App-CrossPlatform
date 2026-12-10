import React, { useId } from 'react';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { styles } from './styles';

export interface GradientRingProps {
  size: number;
  strokeWidth?: number;
  colors: [string, string] | [string, string, string];
}

/** Story-style gradient ring drawn behind a circular bubble. */
export const GradientRing: React.FC<GradientRingProps> = React.memo(
  ({ size, strokeWidth = 2.5, colors }) => {
    const id = useId().replace(/[^a-zA-Z0-9]/g, '');
    const radius = (size - strokeWidth) / 2;
    return (
      <Svg width={size} height={size} style={styles.fill} pointerEvents="none">
        <Defs>
          <LinearGradient id={`ring${id}`} x1="0%" y1="100%" x2="100%" y2="0%">
            {colors.map((color, index) => (
              <Stop
                key={color + index}
                offset={`${(index / (colors.length - 1)) * 100}%`}
                stopColor={color}
              />
            ))}
          </LinearGradient>
        </Defs>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={`url(#ring${id})`}
          strokeWidth={strokeWidth}
          fill="none"
        />
      </Svg>
    );
  },
);
