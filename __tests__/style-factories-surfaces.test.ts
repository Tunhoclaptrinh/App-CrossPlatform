import { Platform, StyleSheet } from 'react-native';
import { Colors } from '@/constants/colors';
import { Shadows } from '@/constants/theme';
import { getControlSurfaceStyle } from '@/components/common/surfaceUtils';
import type { ControlContrast, GetControlSurfaceOptions } from '@/components/common/surfaceUtils';
import { createCardLayoutStyle, createCardVariantStyle, createHighlightStyle } from '@/components/common/AppCard/styles';
import { LIST_ITEM_SIZES, createDividerInsetStyle, createListGroupStyles, createListItemStyles } from '@/components/common/AppListItem/styles';
import { createBottomSheetStyles, getSheetHeight } from '@/components/common/AppBottomSheet/styles';

const light = Colors.light;
const dark = Colors.dark;
const alpha = (color: unknown) => Number(/,\s*([\d.]+)\)$/.exec(String(color))?.[1]);

describe('getControlSurfaceStyle in glass mode', () => {
  const glass = (options: Partial<GetControlSurfaceOptions>) =>
    getControlSurfaceStyle({ colors: light, isGlassMode: true, ...options });

  it.each([
    ['filled', 'high', false, 'rgba(255, 255, 255, 0.92)'],
    ['filled', 'high', true, 'rgba(255, 255, 255, 0.16)'],
    ['filled', 'subtle', false, 'rgba(255, 255, 255, 0.60)'],
    ['filled', 'subtle', true, 'rgba(255, 255, 255, 0.05)'],
    ['filled', 'normal', false, 'rgba(255, 255, 255, 0.80)'],
    ['filled', 'normal', true, 'rgba(255, 255, 255, 0.10)'],
    ['elevated', 'normal', false, 'rgba(255, 255, 255, 0.85)'],
    ['elevated', 'normal', true, 'rgba(30, 41, 59, 0.80)'],
    ['standard', 'high', false, 'rgba(255, 255, 255, 0.88)'],
    ['standard', 'high', true, 'rgba(30, 41, 59, 0.85)'],
    ['standard', 'subtle', false, 'rgba(255, 255, 255, 0.55)'],
    ['standard', 'subtle', true, 'rgba(30, 41, 59, 0.50)'],
    ['standard', 'normal', true, 'rgba(30, 41, 59, 0.70)'],
  ] as const)('%s / %s / dark=%s background is %s', (variant, contrast, isDark, expected) => {
    expect(glass({ variant, contrast, isDark }).backgroundColor).toBe(expected);
  });

  it('makes glass-mode backgrounds more opaque as contrast goes up', () => {
    for (const variant of ['filled', 'standard'] as const) {
      for (const isDark of [false, true]) {
        const subtle = alpha(glass({ variant, isDark, contrast: 'subtle' }).backgroundColor);
        const normal = alpha(glass({ variant, isDark, contrast: 'normal' }).backgroundColor);
        const high = alpha(glass({ variant, isDark, contrast: 'high' }).backgroundColor);
        expect(subtle).toBeLessThan(normal);
        expect(normal).toBeLessThan(high);
      }
    }
  });

  it('ignores contrast for the elevated glass background', () => {
    expect(glass({ variant: 'elevated', contrast: 'high' }).backgroundColor).toBe('rgba(255, 255, 255, 0.85)');
    expect(glass({ variant: 'elevated', contrast: 'subtle', isDark: true }).backgroundColor).toBe('rgba(30, 41, 59, 0.80)');
  });

  it.each([
    ['high', false, 'rgba(255, 255, 255, 0.98)'],
    ['high', true, 'rgba(255, 255, 255, 0.45)'],
    ['subtle', false, 'rgba(255, 255, 255, 0.45)'],
    ['subtle', true, 'rgba(255, 255, 255, 0.12)'],
    ['normal', false, 'rgba(255, 255, 255, 0.85)'],
    ['normal', true, 'rgba(255, 255, 255, 0.22)'],
  ] as const)('standard glass border for %s / dark=%s is %s', (contrast, isDark, expected) => {
    expect(glass({ variant: 'standard', contrast, isDark }).borderColor).toBe(expected);
  });

  it('uses the same specular borders for standard and glass variants', () => {
    for (const contrast of ['high', 'subtle', 'normal'] as const) {
      for (const isDark of [false, true]) {
        expect(glass({ variant: 'standard', contrast, isDark }).borderColor)
          .toBe(glass({ variant: 'glass', contrast, isDark }).borderColor);
      }
    }
  });
});

describe('getControlSurfaceStyle outside glass mode', () => {
  const solid = (options: Partial<GetControlSurfaceOptions>) =>
    getControlSurfaceStyle({ colors: options.isDark ? dark : light, ...options });

  it.each([
    ['filled', 'subtle', '#F8FAFC', 'rgba(255, 255, 255, 0.04)'],
    ['filled', 'normal', '#F1F5F9', '#1E293B'],
    ['elevated', 'high', '#FFFFFF', '#141A28'],
    ['elevated', 'subtle', '#FAFAFA', '#1E2536'],
    ['standard', 'high', '#FFFFFF', '#141A28'],
    ['standard', 'subtle', '#F8FAFC', '#1F293D'],
  ] as const)('%s / %s background is %s in light and %s in dark', (variant, contrast, lightBg, darkBg) => {
    expect(solid({ variant, contrast }).backgroundColor).toBe(lightBg);
    expect(solid({ variant, contrast, isDark: true }).backgroundColor).toBe(darkBg);
  });

  it('uses the theme surface for normal elevated and standard controls', () => {
    expect(solid({ variant: 'elevated', isDark: true }).backgroundColor).toBe(dark.surface);
    expect(solid({ variant: 'standard', isDark: true }).backgroundColor).toBe(dark.surface);
  });

  it.each([
    ['outline', 'high', '#334155', '#94A3B8'],
    ['outline', 'subtle', 'rgba(0, 0, 0, 0.15)', 'rgba(255, 255, 255, 0.15)'],
    ['filled', 'high', '#CBD5E1', '#475569'],
    ['elevated', 'high', '#CBD5E1', '#475569'],
    ['elevated', 'subtle', 'rgba(0, 0, 0, 0.04)', 'rgba(255, 255, 255, 0.06)'],
    ['elevated', 'normal', 'rgba(0, 0, 0, 0.08)', 'rgba(255, 255, 255, 0.14)'],
    ['standard', 'high', '#94A3B8', '#64748B'],
    ['standard', 'subtle', 'rgba(0, 0, 0, 0.08)', 'rgba(255, 255, 255, 0.08)'],
  ] as const)('%s / %s border is %s in light and %s in dark', (variant, contrast, lightBorder, darkBorder) => {
    expect(solid({ variant, contrast }).borderColor).toBe(lightBorder);
    expect(solid({ variant, contrast, isDark: true }).borderColor).toBe(darkBorder);
  });

  it.each([
    ['sm', 0.06, 0.30],
    ['md', 0.08, 0.40],
    ['lg', 0.12, 0.50],
  ] as const)('a %s shadow is %s opaque in light and %s in dark', (shadow, lightOpacity, darkOpacity) => {
    expect(solid({ shadow }).shadowOpacity).toBe(lightOpacity);
    expect(solid({ shadow, isDark: true }).shadowOpacity).toBe(darkOpacity);
  });
});

describe('createCardVariantStyle', () => {
  const card = (variant: 'glass' | 'outlined' | 'flat' | 'elevated', contrast: ControlContrast, isDark = false) =>
    createCardVariantStyle({ variant, themeColors: isDark ? dark : light, isDark, contrast });

  it('accepts the legacy positional signature', () => {
    expect(createCardVariantStyle('outlined', light)).toEqual(card('outlined', 'normal'));
    expect(createCardVariantStyle('outlined', dark, true)).toEqual(card('outlined', 'normal', true));
  });

  it('defaults to normal contrast and a light theme in the options form', () => {
    expect(createCardVariantStyle({ variant: 'glass', themeColors: light })).toEqual(card('glass', 'normal'));
  });

  describe('glass', () => {
    it.each([
      ['high', false, 'rgba(255, 255, 255, 0.95)', 1.5],
      ['high', true, 'rgba(255, 255, 255, 0.40)', 1.5],
      ['subtle', false, 'rgba(255, 255, 255, 0.65)', 0.8],
      ['subtle', true, 'rgba(255, 255, 255, 0.08)', 0.8],
      ['normal', false, 'rgba(255, 255, 255, 0.80)', 1],
      ['normal', true, 'rgba(255, 255, 255, 0.15)', 1],
    ] as const)('%s / dark=%s border is %s at %spx', (contrast, isDark, borderColor, borderWidth) => {
      expect(card('glass', contrast, isDark)).toMatchObject({ borderColor, borderWidth });
    });

    it('uses a translucent dark background and a stronger shadow in dark mode', () => {
      expect(card('glass', 'normal')).toMatchObject({ backgroundColor: '#FFFFFF', shadowOpacity: 0.05, shadowRadius: 10, elevation: 0 });
      expect(card('glass', 'normal', true)).toMatchObject({ backgroundColor: 'rgba(24, 27, 38, 0.85)', shadowOpacity: 0.35 });
    });

    it('makes the high contrast border more opaque than normal', () => {
      for (const isDark of [false, true]) {
        expect(alpha(card('glass', 'high', isDark).borderColor)).toBeGreaterThan(alpha(card('glass', 'normal', isDark).borderColor));
      }
    });
  });

  describe('outlined', () => {
    it.each([
      ['high', false, '#94A3B8', 1.5],
      ['high', true, '#64748B', 1.5],
      ['subtle', false, 'rgba(0, 0, 0, 0.08)', 0.8],
      ['subtle', true, 'rgba(255, 255, 255, 0.08)', 0.8],
      ['normal', false, 'rgba(0, 0, 0, 0.12)', 1],
      ['normal', true, 'rgba(255, 255, 255, 0.18)', 1],
    ] as const)('%s / dark=%s border is %s at %spx', (contrast, isDark, borderColor, borderWidth) => {
      expect(card('outlined', contrast, isDark)).toMatchObject({ borderColor, borderWidth });
    });

    it('sits on the theme card colour with no shadow keys', () => {
      expect(card('outlined', 'normal')).toEqual({ backgroundColor: light.card, borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0.12)' });
      expect(card('outlined', 'normal', true).backgroundColor).toBe(dark.card);
    });
  });

  describe('flat', () => {
    it.each([
      ['high', false, 1, '#E2E8F0'],
      ['high', true, 1, '#334155'],
      ['normal', false, 1, 'rgba(0, 0, 0, 0.06)'],
      ['normal', true, 1, 'rgba(255, 255, 255, 0.08)'],
      ['subtle', false, 0, 'transparent'],
      ['subtle', true, 0, 'transparent'],
    ] as const)('%s / dark=%s has a %spx %s border', (contrast, isDark, borderWidth, borderColor) => {
      expect(card('flat', contrast, isDark)).toEqual({
        backgroundColor: (isDark ? dark : light).surfaceSubtle,
        borderWidth,
        borderColor,
      });
    });
  });

  describe('elevated', () => {
    it.each([
      ['high', false, '#CBD5E1', 1.5],
      ['high', true, '#475569', 1.5],
      ['subtle', false, 'rgba(0, 0, 0, 0.04)', 1],
      ['subtle', true, 'rgba(255, 255, 255, 0.06)', 1],
      ['normal', false, 'rgba(0, 0, 0, 0.08)', 1],
      ['normal', true, 'rgba(255, 255, 255, 0.12)', 1],
    ] as const)('%s / dark=%s border is %s at %spx', (contrast, isDark, borderColor, borderWidth) => {
      expect(card('elevated', contrast, isDark)).toMatchObject({ borderColor, borderWidth });
    });

    it('carries the small theme shadow and the card colour', () => {
      expect(card('elevated', 'normal')).toMatchObject({ backgroundColor: light.card, ...Shadows.sm });
    });

    it('falls back to elevated for an unknown variant', () => {
      expect(createCardVariantStyle({ variant: 'mystery' as never, themeColors: light })).toEqual(card('elevated', 'normal'));
    });
  });

  describe('shadow overrides', () => {
    const withShadow = (variant: 'glass' | 'elevated', shadow: GetControlSurfaceOptions['shadow'], isDark = false) =>
      createCardVariantStyle({ variant, themeColors: light, isDark, shadow });

    it('flattens the card for none and false', () => {
      expect(withShadow('glass', 'none')).toMatchObject(Shadows.none);
      expect(withShadow('glass', false)).toMatchObject(Shadows.none);
    });

    it.each([
      ['sm', 1, 0.06, 0.30, 3, 1],
      ['md', 3, 0.08, 0.40, 6, 3],
      ['lg', 6, 0.14, 0.50, 12, 6],
    ] as const)('%s uses offset %s, opacity %s/%s, radius %s, elevation %s', (shadow, height, lightOpacity, darkOpacity, radius, elevation) => {
      expect(withShadow('elevated', shadow)).toMatchObject({
        shadowColor: '#000000',
        shadowOffset: { width: 0, height },
        shadowOpacity: lightOpacity,
        shadowRadius: radius,
        elevation,
      });
      expect(withShadow('elevated', shadow, true).shadowOpacity).toBe(darkOpacity);
      expect(withShadow('glass', shadow).elevation).toBe(0);
    });

    it('treats true like md', () => {
      expect(withShadow('elevated', true)).toEqual(withShadow('elevated', 'md'));
    });

    it('keeps the variant shadow when no override is given', () => {
      expect(card('glass', 'normal').shadowRadius).toBe(10);
    });
  });

  describe('custom overrides', () => {
    it('applies custom background, border colour and border width over every variant', () => {
      for (const variant of ['glass', 'outlined', 'flat', 'elevated'] as const) {
        expect(createCardVariantStyle({
          variant,
          themeColors: light,
          backgroundColor: '#123456',
          borderColor: '#ABCDEF',
          borderWidth: 3,
        })).toMatchObject({ backgroundColor: '#123456', borderColor: '#ABCDEF', borderWidth: 3 });
      }
    });

    it('keeps a zero border width override', () => {
      expect(createCardVariantStyle({ variant: 'outlined', themeColors: light, borderWidth: 0 }).borderWidth).toBe(0);
    });

    it('ignores an empty custom background', () => {
      expect(createCardVariantStyle({ variant: 'outlined', themeColors: light, backgroundColor: '' }).backgroundColor).toBe(light.card);
    });
  });

  it('builds layout and highlight styles from the given values', () => {
    expect(createCardLayoutStyle(18, 12, 8, { backgroundColor: '#FFF' })).toEqual({ borderRadius: 18, padding: 12, gap: 8, backgroundColor: '#FFF' });
    expect(createHighlightStyle(22)).toEqual({ borderRadius: 22 });
  });
});

describe('createListItemStyles', () => {
  it.each(['sm', 'md', 'lg'] as const)('sizes the %s row from LIST_ITEM_SIZES', (size) => {
    const s = createListItemStyles(light, false, false, 'normal', size);
    const cfg = LIST_ITEM_SIZES[size];
    expect(s.container).toMatchObject({ minHeight: cfg.minHeight, paddingHorizontal: cfg.paddingHorizontal, paddingVertical: cfg.paddingVertical });
    expect(s.iconTile).toMatchObject({ width: cfg.iconTileSize, height: cfg.iconTileSize, borderRadius: cfg.iconTileRadius });
    expect(s.leadingBox.marginRight).toBe(cfg.leadingMargin);
    expect(s.title.fontSize).toBe(cfg.titleSize);
    expect(s.subtitle).toMatchObject({ fontSize: cfg.subtitleSize, lineHeight: cfg.subtitleSize * 1.35 });
    expect(s.valueText.fontSize).toBe(cfg.subtitleSize + 1);
  });

  it('grows from sm to lg', () => {
    expect(LIST_ITEM_SIZES.sm.minHeight).toBeLessThan(LIST_ITEM_SIZES.md.minHeight);
    expect(LIST_ITEM_SIZES.md.minHeight).toBeLessThan(LIST_ITEM_SIZES.lg.minHeight);
  });

  it('falls back to md for an unknown size', () => {
    expect(createListItemStyles(light, false, false, 'normal', 'xl' as never).container.minHeight).toBe(56);
  });

  it('uses defaults of enabled, normal, md, standard', () => {
    const s = createListItemStyles(light, false);
    expect(s.container).toMatchObject({
      minHeight: 56,
      backgroundColor: 'transparent',
      borderWidth: 0,
      borderColor: 'transparent',
      borderRadius: undefined,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      opacity: 1,
    });
    expect(s.title).toMatchObject({ fontWeight: '600', color: light.text });
    expect(s.titleDestructive.color).toBe(light.errorText);
  });

  it('dims a disabled row', () => {
    expect(createListItemStyles(light, false, true).container.opacity).toBe(0.45);
  });

  it.each([
    ['normal', false, 1, 'rgba(0, 0, 0, 0.06)', '#FFFFFF', 0.04],
    ['normal', true, 1, 'rgba(255, 255, 255, 0.10)', 'rgba(255, 255, 255, 0.05)', 0.2],
    ['high', false, 1.5, 'rgba(0, 0, 0, 0.28)', '#FFFFFF', 0.04],
    ['high', true, 1.5, 'rgba(255, 255, 255, 0.35)', 'rgba(255, 255, 255, 0.05)', 0.2],
  ] as const)('card variant at %s / dark=%s has a %spx %s border', (contrast, isDark, borderWidth, borderColor, backgroundColor, shadowOpacity) => {
    const s = createListItemStyles(isDark ? dark : light, isDark, false, contrast, 'md', 'card');
    expect(s.container).toMatchObject({
      borderWidth,
      borderColor,
      backgroundColor,
      shadowOpacity,
      shadowRadius: 2,
      shadowOffset: { width: 0, height: 1 },
      borderRadius: 14,
    });
  });

  it.each([
    [false, 'rgba(255, 255, 255, 0.82)', 'rgba(255, 255, 255, 0.85)', 0.04],
    [true, 'rgba(26, 34, 52, 0.75)', 'rgba(255, 255, 255, 0.15)', 0.2],
  ] as const)('glass variant at dark=%s is %s with a %s border', (isDark, backgroundColor, borderColor, shadowOpacity) => {
    const s = createListItemStyles(light, isDark, false, 'high', 'md', 'glass');
    expect(s.container).toMatchObject({ backgroundColor, borderColor, borderWidth: 1, shadowOpacity, borderRadius: 14 });
  });

  it('derives the card radius with a floor of 6 and honours an override', () => {
    expect(createListItemStyles(light, false, false, 'normal', 'md', 'card', 20).container.borderRadius).toBe(18);
    expect(createListItemStyles(light, false, false, 'normal', 'md', 'card', 4).container.borderRadius).toBe(6);
    expect(createListItemStyles(light, false, false, 'normal', 'md', 'glass', 20, 0).container.borderRadius).toBe(0);
    expect(createListItemStyles(light, false, false, 'normal', 'md', 'standard', 20, 10).container.borderRadius).toBeUndefined();
  });

  it('strengthens text and dividers at high contrast', () => {
    const normalLight = createListItemStyles(light, false, false, 'normal');
    const highLight = createListItemStyles(light, false, false, 'high');
    const normalDark = createListItemStyles(dark, true, false, 'normal');
    const highDark = createListItemStyles(dark, true, false, 'high');

    expect(highLight.title.fontWeight).toBe('700');
    expect(highLight.subtitle.color).toBe('#334155');
    expect(highDark.subtitle.color).toBe('rgba(255, 255, 255, 0.85)');
    expect(normalLight.subtitle.color).toBe(light.textSecondary);
    expect(highLight.valueText).toMatchObject({ color: light.text, fontWeight: '600' });
    expect(normalLight.valueText).toMatchObject({ color: light.textSecondary, fontWeight: '400' });

    expect(normalLight.divider).toEqual({ height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(0, 0, 0, 0.08)' });
    expect(normalDark.divider.backgroundColor).toBe('rgba(255, 255, 255, 0.10)');
    expect(highLight.divider).toEqual({ height: 1, backgroundColor: 'rgba(0, 0, 0, 0.25)' });
    expect(highDark.divider.backgroundColor).toBe('rgba(255, 255, 255, 0.30)');
    expect(alpha(highDark.divider.backgroundColor)).toBeGreaterThan(alpha(normalDark.divider.backgroundColor));
  });

  it('builds a divider inset', () => {
    expect(createDividerInsetStyle(56).inset).toEqual({ marginLeft: 56 });
  });
});

describe('createListGroupStyles', () => {
  const originalOS = Platform.OS;
  const setOS = (os: string) => Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });
  afterEach(() => {
    setOS(originalOS);
    jest.restoreAllMocks();
  });

  it('defaults to a card group with the theme card colour', () => {
    const s = createListGroupStyles(light, false, 16);
    expect(s.groupContainer).toMatchObject({ borderRadius: 16, backgroundColor: light.card, borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0.06)' });
    expect(s.groupHeaderTitle.color).toBe(light.textSecondary);
  });

  it('falls back to a built-in card colour when the theme has none', () => {
    expect(createListGroupStyles({ ...light, card: '' }, false, 16).groupContainer.backgroundColor).toBe('#FFFFFF');
    expect(createListGroupStyles({ ...dark, card: '' }, true, 16).groupContainer.backgroundColor).toBe('rgba(255, 255, 255, 0.05)');
  });

  it('uses dark hairlines in dark mode', () => {
    expect(createListGroupStyles(dark, true, 16).groupContainer.borderColor).toBe('rgba(255, 255, 255, 0.10)');
  });

  it.each([
    [false, 'rgba(0, 0, 0, 0.28)'],
    [true, 'rgba(255, 255, 255, 0.35)'],
  ] as const)('high contrast card at dark=%s gets a thicker %s border', (isDark, borderColor) => {
    const s = createListGroupStyles(isDark ? dark : light, isDark, 16, 'card', 'high');
    expect(s.groupContainer).toMatchObject({ borderWidth: 1.5, borderColor });
    expect(s.groupHeaderTitle.color).toBe((isDark ? dark : light).text);
  });

  it.each([
    [false, 'rgba(255, 255, 255, 0.72)', 'rgba(255, 255, 255, 0.88)'],
    [true, 'rgba(24, 27, 38, 0.70)', 'rgba(255, 255, 255, 0.22)'],
  ] as const)('glass group at dark=%s is %s with a %s border, even at high contrast', (isDark, backgroundColor, borderColor) => {
    expect(createListGroupStyles(light, isDark, 16, 'glass', 'high').groupContainer).toMatchObject({ backgroundColor, borderColor, borderWidth: 1.5 });
  });

  it('removes the frame for the clean variant', () => {
    const s = createListGroupStyles(light, false, 16, 'clean', 'high');
    expect(s.groupContainer).toMatchObject({ backgroundColor: 'transparent', borderWidth: 0 });
  });

  it('honours a radius override, including zero', () => {
    expect(createListGroupStyles(light, false, 16, 'card', 'normal', 0).groupContainer.borderRadius).toBe(0);
    expect(createListGroupStyles(light, false, 16, 'card', 'normal', 24).groupContainer.borderRadius).toBe(24);
  });

  it('uses an iOS shadow that the clean variant turns off', () => {
    setOS('ios');
    expect(createListGroupStyles(light, false, 16).groupContainer).toMatchObject({ shadowOpacity: 0.04, shadowRadius: 2 });
    expect(createListGroupStyles(dark, true, 16).groupContainer.shadowOpacity).toBe(0.2);
    expect(createListGroupStyles(light, false, 16, 'clean').groupContainer.shadowOpacity).toBe(0);
  });

  it('uses zero elevation and no shadow keys on Android', () => {
    setOS('android');
    jest.spyOn(Platform, 'select').mockImplementation(((spec: Record<string, unknown>) => spec.android ?? spec.default) as never);
    const container = createListGroupStyles(light, false, 16).groupContainer;
    expect(container.elevation).toBe(0);
    expect(container.shadowOpacity).toBeUndefined();
  });
});

describe('AppBottomSheet styles', () => {
  it('resolves snap points to heights', () => {
    const { height } = jest.requireActual<typeof import('react-native')>('react-native').Dimensions.get('window');
    expect(getSheetHeight()).toBeUndefined();
    expect(getSheetHeight('auto')).toBeUndefined();
    expect(getSheetHeight('half')).toBeCloseTo(height * 0.52);
    expect(getSheetHeight('full')).toBeCloseTo(height * 0.9);
    expect(getSheetHeight(320)).toBe(320);
  });

  it('uses solid default surfaces that differ between light and dark', () => {
    const l = createBottomSheetStyles(light, false, 16);
    const d = createBottomSheetStyles(dark, true, 16);
    expect(l.sheet).toMatchObject({ backgroundColor: '#FFFFFF', borderColor: 'rgba(0, 0, 0, 0.08)', borderTopWidth: 1, shadowOpacity: 0.15 });
    expect(d.sheet).toMatchObject({ backgroundColor: '#181C28', borderColor: 'rgba(255, 255, 255, 0.12)' });
    expect(l.handle.backgroundColor).toBe('rgba(0, 0, 0, 0.25)');
    expect(d.handle.backgroundColor).toBe('rgba(255, 255, 255, 0.35)');
    expect(l.header.borderBottomColor).toBe('rgba(0, 0, 0, 0.08)');
    expect(d.header.borderBottomColor).toBe('rgba(255, 255, 255, 0.10)');
    expect(l.subtitle.color).toBe(light.textSecondary);
  });

  it.each([
    [false, 'rgba(0, 0, 0, 0.30)', '#334155'],
    [true, 'rgba(255, 255, 255, 0.40)', 'rgba(255, 255, 255, 0.85)'],
  ] as const)('high contrast at dark=%s thickens the border to %s and darkens the subtitle', (isDark, borderColor, subtitle) => {
    const normal = createBottomSheetStyles(isDark ? dark : light, isDark, 16);
    const high = createBottomSheetStyles(isDark ? dark : light, isDark, 16, 'high');
    expect(high.sheet).toMatchObject({ borderColor, borderTopWidth: 1.5, borderLeftWidth: 1.5, borderRightWidth: 1.5, shadowOpacity: 0.25 });
    expect(high.subtitle.color).toBe(subtitle);
    expect(alpha(high.sheet.borderColor)).toBeGreaterThan(alpha(normal.sheet.borderColor));
  });

  it.each([
    [false, 'rgba(255, 255, 255, 0.92)', 'rgba(255, 255, 255, 0.85)'],
    [true, 'rgba(24, 28, 42, 0.90)', 'rgba(255, 255, 255, 0.20)'],
  ] as const)('glass at dark=%s is %s with a %s border, even at high contrast', (isDark, backgroundColor, borderColor) => {
    expect(createBottomSheetStyles(light, isDark, 16, 'high', true).sheet).toMatchObject({ backgroundColor, borderColor, borderTopWidth: 1.5 });
  });

  it.each([
    ['sm', 15, 16, 12],
    ['md', 17, 20, 16],
    ['lg', 19, 24, 20],
  ] as const)('%s size uses title %s and padding %s/%s', (size, fontSize, paddingHorizontal, paddingVertical) => {
    const s = createBottomSheetStyles(light, false, 16, 'normal', false, size);
    expect(s.title.fontSize).toBe(fontSize);
    expect(s.content).toEqual({ paddingHorizontal, paddingVertical });
    expect(s.header.paddingHorizontal).toBe(paddingHorizontal);
  });

  it('caps the top radius at 24 unless overridden', () => {
    expect(createBottomSheetStyles(light, false, 16).sheet.borderTopLeftRadius).toBe(16);
    expect(createBottomSheetStyles(light, false, 40).sheet.borderTopRightRadius).toBe(24);
    expect(createBottomSheetStyles(light, false, 40, 'normal', false, 'md', 32).sheet.borderTopLeftRadius).toBe(32);
    expect(createBottomSheetStyles(light, false, 40, 'normal', false, 'md', 0).sheet.borderTopLeftRadius).toBe(0);
  });

  it('exposes different backdrops for light and dark', () => {
    const s = createBottomSheetStyles(light, false, 16);
    expect(s.backdropLight.backgroundColor).toBe('rgba(15, 23, 42, 0.50)');
    expect(s.backdropDark.backgroundColor).toBe('rgba(0, 0, 0, 0.70)');
  });
});
