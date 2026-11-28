import React, { useId, useState } from 'react';
import { View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { styles } from './styles';

/** react-native-svg ignores alpha inside `rgba()` stops on Android; split it out. */
function splitAlpha(color: string): { color: string; opacity: number } {
  const match = color.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/);
  if (!match) return { color, opacity: 1 };
  return {
    color: `rgb(${match[1]}, ${match[2]}, ${match[3]})`,
    opacity: Number(match[4]),
  };
}

export interface GradientGlow {
  /** Centre in percent of the surface (0–100). */
  x: number;
  y: number;
  /** Radius in percent of the surface width. */
  radius: number;
  color: string;
  opacity?: number;
}

export interface GradientSurfaceProps {
  /** Linear gradient stops, top-left → bottom-right. */
  colors: [string, string] | [string, string, string];
  /** Soft radial highlights layered on top, mesh-gradient style. */
  glows?: GradientGlow[];
  /** Diagonal (default) or vertical gradient. */
  direction?: 'diagonal' | 'vertical';
}

/**
 * Absolute-fill SVG background giving Apple-style mesh depth.
 * Place inside a parent with `overflow: 'hidden'` and a border radius.
 */
export const GradientSurface: React.FC<GradientSurfaceProps> = React.memo(
  ({ colors, glows = [], direction = 'diagonal' }) => {
    const id = useId().replace(/[^a-zA-Z0-9]/g, '');
    const stops = colors.length === 3 ? [0, 50, 100] : [0, 100];
    const [size, setSize] = useState({ width: 0, height: 0 });
    return (
      <View
        style={styles.fill}
        pointerEvents="none"
        onLayout={event => {
          const { width, height } = event.nativeEvent.layout;
          if (width !== size.width || height !== size.height) {
            setSize({ width, height });
          }
        }}
      >
        {size.width > 0 && (
          <Svg
            width={size.width}
            height={size.height}
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <Defs>
              <LinearGradient
                id={`bg${id}`}
                x1="0%"
                y1="0%"
                x2={direction === 'diagonal' ? '100%' : '0%'}
                y2="100%"
              >
                {colors.map((color, index) => {
                  const stop = splitAlpha(color);
                  return (
                    <Stop
                      key={color + index}
                      offset={`${stops[index]}%`}
                      stopColor={stop.color}
                      stopOpacity={stop.opacity}
                    />
                  );
                })}
              </LinearGradient>
              {glows.map((glow, index) => (
                <RadialGradient
                  key={index}
                  id={`glow${id}${index}`}
                  cx="50%"
                  cy="50%"
                  r="50%"
                >
                  <Stop
                    offset="0%"
                    stopColor={glow.color}
                    stopOpacity={glow.opacity ?? 0.55}
                  />
                  <Stop offset="100%" stopColor={glow.color} stopOpacity={0} />
                </RadialGradient>
              ))}
            </Defs>
            <Rect x="0" y="0" width="100" height="100" fill={`url(#bg${id})`} />
            {glows.map((glow, index) => (
              <Circle
                key={index}
                cx={glow.x}
                cy={glow.y}
                r={glow.radius}
                fill={`url(#glow${id}${index})`}
              />
            ))}
          </Svg>
        )}
      </View>
    );
  },
);
