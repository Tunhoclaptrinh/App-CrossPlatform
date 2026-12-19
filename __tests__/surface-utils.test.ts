import { Colors } from '@/constants/colors';
import { RadiusPresets } from '@/constants/theme';
import { getControlSurfaceStyle, resolveSurfaceColors } from '@/components/common/surfaceUtils';
import type { GetControlSurfaceOptions } from '@/components/common/surfaceUtils';

const light = Colors.light;
const dark = Colors.dark;
const style = (options: Partial<GetControlSurfaceOptions> = {}) => getControlSurfaceStyle({ colors: light, ...options });

describe('getControlSurfaceStyle', () => {
  describe('variant', () => {
    it('is standard by default: theme surface and a light hairline', () => {
      expect(style()).toEqual({
        backgroundColor: light.surface,
        borderColor: 'rgba(0, 0, 0, 0.14)',
        borderWidth: 1,
        borderRadius: 12,
      });
    });

    it('is glass by default in glass mode', () => {
      expect(style({ isGlassMode: true }).backgroundColor).toBe('rgba(255, 255, 255, 0.68)');
      expect(style({ isGlassMode: true })).toEqual(style({ isGlassMode: true, variant: 'glass' }));
    });

    it('keeps a standard control translucent in glass mode', () => {
      expect(style({ isGlassMode: true, variant: 'standard' })).toMatchObject({
        backgroundColor: 'rgba(255, 255, 255, 0.75)',
        borderColor: 'rgba(255, 255, 255, 0.85)',
      });
    });

    it('follows the global variant when none is given', () => {
      expect(style({ globalControlVariant: 'outline' }).backgroundColor).toBe('transparent');
    });

    it('lets the control variant win over the global one', () => {
      expect(style({ variant: 'filled', globalControlVariant: 'outline' }).backgroundColor).toBe('#F1F5F9');
    });

    it('keeps outline transparent in every mode', () => {
      for (const isDark of [false, true]) {
        for (const isGlassMode of [false, true]) {
          expect(style({ variant: 'outline', isDark, isGlassMode }).backgroundColor).toBe('transparent');
        }
      }
    });
  });

  describe('contrast', () => {
    it('follows the global contrast when none is given', () => {
      expect(style({ globalContrast: 'high' })).toEqual(style({ contrast: 'high' }));
    });

    it('lets the control contrast win', () => {
      expect(style({ contrast: 'subtle', globalContrast: 'high' })).toEqual(style({ contrast: 'subtle' }));
    });

    it('makes borders thicker as contrast goes up', () => {
      for (const variant of ['standard', 'filled', 'glass', 'elevated', 'outline'] as const) {
        const subtle = style({ variant, contrast: 'subtle' }).borderWidth as number;
        const normal = style({ variant, contrast: 'normal' }).borderWidth as number;
        const high = style({ variant, contrast: 'high' }).borderWidth as number;
        expect(subtle).toBeLessThanOrEqual(normal);
        expect(normal).toBeLessThanOrEqual(high);
      }
    });

    it('drops the border of a subtle filled control', () => {
      expect(style({ variant: 'filled', contrast: 'subtle' })).toMatchObject({ borderWidth: 0, borderColor: 'transparent' });
    });

    it('uses solid slate tones for high-contrast filled controls', () => {
      expect(style({ variant: 'filled', contrast: 'high' }).backgroundColor).toBe('#E2E8F0');
      expect(style({ variant: 'filled', contrast: 'high', isDark: true, colors: dark }).backgroundColor).toBe('#0F172A');
    });
  });

  describe('dark mode', () => {
    it('uses white hairlines instead of black', () => {
      expect(style({ isDark: true, colors: dark }).borderColor).toBe('rgba(255, 255, 255, 0.16)');
      expect(style({ variant: 'outline', isDark: true, colors: dark }).borderColor).toBe('rgba(255, 255, 255, 0.30)');
    });

    it('uses translucent white for filled glass', () => {
      expect(style({ variant: 'filled', isGlassMode: true, isDark: true, colors: dark }).backgroundColor).toBe(
        'rgba(255, 255, 255, 0.10)',
      );
    });
  });

  describe('focus and error', () => {
    it('highlights a focused control with the primary color', () => {
      expect(style({ isFocused: true })).toMatchObject({ borderColor: light.primary, borderWidth: 1.5 });
    });

    it('marks an error with the error color, even when focused', () => {
      expect(style({ hasError: true, isFocused: true })).toMatchObject({ borderColor: light.error, borderWidth: 1.5 });
    });

    it('uses a 2 px ring in high contrast', () => {
      expect(style({ isFocused: true, contrast: 'high' }).borderWidth).toBe(2);
      expect(style({ hasError: true, contrast: 'high' }).borderWidth).toBe(2);
    });

    it('ignores a custom border color while focused or in error', () => {
      expect(style({ borderColor: '#123456' }).borderColor).toBe('#123456');
      expect(style({ borderColor: '#123456', isFocused: true }).borderColor).toBe(light.primary);
      expect(style({ borderColor: '#123456', hasError: true }).borderColor).toBe(light.error);
    });

    it('still lets a custom border width win', () => {
      expect(style({ borderWidth: 3, hasError: true }).borderWidth).toBe(3);
    });
  });

  describe('radius', () => {
    it('defaults to 12', () => {
      expect(style().borderRadius).toBe(12);
    });

    it('follows the radius preset', () => {
      expect(style({ radiusTokens: RadiusPresets.sharp }).borderRadius).toBe(RadiusPresets.sharp.control);
    });

    it('turns very large preset radii into a full pill', () => {
      expect(style({ radiusTokens: { ...RadiusPresets.sharp, control: 999 } }).borderRadius).toBe(9999);
    });

    it('lets an explicit radius win', () => {
      expect(style({ borderRadius: 0, radiusTokens: RadiusPresets.sharp }).borderRadius).toBe(0);
    });
  });

  describe('shadow', () => {
    it('has none by default', () => {
      expect(style()).not.toHaveProperty('shadowOpacity');
    });

    it.each([
      ['sm', 1, 3],
      ['md', 2, 5],
      ['lg', 4, 8],
    ] as const)('%s gives elevation %d and radius %d', (shadow, elevation, shadowRadius) => {
      expect(style({ shadow })).toMatchObject({ elevation, shadowRadius, shadowColor: '#000000' });
    });

    it('treats true as md', () => {
      expect(style({ shadow: true })).toMatchObject({ elevation: 2 });
    });

    it.each([[false], ['none' as const]])('treats %p as flat', shadow => {
      expect(style({ shadow })).not.toHaveProperty('elevation');
    });

    it('casts a deeper shadow in dark mode', () => {
      expect(style({ shadow: 'md', isDark: true }).shadowOpacity).toBeGreaterThan(style({ shadow: 'md' }).shadowOpacity as number);
    });

    it.each([
      ['subtle', 1],
      ['normal', 2],
      ['high', 4],
    ] as const)('elevated controls lift with contrast (%s)', (contrast, elevation) => {
      expect(style({ variant: 'elevated', contrast }).elevation).toBe(elevation);
    });

    it('uses the global shadow for other variants', () => {
      expect(style({ globalShadow: 'lg' }).elevation).toBe(4);
    });

    it('lets an explicit shadow win, even for elevated', () => {
      expect(style({ variant: 'elevated', shadow: 'none' })).not.toHaveProperty('elevation');
    });
  });

  it('lets a custom background win', () => {
    expect(style({ backgroundColor: '#ABCDEF', variant: 'outline' }).backgroundColor).toBe('#ABCDEF');
  });
});

describe('resolveSurfaceColors', () => {
  const tinted = { ...light, primary: '#FF00AA', primaryLight: '#FFCCEE', primaryDark: '#AA0066', surface: '#EEEEEE' };

  it('keeps the theme as is in theme mode', () => {
    expect(resolveSurfaceColors(tinted, false, 'theme')).toBe(tinted);
  });

  it('switches to solid surfaces but keeps the accent', () => {
    const solid = resolveSurfaceColors(tinted, false, 'solid');
    expect(solid.surface).toBe(light.surface);
    expect(solid.background).toBe(light.background);
    expect(solid).toMatchObject({ primary: '#FF00AA', primaryLight: '#FFCCEE', primaryDark: '#AA0066' });
  });

  it('uses the dark palette in dark mode', () => {
    const solid = resolveSurfaceColors(tinted, true, 'solid');
    expect(solid.surface).toBe(dark.surface);
    expect(solid.text).toBe(dark.text);
    expect(solid.primary).toBe('#FF00AA');
  });
});
