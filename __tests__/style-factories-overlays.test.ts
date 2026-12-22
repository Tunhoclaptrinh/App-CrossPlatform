import { Platform } from 'react-native';
import { Colors } from '@/constants/colors';
import { BorderRadius, RadiusPresets } from '@/constants/theme';
import type { RadiusPresetConfig } from '@/constants/theme';
import { readableAccentColor } from '@/utils/colorContrast';
import type { ControlContrast } from '@/components/common/surfaceUtils';
import { ACTION_SHEET_SIZES, createActionSheetStyles } from '@/components/common/AppActionSheet/styles';
import { getVariantContainerStyle } from '@/components/common/LoadingOverlay/styles';
import { ACCORDION_SIZES, createAccordionStyles } from '@/components/common/AppAccordion/styles';
import { TOAST_COLORS, TOAST_SIZES, createToastStyles } from '@/components/common/AppToast/styles';
import { RADIO_SIZES, createRadioStyles } from '@/components/common/AppRadio/styles';
import { getCenterTitlePadding, getContainerHeight, getHeaderBackgroundStyle } from '@/components/common/AppHeader/styles';
import { getNavHeight } from '@/components/common/AppBottomNav/styles';
import { getBadgeColors, getBadgeContainerStyle, getBadgeRadius, styles as badgeStyles } from '@/components/common/AppBadge/styles';
import { getDialogContainerThemedStyle, getDialogIconThemedStyle } from '@/components/common/ConfirmDialog/styles';
import { getDividerColor } from '@/components/common/AppDivider/styles';
import { OTP_SIZES, createOtpStyles } from '@/components/common/AppOtpInput/styles';

const light = Colors.light;
const dark = Colors.dark;
const radius = RadiusPresets.standard;
const alpha = (color: unknown) => Number(/,\s*([\d.]+)\)$/.exec(String(color))?.[1]);

const originalOS = Platform.OS;
const setOS = (os: string) => Object.defineProperty(Platform, 'OS', { get: () => os, configurable: true });

/** Loads a styles module fresh with Platform.OS pinned, for module-level platform branches. */
const loadOn = <T extends object>(os: 'ios' | 'android', path: string): T => {
  let mod: T | undefined;
  jest.isolateModules(() => {
    const rn = jest.requireActual<typeof import('react-native')>('react-native');
    Object.defineProperty(rn.Platform, 'OS', { get: () => os, configurable: true });
    jest.spyOn(rn.Platform, 'select').mockImplementation(((spec: Record<string, unknown>) => spec[os] ?? spec.default) as never);
    mod = jest.requireActual<T>(path);
  });
  return mod as T;
};

afterEach(() => {
  setOS(originalOS);
  jest.restoreAllMocks();
});

describe('createActionSheetStyles', () => {
  const sheet = (contrast: ControlContrast, isDark = false, isGlass = false) =>
    createActionSheetStyles(isDark ? dark : light, radius, isDark, contrast, isGlass);

  it.each([
    ['normal', false, false, 1, 'rgba(0, 0, 0, 0.08)', 0.18],
    ['normal', true, false, 1, 'rgba(255, 255, 255, 0.1)', 0.18],
    ['high', false, false, 1.5, 'rgba(0, 0, 0, 0.30)', 0.28],
    ['high', true, true, 1.5, 'rgba(255, 255, 255, 0.35)', 0.28],
    ['subtle', false, true, 0.5, 'rgba(0, 0, 0, 0.04)', 0.1],
    ['subtle', true, false, 0.5, 'rgba(255, 255, 255, 0.06)', 0.1],
    ['normal', false, true, 1, 'rgba(255, 255, 255, 0.75)', 0.18],
    ['normal', true, true, 1, 'rgba(255, 255, 255, 0.22)', 0.18],
  ] as const)('%s / dark=%s / glass=%s border is %spx %s with shadow %s', (contrast, isDark, isGlass, borderWidth, borderColor, shadowOpacity) => {
    expect(sheet(contrast, isDark, isGlass).contentBlock).toMatchObject({ borderWidth, borderColor, shadowOpacity });
  });

  it('high contrast borders and shadows are stronger than normal', () => {
    for (const isDark of [false, true]) {
      const normal = sheet('normal', isDark).contentBlock;
      const high = sheet('high', isDark).contentBlock;
      expect(high.borderWidth).toBeGreaterThan(normal.borderWidth as number);
      expect(alpha(high.borderColor)).toBeGreaterThan(alpha(normal.borderColor));
      expect(high.shadowOpacity).toBeGreaterThan(normal.shadowOpacity as number);
    }
  });

  it.each([
    [false, false, '#FFFFFF'],
    [true, false, '#1E2433'],
    [false, true, 'rgba(255, 255, 255, 0.94)'],
    [true, true, 'rgba(26, 34, 52, 0.92)'],
  ] as const)('surface at dark=%s / glass=%s is %s', (isDark, isGlass, backgroundColor) => {
    expect(sheet('normal', isDark, isGlass).contentBlock.backgroundColor).toBe(backgroundColor);
  });

  it('switches dividers, icon tiles and the cancel block between light and dark', () => {
    const l = sheet('normal');
    const d = sheet('normal', true);
    expect(l.headerBox.borderBottomColor).toBe('rgba(0, 0, 0, 0.06)');
    expect(d.headerBox.borderBottomColor).toBe('rgba(255, 255, 255, 0.08)');
    expect(l.searchContainer.borderBottomColor).toBe('rgba(0, 0, 0, 0.06)');
    expect(d.searchContainer.borderBottomColor).toBe('rgba(255, 255, 255, 0.08)');
    expect(l.actionItem.borderBottomColor).toBe('rgba(0, 0, 0, 0.05)');
    expect(d.actionItem.borderBottomColor).toBe('rgba(255, 255, 255, 0.06)');
    expect(l.iconContainer.backgroundColor).toBe('rgba(0, 0, 0, 0.04)');
    expect(d.iconContainer.backgroundColor).toBe('rgba(255, 255, 255, 0.06)');
    expect(l.iconContainerDestructive.backgroundColor).toBe('rgba(239, 68, 68, 0.1)');
    expect(d.iconContainerDestructive.backgroundColor).toBe('rgba(239, 68, 68, 0.15)');
    expect(l.cancelBlock).toMatchObject({ backgroundColor: 'rgba(255, 255, 255, 0.80)', borderColor: 'rgba(255, 255, 255, 0.90)', shadowOpacity: 0.08 });
    expect(d.cancelBlock).toMatchObject({ backgroundColor: 'rgba(30, 41, 59, 0.75)', borderColor: 'rgba(255, 255, 255, 0.20)', shadowOpacity: 0.22 });
    expect(sheet('high').cancelBlock.shadowOpacity).toBe(0.28);
    expect(l.cancelText.color).toBe(light.primary);
  });

  it('bolds labels and darkens descriptions at high contrast', () => {
    expect(sheet('normal').actionLabel.fontWeight).toBe('600');
    expect(sheet('normal').actionLabelDestructive).toEqual({ color: '#EF4444', fontWeight: '600' });
    expect(sheet('high').actionLabel.fontWeight).toBe('700');
    expect(sheet('high').actionLabelDestructive.fontWeight).toBe('700');
    expect(sheet('normal').actionDesc.color).toBe(light.textSecondary);
    expect(sheet('high').actionDesc.color).toBe('#334155');
    expect(sheet('high', true).actionDesc.color).toBe('rgba(255, 255, 255, 0.85)');
  });

  it.each(['sm', 'md', 'lg'] as const)('sizes the %s sheet from ACTION_SHEET_SIZES', (size) => {
    const s = createActionSheetStyles(light, radius, false, 'normal', false, size);
    const cfg = ACTION_SHEET_SIZES[size];
    expect(s.actionItem).toMatchObject({ paddingHorizontal: cfg.itemPaddingH, paddingVertical: cfg.itemPaddingV });
    expect(s.actionLabel.fontSize).toBe(cfg.labelSize);
    expect(s.actionDesc.fontSize).toBe(cfg.descSize);
    expect(s.iconContainer).toMatchObject({ width: cfg.iconBox, height: cfg.iconBox });
    expect(s.cancelButton.paddingVertical).toBe(cfg.cancelPaddingV);
    expect(s.cancelText.fontSize).toBe(cfg.cancelSize);
  });

  it('falls back to md for an unknown size', () => {
    expect(createActionSheetStyles(light, radius, false, 'normal', false, 'xl' as never).actionLabel.fontSize).toBe(15.5);
  });

  it('resolves card and cancel radii from tokens or an override', () => {
    const tokens: RadiusPresetConfig = { ...radius, card: 18, control: 10, pill: 20, smControl: 6 };
    const s = createActionSheetStyles(light, tokens, false);
    expect(s.contentBlock.borderRadius).toBe(18);
    expect(s.cancelBlock.borderRadius).toBe(18);
    expect(createActionSheetStyles(light, { ...tokens, control: 9999 }, false).cancelBlock.borderRadius).toBe(9999);
    expect(createActionSheetStyles(light, { ...tokens, pill: 9999 }, false).cancelBlock.borderRadius).toBe(9999);
    const overridden = createActionSheetStyles(light, { ...tokens, pill: 9999 }, false, 'normal', false, 'md', 0);
    expect(overridden.contentBlock.borderRadius).toBe(0);
    expect(overridden.cancelBlock.borderRadius).toBe(0);
  });

  it('derives the icon tile radius from the box when smControl is zero', () => {
    expect(createActionSheetStyles(light, { ...radius, smControl: 6 }, false).iconContainer.borderRadius).toBe(6);
    expect(createActionSheetStyles(light, { ...radius, smControl: 0 }, false).iconContainer.borderRadius).toBe(7);
  });

  it('pads the sheet for the iOS home indicator only on iOS', () => {
    setOS('ios');
    expect(sheet('normal').sheetWrapper.paddingBottom).toBe(34);
    setOS('android');
    expect(sheet('normal').sheetWrapper.paddingBottom).toBe(20);
  });
});

describe('LoadingOverlay getVariantContainerStyle', () => {
  it.each([
    ['normal', false, 'rgba(0, 0, 0, 0.08)', 1],
    ['normal', true, 'rgba(255, 255, 255, 0.12)', 1],
    ['high', false, '#94A3B8', 1.5],
    ['high', true, '#64748B', 1.5],
  ] as const)('card at %s / dark=%s has a %s border at %spx', (contrast, isDark, borderColor, borderWidth) => {
    expect(getVariantContainerStyle('card', isDark ? dark : light, radius, isDark, false, undefined, contrast)).toEqual({
      borderRadius: radius.card,
      backgroundColor: (isDark ? dark : light).card,
      borderColor,
      borderWidth,
    });
  });

  it.each([
    ['normal', false, 'rgba(0, 0, 0, 0.08)', 1, 'rgba(255, 255, 255, 0.90)'],
    ['normal', true, 'rgba(255, 255, 255, 0.14)', 1, 'rgba(22, 27, 40, 0.88)'],
    ['high', false, 'rgba(0, 0, 0, 0.20)', 1.5, 'rgba(255, 255, 255, 0.90)'],
    ['high', true, 'rgba(255, 255, 255, 0.35)', 1.5, 'rgba(22, 27, 40, 0.88)'],
  ] as const)('glass at %s / dark=%s has a %s border at %spx on iOS', (contrast, isDark, borderColor, borderWidth, backgroundColor) => {
    expect(getVariantContainerStyle('glass', light, radius, isDark, false, undefined, contrast)).toEqual({
      borderRadius: radius.card,
      backgroundColor,
      borderColor,
      borderWidth,
    });
  });

  it('uses opaque glass backgrounds on Android', () => {
    jest.spyOn(Platform, 'select').mockImplementation(((spec: Record<string, unknown>) => spec.android ?? spec.default) as never);
    expect(getVariantContainerStyle('glass', light, radius, false).backgroundColor).toBe('#FFFFFF');
    expect(getVariantContainerStyle('glass', light, radius, true).backgroundColor).toBe('#171B26');
  });

  it('turns a card into glass under the glass theme only', () => {
    expect(getVariantContainerStyle('card', light, radius, false, true)).toEqual(getVariantContainerStyle('glass', light, radius, false));
    expect(getVariantContainerStyle('pill', light, radius, false, true)).toEqual(getVariantContainerStyle('pill', light, radius, false));
  });

  it.each([
    ['normal', false, 'rgba(0, 0, 0, 0.08)', 1, '#FFFFFF'],
    ['normal', true, 'rgba(255, 255, 255, 0.12)', 1, '#161B26'],
    ['high', false, 'rgba(0, 0, 0, 0.20)', 1.5, '#FFFFFF'],
    ['high', true, 'rgba(255, 255, 255, 0.35)', 1.5, '#161B26'],
  ] as const)('pill at %s / dark=%s has a %s border at %spx', (contrast, isDark, borderColor, borderWidth, backgroundColor) => {
    expect(getVariantContainerStyle('pill', light, radius, isDark, false, undefined, contrast)).toEqual({
      borderRadius: radius.pill,
      backgroundColor,
      borderColor,
      borderWidth,
    });
  });

  it('keeps the minimal variant frameless', () => {
    expect(getVariantContainerStyle('minimal', light, radius, true, true, 20, 'high')).toEqual({
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
    });
  });

  it('applies a radius override to card, glass and pill, including zero', () => {
    expect(getVariantContainerStyle('card', light, radius, false, false, 0).borderRadius).toBe(0);
    expect(getVariantContainerStyle('glass', light, radius, false, false, 7).borderRadius).toBe(7);
    expect(getVariantContainerStyle('pill', light, radius, false, false, 5).borderRadius).toBe(5);
  });

  it('falls back to the card look for an unknown variant', () => {
    expect(getVariantContainerStyle('mystery' as never, light, radius, false)).toEqual(getVariantContainerStyle('card', light, radius, false));
  });

  it('adds iOS shadows and a Menlo badge font on iOS only', () => {
    const ios = loadOn<typeof import('@/components/common/LoadingOverlay/styles')>('ios', '../src/components/common/LoadingOverlay/styles').styles;
    const android = loadOn<typeof import('@/components/common/LoadingOverlay/styles')>('android', '../src/components/common/LoadingOverlay/styles').styles;
    expect(ios.boxCard).toMatchObject({ shadowOpacity: 0.1, shadowRadius: 18 });
    expect(ios.boxGlass).toMatchObject({ shadowOpacity: 0.1, shadowRadius: 18 });
    expect(ios.boxPill).toMatchObject({ shadowOpacity: 0.08, shadowRadius: 10 });
    expect(ios.progressBadgeText.fontFamily).toBe('Menlo');
    expect(android.boxCard.shadowOpacity).toBeUndefined();
    expect(android.boxGlass.shadowOpacity).toBeUndefined();
    expect(android.boxPill.shadowOpacity).toBeUndefined();
    expect(android.progressBadgeText.fontFamily).toBe('monospace');
  });
});

describe('createAccordionStyles', () => {
  it.each([
    ['card', 'normal', false, '#FFFFFF', 'rgba(0, 0, 0, 0.12)', 1],
    ['card', 'normal', true, '#1E2433', 'rgba(255, 255, 255, 0.12)', 1],
    ['card', 'high', false, '#FFFFFF', 'rgba(0, 0, 0, 0.32)', 1.5],
    ['card', 'high', true, '#1E2433', 'rgba(255, 255, 255, 0.35)', 1.5],
    ['glass', 'high', false, 'rgba(255, 255, 255, 0.82)', 'rgba(255, 255, 255, 0.85)', 1.5],
    ['glass', 'normal', true, 'rgba(26, 34, 52, 0.75)', 'rgba(255, 255, 255, 0.22)', 1],
    ['clean', 'high', false, 'transparent', 'rgba(0, 0, 0, 0.12)', 0],
  ] as const)('%s at %s / dark=%s is %s with a %s %spx border', (variant, contrast, isDark, backgroundColor, borderColor, borderWidth) => {
    expect(createAccordionStyles(isDark ? dark : light, isDark, 12, variant, contrast).container).toEqual({
      borderRadius: 12,
      backgroundColor,
      borderColor,
      borderWidth,
      overflow: 'hidden',
    });
  });

  it('uses card, normal and md by default', () => {
    const s = createAccordionStyles(light, false, 12);
    expect(s.container.borderColor).toBe('rgba(0, 0, 0, 0.12)');
    expect(s.title).toMatchObject({ fontSize: 15, fontWeight: '600', color: light.text });
    expect(s.subtitle.color).toBe(light.textSecondary);
    expect(s.iconBox.backgroundColor).toBe(`${light.primary}15`);
  });

  it('bolds the title and darkens the subtitle at high contrast', () => {
    expect(createAccordionStyles(light, false, 12, 'card', 'high').title.fontWeight).toBe('700');
    expect(createAccordionStyles(light, false, 12, 'card', 'high').subtitle.color).toBe('#334155');
    expect(createAccordionStyles(dark, true, 12, 'card', 'high').subtitle.color).toBe('rgba(255, 255, 255, 0.85)');
  });

  it.each(['sm', 'md', 'lg'] as const)('sizes the %s accordion from ACCORDION_SIZES', (size) => {
    const s = createAccordionStyles(light, false, 12, 'card', 'normal', size);
    const cfg = ACCORDION_SIZES[size];
    expect(s.header).toMatchObject({ paddingHorizontal: cfg.headerPaddingHorizontal, paddingVertical: cfg.headerPaddingVertical });
    expect(s.iconBox).toMatchObject({ width: cfg.iconBoxSize, borderRadius: Math.round(cfg.iconBoxSize * 0.25) });
    expect(s.title.fontSize).toBe(cfg.titleSize);
    expect(s.subtitle.fontSize).toBe(cfg.subtitleSize);
    expect(s.contentWrapper).toMatchObject({ paddingHorizontal: cfg.contentPadding, paddingBottom: cfg.contentPadding });
  });

  it('falls back to md for an unknown size', () => {
    expect(createAccordionStyles(light, false, 12, 'card', 'normal', 'xl' as never).title.fontSize).toBe(15);
  });

  it('caps the radius at 16 unless overridden', () => {
    expect(createAccordionStyles(light, false, 24).container.borderRadius).toBe(16);
    expect(createAccordionStyles(light, false, 24, 'card', 'normal', 'md', 30).container.borderRadius).toBe(30);
    expect(createAccordionStyles(light, false, 24, 'card', 'normal', 'md', 0).container.borderRadius).toBe(0);
  });
});

describe('createToastStyles', () => {
  it.each(['success', 'error', 'warning', 'info'] as const)('colours a %s toast from TOAST_COLORS', (type) => {
    const conf = TOAST_COLORS[type];
    expect(createToastStyles(false, type).pillContainer).toMatchObject({ backgroundColor: conf.bgLight, borderColor: conf.border, borderWidth: 1, shadowOpacity: 0.22 });
    expect(createToastStyles(true, type).pillContainer.backgroundColor).toBe(conf.bgDark);
    expect(createToastStyles(false, type, 'top', 'md', 'high').pillContainer).toMatchObject({ borderColor: conf.borderHigh, borderWidth: 1.5, shadowOpacity: 0.35 });
    expect(alpha(conf.borderHigh)).toBeGreaterThan(alpha(conf.border));
  });

  it('defaults to an info toast at the top, md, normal contrast', () => {
    expect(createToastStyles(false)).toEqual(createToastStyles(false, 'info', 'top', 'md', 'normal'));
  });

  it.each([
    ['ios', 'top', { top: 56 }],
    ['android', 'top', { top: 24 }],
    ['ios', 'bottom', { bottom: 44 }],
    ['android', 'bottom', { bottom: 28 }],
  ] as const)('on %s a %s toast sits at %o', (os, position, offset) => {
    setOS(os);
    const wrapper = createToastStyles(false, 'info', position).wrapper;
    expect(wrapper).toMatchObject(offset);
    expect(wrapper).not.toHaveProperty(position === 'top' ? 'bottom' : 'top');
  });

  it.each([
    [false, 'normal', '#0F172A', '#334155', '500'],
    [false, 'high', '#0F172A', '#0F172A', '600'],
    [true, 'normal', '#FFFFFF', 'rgba(255, 255, 255, 0.90)', '500'],
    [true, 'high', '#FFFFFF', '#FFFFFF', '600'],
  ] as const)('dark=%s / %s text uses title %s and message %s', (isDark, contrast, title, message, fontWeight) => {
    const s = createToastStyles(isDark, 'info', 'top', 'md', contrast);
    expect(s.title.color).toBe(title);
    expect(s.message).toMatchObject({ color: message, fontWeight });
  });

  it.each(['sm', 'md', 'lg'] as const)('sizes the %s toast from TOAST_SIZES', (size) => {
    const s = createToastStyles(false, 'info', 'top', size);
    const cfg = TOAST_SIZES[size];
    expect(s.pillContainer).toMatchObject({ paddingHorizontal: cfg.paddingHorizontal, paddingVertical: cfg.paddingVertical, borderRadius: cfg.borderRadius, gap: cfg.gap });
    expect(s.title.fontSize).toBe(cfg.titleSize);
    expect(s.message.fontSize).toBe(cfg.messageSize);
  });

  it('falls back to md for an unknown size and honours a radius override', () => {
    expect(createToastStyles(false, 'info', 'top', 'xl' as never).pillContainer.borderRadius).toBe(24);
    expect(createToastStyles(false, 'info', 'top', 'lg', 'normal', 0).pillContainer.borderRadius).toBe(0);
  });
});

describe('createRadioStyles', () => {
  it.each([
    ['normal', false, 'rgba(0, 0, 0, 0.32)', 1.5],
    ['normal', true, 'rgba(255, 255, 255, 0.40)', 1.5],
    ['high', false, 'rgba(0, 0, 0, 0.65)', 2],
    ['high', true, 'rgba(255, 255, 255, 0.70)', 2],
    ['subtle', false, 'rgba(0, 0, 0, 0.18)', 1.5],
    ['subtle', true, 'rgba(255, 255, 255, 0.22)', 1.5],
  ] as const)('unselected %s / dark=%s ring is %s at %spx', (contrast, isDark, borderColor, borderWidth) => {
    expect(createRadioStyles(light, isDark, 'md', false, false, contrast).outerCircle).toMatchObject({ borderColor, borderWidth });
  });

  it('orders ring opacity subtle < normal < high', () => {
    for (const isDark of [false, true]) {
      const ring = (contrast: ControlContrast) => alpha(createRadioStyles(light, isDark, 'md', false, false, contrast).outerCircle.borderColor);
      expect(ring('subtle')).toBeLessThan(ring('normal'));
      expect(ring('normal')).toBeLessThan(ring('high'));
    }
  });

  it('uses the primary ring when selected, in any contrast', () => {
    expect(createRadioStyles(light, false, 'md', true, false, 'high').outerCircle.borderColor).toBe(light.primary);
    expect(createRadioStyles(dark, true, 'md', true).outerCircle.borderColor).toBe(dark.primary);
  });

  it.each([
    [false, false, '#FFFFFF'],
    [false, true, '#FFFFFF'],
    [true, false, 'rgba(255, 255, 255, 0.06)'],
    [true, true, 'rgba(255, 255, 255, 0.08)'],
  ] as const)('dark=%s / selected=%s fills the ring with %s', (isDark, selected, backgroundColor) => {
    expect(createRadioStyles(light, isDark, 'md', selected).outerCircle.backgroundColor).toBe(backgroundColor);
  });

  it.each([
    ['sm', 13.5],
    ['md', 14.5],
    ['lg', 16],
  ] as const)('sizes the %s radio with a %spx label', (size, fontSize) => {
    const s = createRadioStyles(light, false, size, true);
    const { outer, inner } = RADIO_SIZES[size];
    expect(s.outerCircle).toMatchObject({ width: outer, height: outer, borderRadius: outer / 2 });
    expect(s.innerDot).toMatchObject({ width: inner, borderRadius: inner / 2, backgroundColor: light.primary });
    expect(s.label.fontSize).toBe(fontSize);
  });

  it('defaults to the md size', () => {
    expect(createRadioStyles(light, false, undefined, false).outerCircle.width).toBe(RADIO_SIZES.md.outer);
  });

  it('dims a disabled radio', () => {
    expect(createRadioStyles(light, false, 'md', false).container.opacity).toBe(1);
    expect(createRadioStyles(light, false, 'md', false, true).container.opacity).toBe(0.45);
  });
});

describe('AppHeader style helpers', () => {
  it('adds opacity to the header background only when given', () => {
    expect(getHeaderBackgroundStyle('#123456')).toEqual({ backgroundColor: '#123456' });
    expect(getHeaderBackgroundStyle('#123456', 0)).toEqual({ backgroundColor: '#123456', opacity: 0 });
  });

  it('mirrors the left clearance unless a right clearance is given', () => {
    expect(getCenterTitlePadding(44, 60)).toEqual({ paddingTop: 44, paddingLeft: 60, paddingRight: 60 });
    expect(getCenterTitlePadding(44, 60, 0)).toEqual({ paddingTop: 44, paddingLeft: 60, paddingRight: 0 });
  });

  it.each([
    [false, undefined, { paddingTop: 20, minHeight: 68 }],
    [false, 56, { paddingTop: 20, height: 76 }],
    [true, undefined, { paddingBottom: 20, minHeight: 68 }],
    [true, 56, { paddingBottom: 20, height: 76 }],
  ] as const)('bottom=%s with base height %s gives %o', (isBottom, baseHeight, expected) => {
    expect(getContainerHeight(20, baseHeight, isBottom)).toEqual(expected);
  });

  it('defaults to a top header', () => {
    expect(getContainerHeight(10)).toEqual({ paddingTop: 10, minHeight: 58 });
  });

  it('drops Android elevation on capsules and buttons but keeps it on the dropdown', () => {
    type HeaderStyles = typeof import('@/components/common/AppHeader/styles');
    const ios = loadOn<HeaderStyles>('ios', '../src/components/common/AppHeader/styles').styles;
    const android = loadOn<HeaderStyles>('android', '../src/components/common/AppHeader/styles').styles;
    for (const key of ['capsuleActionGroupLight', 'capsuleActionGroupDark'] as const) {
      expect(ios[key].elevation).toBe(3);
      expect(android[key].elevation).toBe(0);
    }
    for (const key of ['backCircleBtnLight', 'backCircleBtnDark', 'capsuleCancelBtnLight', 'capsuleCancelBtnDark'] as const) {
      expect(ios[key].elevation).toBe(2);
      expect(android[key].elevation).toBe(0);
    }
    for (const key of ['suggestionsDropdownLight', 'suggestionsDropdownDark'] as const) {
      expect(ios[key].elevation).toBe(2);
      expect(android[key].elevation).toBe(3);
    }
    expect(ios.capsuleActionGroupDark.shadowOpacity).toBeGreaterThan(ios.capsuleActionGroupLight.shadowOpacity as number);
  });
});

describe('AppBottomNav styles', () => {
  it.each([
    ['sm', 52, 54],
    ['md', 60, 62],
    ['lg', 68, 70],
  ] as const)('%s nav is %s docked and %s floating', (size, docked, floating) => {
    expect(getNavHeight(size)).toBe(docked);
    expect(getNavHeight(size, true)).toBe(floating);
  });

  it('defaults to md and treats an unknown size as md', () => {
    expect(getNavHeight()).toBe(60);
    expect(getNavHeight('xl' as never, true)).toBe(62);
  });

  it('uses platform-specific elevations', () => {
    type NavStyles = typeof import('@/components/common/AppBottomNav/styles');
    const ios = loadOn<NavStyles>('ios', '../src/components/common/AppBottomNav/styles').styles;
    const android = loadOn<NavStyles>('android', '../src/components/common/AppBottomNav/styles').styles;
    expect([ios.standardContainer.elevation, android.standardContainer.elevation]).toEqual([0, 6]);
    expect([ios.floatingPill.elevation, android.floatingPill.elevation]).toEqual([4, 0]);
    expect([ios.frostedGlass.elevation, android.frostedGlass.elevation]).toEqual([2, 0]);
    expect([ios.fabButton.elevation, android.fabButton.elevation]).toEqual([2, 4]);
    expect([ios.fabButtonLifted.elevation, android.fabButtonLifted.elevation]).toEqual([5, 8]);
    expect([ios.fabButtonLiftedTop.elevation, android.fabButtonLiftedTop.elevation]).toEqual([5, 8]);
  });
});

describe('AppBadge styles', () => {
  it.each([
    ['success', 'successLight', 'successText'],
    ['warning', 'warningLight', 'warningText'],
    ['error', 'errorLight', 'errorText'],
    ['info', 'infoLight', 'infoText'],
    ['neutral', 'surfaceSubtle', 'textSecondary'],
  ] as const)('%s badge uses %s on %s', (variant, bg, text) => {
    expect(getBadgeColors(variant, light)).toEqual({ bg: light[bg], text: light[text] });
    expect(getBadgeColors(variant, dark)).toEqual({ bg: dark[bg], text: dark[text] });
  });

  it('uses a readable accent for the primary badge, also as the default', () => {
    expect(getBadgeColors('primary', light)).toEqual({ bg: light.primaryLight, text: readableAccentColor(light) });
    expect(getBadgeColors(undefined, dark)).toEqual({ bg: dark.primaryLight, text: readableAccentColor(dark) });
    expect(getBadgeColors('mystery' as never, light)).toEqual(getBadgeColors('primary', light));
  });

  it('resolves badge radii by shape, with and without tokens', () => {
    expect(getBadgeRadius('sharp')).toBe(3);
    expect(getBadgeRadius('sharp', radius)).toBe(3);
    expect(getBadgeRadius('rounded')).toBe(BorderRadius.sm);
    expect(getBadgeRadius('rounded', radius)).toBe(radius.smControl);
    expect(getBadgeRadius('pill')).toBe(BorderRadius.full);
    expect(getBadgeRadius('pill', radius)).toBe(radius.badge);
    expect(getBadgeRadius()).toBe(BorderRadius.full);
    expect(getBadgeRadius('mystery' as never, radius)).toBe(radius.badge);
  });

  it.each([
    ['sm', 'sizeSm'],
    ['md', 'sizeMd'],
    ['lg', 'sizeLg'],
  ] as const)('%s container uses %s', (size, key) => {
    expect(getBadgeContainerStyle('rounded', size, '#ABCDEF', radius)).toEqual([
      badgeStyles.badge,
      badgeStyles[key],
      { backgroundColor: '#ABCDEF', borderRadius: radius.smControl },
    ]);
  });

  it('defaults the container to a md pill', () => {
    expect(getBadgeContainerStyle(undefined, undefined, '#000')).toEqual([
      badgeStyles.badge,
      badgeStyles.sizeMd,
      { backgroundColor: '#000', borderRadius: BorderRadius.full },
    ]);
  });
});

describe('ConfirmDialog styles', () => {
  it.each([
    ['normal', false, 1, 'rgba(0, 0, 0, 0.08)'],
    ['normal', true, 1, 'rgba(255, 255, 255, 0.12)'],
    ['high', false, 1.5, '#94A3B8'],
    ['high', true, 1.5, '#64748B'],
    ['subtle', false, 0.8, 'rgba(0, 0, 0, 0.06)'],
    ['subtle', true, 0.8, 'rgba(255, 255, 255, 0.08)'],
  ] as const)('%s / dark=%s dialog has a %spx %s border', (contrast, isDark, borderWidth, borderColor) => {
    expect(getDialogContainerThemedStyle(isDark, radius, false, contrast)).toEqual({
      backgroundColor: isDark ? '#1E2433' : '#FFFFFF',
      borderColor,
      borderWidth,
      borderRadius: radius.card,
      position: 'relative',
      overflow: 'hidden',
    });
  });

  it('defaults to normal contrast and a 16px radius without tokens', () => {
    expect(getDialogContainerThemedStyle(false)).toMatchObject({ borderRadius: 16, borderWidth: 1, borderColor: 'rgba(0, 0, 0, 0.08)' });
  });

  it('tints the icon red for destructive dialogs', () => {
    expect(getDialogIconThemedStyle(light, true)).toEqual({ backgroundColor: light.errorLight });
    expect(getDialogIconThemedStyle(dark, false)).toEqual({ backgroundColor: dark.primaryLight });
  });
});

describe('getDividerColor', () => {
  it.each([
    ['normal', false, 'rgba(0, 0, 0, 0.14)'],
    ['normal', true, 'rgba(255, 255, 255, 0.18)'],
    ['high', false, 'rgba(0, 0, 0, 0.30)'],
    ['high', true, 'rgba(255, 255, 255, 0.40)'],
    ['subtle', false, 'rgba(0, 0, 0, 0.06)'],
    ['subtle', true, 'rgba(255, 255, 255, 0.08)'],
  ] as const)('%s / dark=%s is %s', (contrast, isDark, expected) => {
    expect(getDividerColor(light, isDark, contrast)).toBe(expected);
  });

  it('defaults to normal and lets an override win', () => {
    expect(getDividerColor(light, false)).toBe('rgba(0, 0, 0, 0.14)');
    expect(getDividerColor(light, true, 'high', '#FF0000')).toBe('#FF0000');
    expect(getDividerColor(light, true, 'high', '')).toBe('rgba(255, 255, 255, 0.40)');
  });
});

describe('createOtpStyles', () => {
  it.each([
    ['standard', 'normal', false, '#FFFFFF', 'rgba(0, 0, 0, 0.22)', 1],
    ['standard', 'normal', true, '#1E2433', 'rgba(255, 255, 255, 0.18)', 1],
    ['standard', 'high', false, '#FFFFFF', 'rgba(0, 0, 0, 0.45)', 1.5],
    ['standard', 'high', true, '#1E2433', 'rgba(255, 255, 255, 0.45)', 1.5],
    ['filled', 'normal', false, 'rgba(0, 0, 0, 0.06)', 'transparent', 0],
    ['filled', 'normal', true, 'rgba(255, 255, 255, 0.08)', 'transparent', 0],
    ['filled', 'high', false, 'rgba(0, 0, 0, 0.06)', 'rgba(0, 0, 0, 0.30)', 1.5],
    ['filled', 'high', true, 'rgba(255, 255, 255, 0.08)', 'rgba(255, 255, 255, 0.35)', 1.5],
    ['glass', 'normal', false, 'rgba(255, 255, 255, 0.70)', 'rgba(255, 255, 255, 0.85)', 1],
    ['glass', 'normal', true, 'rgba(30, 41, 59, 0.70)', 'rgba(255, 255, 255, 0.25)', 1],
    ['glass', 'high', true, 'rgba(30, 41, 59, 0.70)', 'rgba(255, 255, 255, 0.45)', 1],
  ] as const)('%s at %s / dark=%s is %s with a %s %spx border', (variant, contrast, isDark, backgroundColor, borderColor, borderWidth) => {
    expect(createOtpStyles(isDark ? dark : light, isDark, 'md', variant, contrast).box).toMatchObject({ backgroundColor, borderColor, borderWidth });
  });

  it('marks errors with a thick error border everywhere', () => {
    const s = createOtpStyles(light, false, 'md', 'filled', 'normal', true);
    expect(s.box).toMatchObject({ borderColor: light.error, borderWidth: 1.5 });
    expect(s.boxFocused.borderColor).toBe(light.error);
    expect(s.boxFilled.borderColor).toBe(light.error);
  });

  it('uses primary focus and theme filled borders normally, the strong border at high contrast', () => {
    const normal = createOtpStyles(light, false);
    expect(normal.boxFocused).toMatchObject({ borderColor: light.primary, borderWidth: 2, shadowColor: light.primary });
    expect(normal.boxFilled.borderColor).toBe(light.border);
    expect(createOtpStyles(light, false, 'md', 'standard', 'high').boxFilled.borderColor).toBe('rgba(0, 0, 0, 0.45)');
  });

  it.each(['sm', 'md', 'lg'] as const)('sizes the %s box from OTP_SIZES', (size) => {
    const s = createOtpStyles(light, false, size);
    const cfg = OTP_SIZES[size];
    expect(s.box).toMatchObject({ width: cfg.width, height: cfg.height, borderRadius: cfg.borderRadius });
    expect(s.container.gap).toBe(cfg.gap);
    expect(s.boxText.fontSize).toBe(cfg.fontSize);
    expect(s.secureDot).toMatchObject({ width: cfg.dotSize, borderRadius: cfg.dotSize / 2 });
  });

  it('falls back to md for an unknown size', () => {
    expect(createOtpStyles(light, false, 'xl' as never).box.width).toBe(48);
  });
});
