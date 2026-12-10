import { AccentPalettes, Colors, Palette } from '@/constants/colors';
import {
  contrast,
  mix,
  readableHue,
  vividBase,
} from '@/screens/EveSenseShared/color';
import { CATEGORY_COLORS } from '@/screens/TemplateLibrary/presentation';

const WHITE = '#FFFFFF';
const AA = 4.5;

const accentPrimaries = Object.values(AccentPalettes).flatMap(accent => [
  accent.light.primary,
  accent.dark.primary,
]);
const vividInputs = [
  ...Object.values(CATEGORY_COLORS),
  ...accentPrimaries,
  Palette.violet[600],
];

describe('EveSense colour contrast (WCAG AA)', () => {
  test.each(vividInputs)(
    'white text stays readable on vivid surface built from %s',
    color => {
      const base = vividBase(color);
      expect(contrast(WHITE, base)).toBeGreaterThanOrEqual(AA);
      // 92% white secondary text on a 12% white glass pill (widgets, stat pills).
      const glass = mix(WHITE, 0.12, base);
      expect(contrast(mix(WHITE, 0.92, glass), glass)).toBeGreaterThanOrEqual(AA);
    },
  );

  test.each(Object.values(CATEGORY_COLORS))(
    'category badge text in %s stays readable on its own 12% tint',
    color => {
      const pill = mix(color, 0.12, Colors.light.card);
      expect(contrast(readableHue(color, pill), pill)).toBeGreaterThanOrEqual(AA);
    },
  );

  test.each(Object.values(AccentPalettes))(
    'accent text stays readable on its 14% tint in dark mode ($id)',
    accent => {
      const pill = mix(accent.dark.primary, 0.14, Colors.dark.background);
      expect(
        contrast(readableHue(accent.dark.primary, pill), pill),
      ).toBeGreaterThanOrEqual(AA);
    },
  );

  test.each(accentPrimaries)(
    'accent text %s stays readable on its 14% tint',
    color => {
      const pill = mix(color, 0.14, Colors.light.background);
      expect(contrast(readableHue(color, pill), pill)).toBeGreaterThanOrEqual(AA);
    },
  );
});
