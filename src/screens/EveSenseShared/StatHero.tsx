import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { AppText } from '@/components';
import { GradientSurface } from './GradientSurface';
import { tint } from './color';
import { createStatHeroStyles } from './statHeroStyles';

export interface StatHeroStat {
  value: string | number;
  label: string;
}

export interface StatHeroProps {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  /** Two colours blended diagonally. */
  colors: [string, string];
  stats?: StatHeroStat[];
}

/** Vivid gradient summary card with glass stat pills. */
export const StatHero: React.FC<StatHeroProps> = ({
  title,
  subtitle,
  icon: Icon,
  colors,
  stats = [],
}) => {
  const styles = useMemo(() => createStatHeroStyles(colors[0]), [colors]);
  return (
    <View style={styles.card}>
      <GradientSurface
        colors={[tint(colors[0], 0.15), colors[0], colors[1]]}
        glows={[
          { x: 100, y: 0, radius: 60, color: '#FFFFFF', opacity: 0.3 },
          { x: 0, y: 100, radius: 60, color: tint(colors[1], 0.3), opacity: 0.45 },
        ]}
      />
      <View style={styles.headRow}>
        <View style={styles.iconWrap}>
          <Icon size={26} color={styles.onColor.color} strokeWidth={2} />
        </View>
        <View style={styles.headText}>
          <AppText style={styles.title}>{title}</AppText>
          {subtitle ? <AppText style={styles.subtitle}>{subtitle}</AppText> : null}
        </View>
      </View>
      {stats.length > 0 && (
        <View style={styles.statsRow}>
          {stats.map(stat => (
            <View key={stat.label} style={styles.stat}>
              <AppText style={styles.statValue}>{String(stat.value)}</AppText>
              <AppText style={styles.statLabel} numberOfLines={1}>
                {stat.label}
              </AppText>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};
