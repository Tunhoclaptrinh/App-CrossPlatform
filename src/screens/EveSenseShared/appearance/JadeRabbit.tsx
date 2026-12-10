import React from 'react';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';

const INK = '#4A3550';
const FUR = '#FFFFFF';
const BLUSH = '#FFB3C4';

export interface JadeRabbitProps {
  size: number;
  /** Colour of the orb the rabbit holds (the active profile). */
  orbColor: string;
}

/** Decorative moon rabbit mascot, drawn as vectors so it stays crisp. */
export const JadeRabbit: React.FC<JadeRabbitProps> = ({ size, orbColor }) => (
  <Svg width={(size * 80) / 148} height={size} viewBox="-40 -84 80 148">
    <G fill={FUR} stroke={INK} strokeWidth={2.4} strokeLinejoin="round">
      <Path d="M-20-30c-14-30-10-52 0-52s14 22 12 50z" />
      <Path d="M20-30c14-30 10-52 0-52s-14 22-12 50z" />
      <Ellipse cx={0} cy={36} rx={30} ry={25} />
      <Circle cx={0} cy={-8} r={33} />
    </G>
    <Path fill={BLUSH} d="M-19-40c-8-18-7-33-1-33s9 15 8 31zM19-40c8-18 7-33 1-33s-9 15-8 31z" />
    <Ellipse cx={-12} cy={-8} rx={4.2} ry={5.4} fill={INK} />
    <Ellipse cx={12} cy={-8} rx={4.2} ry={5.4} fill={INK} />
    <Circle cx={-10.6} cy={-10.2} r={1.6} fill={FUR} />
    <Circle cx={13.4} cy={-10.2} r={1.6} fill={FUR} />
    <Ellipse cx={-21} cy={3} rx={6.5} ry={4} fill={BLUSH} />
    <Ellipse cx={21} cy={3} rx={6.5} ry={4} fill={BLUSH} />
    <Path d="M-5 3q2.5 4 5 0q2.5 4 5 0" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    <Circle cx={0} cy={32} r={12} fill={orbColor} stroke={INK} strokeWidth={2.4} />
    <Path d="M0 25l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill={FUR} />
    <G fill={FUR} stroke={INK} strokeWidth={2.4}>
      <Ellipse cx={-14} cy={36} rx={8} ry={10} />
      <Ellipse cx={14} cy={36} rx={8} ry={10} />
    </G>
  </Svg>
);
