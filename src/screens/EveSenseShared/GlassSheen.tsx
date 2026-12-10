import React from 'react';
import { View } from 'react-native';
import { GradientSurface } from './GradientSurface';
import { glassSheenStyles } from './glassSheenStyles';

export interface GlassSheenProps {
  /** `vivid` for saturated / dark cards, `soft` for pale tinted tiles. */
  tone?: 'vivid' | 'soft';
}

/**
 * Liquid-glass finish for a rounded card: a light sheen fading down from the
 * top edge plus a rim that is brighter along the top, like light catching a
 * pane of glass. Render it right after the card's background and inside a
 * parent with `overflow: 'hidden'` and `BorderRadius.lg`.
 */
export const GlassSheen: React.FC<GlassSheenProps> = React.memo(({ tone = 'vivid' }) => (
  <>
    <GradientSurface
      direction="vertical"
      colors={[
        `rgba(255, 255, 255, ${tone === 'vivid' ? 0.1 : 0.5})`,
        'rgba(255, 255, 255, 0)',
        'rgba(255, 255, 255, 0)',
      ]}
    />
    <View
      pointerEvents="none"
      style={tone === 'vivid' ? glassSheenStyles.rimVivid : glassSheenStyles.rimSoft}
    />
  </>
));

GlassSheen.displayName = 'GlassSheen';
