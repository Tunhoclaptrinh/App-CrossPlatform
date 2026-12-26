import React from 'react';
import { Modal, Text, TouchableOpacity, View } from 'react-native';
import { BlurView } from '@react-native-community/blur';
import TestRenderer, { act } from 'react-test-renderer';
import i18n from '@/i18n';
import { useAppStore } from '@/hooks/useAppStore';
import { haptics } from '@/utils/haptics';
import { ThemeStudioModal } from '@/components/common/ThemeStudioModal';
import { createThemeStudioStyles } from '@/components/common/ThemeStudioModal/styles';
import { AccentPalettes, Colors } from '@/constants/colors';
import { RadiusPresets } from '@/constants/theme';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 44, bottom: 30, left: 0, right: 0 }),
}));

type Node = TestRenderer.ReactTestInstance;

const BASE = {
  themeMode: 'light',
  themeStyle: 'liquid',
  accentColor: 'blue',
  radiusPreset: 'smooth',
  globalContrast: 'normal',
  globalShadow: 'none',
  globalControlVariant: 'standard',
  globalControlSize: 'md',
  fontScale: 'standard',
  headerVariant: 'floating-pill',
  reduceMotion: false,
  hapticsEnabled: true,
  language: 'en',
};

let view: TestRenderer.ReactTestRenderer;
const mount = (props: Partial<React.ComponentProps<typeof ThemeStudioModal>> = {}) => {
  const onClose = props.onClose ?? jest.fn();
  act(() => {
    view = TestRenderer.create(<ThemeStudioModal visible onClose={onClose} {...props} />);
  });
  return onClose;
};

beforeAll(async () => {
  await i18n.changeLanguage('en');
});
beforeEach(() => {
  useAppStore.getState().applyThemePreset('default');
  (['light', 'success', 'warning'] as const).forEach(name => jest.spyOn(haptics, name).mockImplementation(() => undefined));
  useAppStore.setState(BASE as never);
});
afterEach(async () => {
  act(() => view?.unmount());
  jest.restoreAllMocks();
  useAppStore.setState({ ...BASE, themeMode: 'dark', language: 'vi' } as never);
  await i18n.changeLanguage('en');
});

const flat = (style: unknown): Record<string, any> =>
  Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean).map(flat)) : ((style as Record<string, any>) ?? {});
const textOf = (node: Node) => ([] as unknown[]).concat(node.props.children).join('');
const texts = () => view.root.findAllByType(Text).map(textOf);
const state = () => useAppStore.getState() as unknown as Record<string, unknown>;
const lightTheme = () => ({ ...Colors.light, primary: AccentPalettes.blue.hex });

/** The option chip (TouchableOpacity) whose label contains `label`. */
const chip = (label: string) =>
  view.root.findAllByType(TouchableOpacity).find(node => node.findAllByType(Text).some(t => textOf(t) === label))!;
const press = (node: Node) =>
  act(() => {
    node.props.onPress();
  });
const segmented = () => view.root.findAll(node => Array.isArray(node.props.options) && typeof node.props.onChange === 'function', { deep: false });
const switches = () => view.root.findAll(node => typeof node.props.onValueChange === 'function' && node.props.label === undefined, { deep: false });
const button = (title: string) => view.root.findAll(node => node.props.title === title && typeof node.props.onPress === 'function', { deep: false })[0];
/** Section badge text: the Text that sits right after the section title. */
const badgeFor = (titleKey: string) => {
  const title = view.root.findAllByType(Text).find(node => textOf(node) === i18n.t(titleKey))!;
  let header: Node = title.parent!;
  while (header.findAllByType(Text).filter(node => textOf(node) !== textOf(title)).length === 0) header = header.parent!;
  const all = header.findAllByType(Text).map(textOf);
  return all[all.length - 1];
};
const backdrop = () => view.root.findAll(node => node.props.accessibilityLabel === i18n.t('common.close') && typeof node.props.onPress === 'function', { deep: false })[0];
const styles = () => createThemeStudioStyles(lightTheme() as never, RadiusPresets.smooth, false);

describe('ThemeStudioModal — shell', () => {
  it('renders a transparent, sliding modal with header texts', () => {
    mount();
    const modal = view.root.findByType(Modal);
    expect(modal.props.visible).toBe(true);
    expect(modal.props.transparent).toBe(true);
    expect(modal.props.animationType).toBe('slide');
    expect(texts()).toEqual(expect.arrayContaining([i18n.t('themeStudio.title'), i18n.t('themeStudio.subtitle')]));
  });

  it('turns off the slide animation when reduce motion is on', () => {
    useAppStore.setState({ reduceMotion: true } as never);
    mount();
    expect(view.root.findByType(Modal).props.animationType).toBe('none');
  });

  it('renders nothing inside when hidden', () => {
    mount({ visible: false });
    expect(view.root.findAllByType(Text)).toHaveLength(0);
  });

  it('closes from the back gesture, the backdrop, the X button and Done', () => {
    const onClose = mount();
    view.root.findByType(Modal).props.onRequestClose();
    press(backdrop());
    press(view.root.findAll(node => node.props.accessibilityLabel === 'Close Studio' && typeof node.props.onPress === 'function')[0]);
    press(button(i18n.t('themeStudio.doneBtn')));
    expect(onClose).toHaveBeenCalledTimes(4);
  });

  it('uses a light blurred backdrop in light mode', () => {
    mount();
    const pressable = backdrop();
    const dim = pressable.findAllByType(View).find(node => flat(node.props.style).backgroundColor === styles().backdropLight.backgroundColor);
    expect(dim).toBeDefined();
    const blur = view.root.findByType(BlurView);
    expect(blur.props.blurType).toBe('light');
    expect(blur.props.reducedTransparencyFallbackColor).toBe('rgba(0, 0, 0, 0.4)');
  });

  it('uses a dark blurred backdrop in dark mode', () => {
    useAppStore.setState({ themeMode: 'dark' } as never);
    mount();
    const blur = view.root.findByType(BlurView);
    expect(blur.props.blurType).toBe('dark');
    expect(blur.props.reducedTransparencyFallbackColor).toBe('rgba(0, 0, 0, 0.7)');
    const dim = backdrop().findAllByType(View).find(node => flat(node.props.style).backgroundColor === 'rgba(0, 0, 0, 0.75)');
    expect(dim).toBeDefined();
  });

  it('resets every theme setting with a warning haptic', () => {
    useAppStore.setState({ accentColor: 'rose', radiusPreset: 'sharp', fontScale: 'large', hapticsEnabled: false } as never);
    mount();
    press(button(i18n.t('themeStudio.defaultBtn')));
    expect(haptics.warning).toHaveBeenCalled();
    expect(state()).toMatchObject({ accentColor: 'blue', radiusPreset: 'standard', fontScale: 'standard', hapticsEnabled: true, themeMode: 'light', themeStyle: 'apple-glass' });
  });
});

describe('ThemeStudioModal — selected preset reset', () => {
  it('restores the EveSense preset through the same shared reset button', () => {
    useAppStore.getState().applyThemePreset('evesense');
    useAppStore.setState({ accentColor: 'rose', themeMode: 'light' });
    mount();
    press(button(i18n.t('themeStudio.defaultBtn')));
    expect(state()).toMatchObject({
      themePreset: 'evesense', accentColor: 'blue', radiusPreset: 'smooth',
      themeMode: 'dark', themeStyle: 'liquid', meshVariant: 'minimal',
    });
  });
});

describe('ThemeStudioModal — appearance mode', () => {
  it.each([
    ['light', 'Light'],
    ['dark', 'Dark'],
  ] as const)('badges and highlights %s mode', (themeMode, label) => {
    useAppStore.setState({ themeMode } as never);
    mount();
    expect(badgeFor('themeStudio.modeTitle')).toBe(i18n.t(`common.${themeMode}`));
    const active = chip(label);
    expect(flat(active.props.style).borderWidth).toBe(1.5);
    const other = chip(themeMode === 'light' ? 'Dark' : 'Light');
    expect(flat(other.props.style).borderWidth).not.toBe(1.5);
  });

  it('labels system mode in English', () => {
    useAppStore.setState({ themeMode: 'system' } as never);
    mount();
    expect(badgeFor('themeStudio.modeTitle')).toBe('System');
    expect(flat(chip('System').props.style).borderWidth).toBe(1.5);
  });

  it.each(['Dark', 'System', 'Light'])('switches mode from the %s chip', label => {
    mount();
    press(chip(label));
    expect(haptics.light).toHaveBeenCalled();
    expect(state().themeMode).toBe(label.toLowerCase());
  });
});

describe('ThemeStudioModal — surface style', () => {
  it.each([
    ['liquid', 'Liquid', 'Liquid'],
    ['apple-glass', 'Apple Glass', 'Apple Glass (iOS 18)'],
    ['default', 'Flat UI', 'Flat UI (Minimal)'],
  ] as const)('badges %s and marks its chip active', (themeStyle, badge, chipLabel) => {
    useAppStore.setState({ themeStyle } as never);
    mount();
    expect(badgeFor('themeStudio.surfaceTitle')).toBe(badge);
    expect(flat(chip(chipLabel).props.style).borderWidth).toBe(1.5);
  });

  it.each([
    ['Apple Glass (iOS 18)', 'apple-glass'],
    ['Flat UI (Minimal)', 'default'],
    ['Liquid', 'liquid'],
  ])('picks the %s surface', (label, value) => {
    useAppStore.setState({ themeStyle: 'apple-glass' } as never);
    mount();
    press(chip(label));
    expect(state().themeStyle).toBe(value);
    expect(haptics.light).toHaveBeenCalledTimes(1);
  });
});

describe('ThemeStudioModal — accent palette', () => {
  it('lists every accent with its short English name', () => {
    mount();
    expect(texts()).toEqual(expect.arrayContaining(['Royal Blue', 'Emerald', 'Violet', 'Amber', 'Ruby Rose', 'Nordic Cyan']));
  });

  it('badges the active accent with its full name and ticks only that swatch', () => {
    useAppStore.setState({ accentColor: 'emerald' } as never);
    mount();
    expect(badgeFor('themeStudio.accentTitle')).toBe(AccentPalettes.emerald.name);
    const ticks = view.root.findAll(node => node.props.strokeWidth === 3 && node.props.size === 12, { deep: false });
    expect(ticks).toHaveLength(1);
    const swatch = chip('Emerald');
    expect(flat(swatch.props.style).backgroundColor).toBe(`${AccentPalettes.emerald.hex}12`);
    const name = swatch.findAllByType(Text).find(node => textOf(node) === 'Emerald')!;
    expect(flat(name.props.style)).toMatchObject({ color: AccentPalettes.emerald.hex, fontWeight: '700' });
  });

  it('paints each swatch dot with its palette colour', () => {
    mount();
    Object.values(AccentPalettes).forEach(palette => {
      expect(view.root.findAllByType(View).some(node => flat(node.props.style).backgroundColor === palette.hex)).toBe(true);
    });
  });

  it('switches accent with a haptic', () => {
    mount();
    press(chip('Amber'));
    expect(state().accentColor).toBe('amber');
    expect(haptics.light).toHaveBeenCalled();
  });

  it('falls back to Royal Blue for an unknown accent', () => {
    useAppStore.setState({ accentColor: 'nope' } as never);
    mount();
    expect(badgeFor('themeStudio.accentTitle')).toBe('Royal Blue');
  });

  it('uses Vietnamese names when the language is Vietnamese', async () => {
    await act(async () => {
      await i18n.changeLanguage('vi');
    });
    useAppStore.setState({ language: 'vi', accentColor: 'violet' } as never);
    mount();
    expect(texts()).toEqual(expect.arrayContaining(['Hoàng Gia', 'Lục Bảo', 'Điện Biên', 'Hổ Phách', 'Hồng Ngọc', 'Lam Bắc Âu']));
    expect(badgeFor('themeStudio.accentTitle')).toBe(AccentPalettes.violet.nameVi);
  });

  it('falls back to Hoàng Gia for an unknown accent in Vietnamese', async () => {
    await act(async () => {
      await i18n.changeLanguage('vi');
    });
    useAppStore.setState({ language: 'vi', accentColor: 'nope' } as never);
    mount();
    expect(badgeFor('themeStudio.accentTitle')).toBe('Hoàng Gia');
  });
});

describe('ThemeStudioModal — radius presets', () => {
  it('shows each preset with its pixel sizes and pill label', () => {
    mount();
    expect(texts()).toEqual(expect.arrayContaining(['8px / 6px', '12px / 8px', '16px / 12px', '16px / Pill']));
    Object.values(RadiusPresets).forEach(preset => expect(texts()).toContain(preset.name));
  });

  it('badges the active preset name and card radius', () => {
    useAppStore.setState({ radiusPreset: 'compact' } as never);
    mount();
    expect(badgeFor('themeStudio.radiusTitle')).toBe(`${RadiusPresets.compact.name} • ${RadiusPresets.compact.card}px`);
    const card = chip(RadiusPresets.compact.name);
    expect(flat(card.props.style).borderWidth).toBe(1.5);
    expect(flat(chip(RadiusPresets.sharp.name).props.style).borderWidth).not.toBe(1.5);
  });

  it.each(['sharp', 'compact', 'standard', 'smooth'] as const)('selects the %s preset', id => {
    useAppStore.setState({ radiusPreset: id === 'smooth' ? 'sharp' : 'smooth' } as never);
    mount();
    press(chip(RadiusPresets[id].name));
    expect(state().radiusPreset).toBe(id);
    expect(haptics.light).toHaveBeenCalled();
  });
});

describe('ThemeStudioModal — segmented settings', () => {
  // Order in the sheet: size, font scale, header, variant, contrast, shadow, language.
  const control = (index: number) => segmented()[index];
  const change = (index: number, value: string) =>
    act(() => {
      control(index).props.onChange(value);
    });

  it('renders seven segmented controls with the current values', () => {
    useAppStore.setState({ globalControlSize: 'lg', fontScale: 'small', headerVariant: 'standard', globalControlVariant: 'glass', globalContrast: 'high', globalShadow: 'md' } as never);
    mount();
    expect(segmented().map(node => node.props.value)).toEqual(['lg', 'small', 'standard', 'glass', 'high', 'md', 'en']);
    expect(control(0).props.options.map((o: { label: string }) => o.label)).toEqual(['Small (36px)', 'Medium (44px)', 'Large (52px)']);
    expect(control(6).props.options.map((o: { value: string }) => o.value)).toEqual(['vi', 'en']);
  });

  it.each([
    [0, 'sm', 'globalControlSize'],
    [1, 'large', 'fontScale'],
    [2, 'frosted-capsule', 'headerVariant'],
    [3, 'outline', 'globalControlVariant'],
    [4, 'subtle', 'globalContrast'],
    [5, 'lg', 'globalShadow'],
  ] as const)('control %d stores %s in %s with a haptic', (index, value, key) => {
    mount();
    change(index, value);
    expect(state()[key]).toBe(value);
    expect(haptics.light).toHaveBeenCalled();
  });

  it('switches the app language', () => {
    mount();
    change(6, 'vi');
    expect(state().language).toBe('vi');
    expect(haptics.light).toHaveBeenCalled();
  });

  it.each([
    ['sm', 'Small'],
    ['md', 'Medium'],
    ['lg', 'Large'],
  ])('badges control size %s as %s', (size, label) => {
    useAppStore.setState({ globalControlSize: size } as never);
    mount();
    expect(badgeFor('themeStudio.sizeTitle')).toBe(label);
  });

  it.each([
    ['small', 'Small'],
    ['standard', 'Standard'],
    ['large', 'Large'],
  ])('badges font scale %s as %s', (fontScale, label) => {
    useAppStore.setState({ fontScale } as never);
    mount();
    expect(badgeFor('themeStudio.fontScaleTitle')).toBe(label);
  });

  it.each([
    ['standard', 'Standard'],
    ['floating-pill', 'Island'],
    ['frosted-capsule', 'Capsule'],
  ])('badges header variant %s as %s', (headerVariant, label) => {
    useAppStore.setState({ headerVariant } as never);
    mount();
    expect(badgeFor('themeStudio.headerTitle')).toBe(label);
  });

  it('badges the surface variant in upper case', () => {
    useAppStore.setState({ globalControlVariant: 'elevated' } as never);
    mount();
    expect(badgeFor('themeStudio.variantTitle')).toBe('ELEVATED');
  });

  it.each([
    ['high', 'High'],
    ['subtle', 'Subtle'],
    ['normal', 'Normal'],
  ])('badges contrast %s as %s', (globalContrast, label) => {
    useAppStore.setState({ globalContrast } as never);
    mount();
    expect(badgeFor('themeStudio.contrastTitle')).toBe(label);
  });

  it.each([
    ['none', 'None'],
    ['sm', 'Light'],
    ['md', 'Medium'],
    ['lg', 'Large'],
  ])('badges shadow %s as %s', (globalShadow, label) => {
    useAppStore.setState({ globalShadow } as never);
    mount();
    expect(badgeFor('themeStudio.shadowTitle')).toBe(label);
  });

  it('badges English as the language', () => {
    mount();
    expect(badgeFor('themeStudio.languageTitle')).toBe('🇬🇧 English');
  });

  describe('in Vietnamese', () => {
    beforeEach(async () => {
      await act(async () => {
        await i18n.changeLanguage('vi');
      });
      useAppStore.setState({ language: 'vi' } as never);
    });

    it('translates option labels', () => {
      mount();
      expect(control(0).props.options.map((o: { label: string }) => o.label)).toEqual(['Nhỏ (36px)', 'Chuẩn (44px)', 'Lớn (52px)']);
      expect(control(1).props.options.map((o: { label: string }) => o.label)).toEqual(['Nhỏ (90%)', 'Chuẩn (100%)', 'Lớn (115%)']);
      expect(control(2).props.options[1].label).toBe('🏝️ Đảo Nổi');
      expect(control(4).props.options[0].label).toBe('Dịu Nhẹ');
      expect(control(5).props.options[0].label).toBe('Tắt (Flat)');
    });

    it('translates every badge', () => {
      useAppStore.setState({ themeMode: 'system', themeStyle: 'default', globalControlSize: 'sm', fontScale: 'large', headerVariant: 'floating-pill', globalContrast: 'high', globalShadow: 'sm' } as never);
      mount();
      expect(badgeFor('themeStudio.modeTitle')).toBe('Hệ Thống');
      expect(badgeFor('themeStudio.sizeTitle')).toBe('Nhỏ (36px)');
      expect(badgeFor('themeStudio.fontScaleTitle')).toBe('Lớn (115%)');
      expect(badgeFor('themeStudio.headerTitle')).toBe('Đảo Nổi');
      expect(badgeFor('themeStudio.contrastTitle')).toBe('Đậm Nét');
      expect(badgeFor('themeStudio.shadowTitle')).toBe('Nhẹ');
      expect(badgeFor('themeStudio.languageTitle')).toBe('🇻🇳 Tiếng Việt');
      expect(texts()).toEqual(expect.arrayContaining(['Hệ Thống', 'Flat UI (Tối Giản)']));
    });

    it('translates the remaining badge branches', () => {
      useAppStore.setState({ globalControlSize: 'lg', fontScale: 'small', globalContrast: 'subtle', globalShadow: 'md' } as never);
      mount();
      expect(badgeFor('themeStudio.sizeTitle')).toBe('Lớn (52px)');
      expect(badgeFor('themeStudio.fontScaleTitle')).toBe('Nhỏ (90%)');
      expect(badgeFor('themeStudio.contrastTitle')).toBe('Dịu Nhẹ');
      expect(badgeFor('themeStudio.shadowTitle')).toBe('Vừa');
    });

    it('translates the default badge branches', () => {
      useAppStore.setState({ globalControlSize: 'md', fontScale: 'standard', globalContrast: 'normal', globalShadow: 'lg' } as never);
      mount();
      expect(badgeFor('themeStudio.sizeTitle')).toBe('Chuẩn (44px)');
      expect(badgeFor('themeStudio.fontScaleTitle')).toBe('Chuẩn (100%)');
      expect(badgeFor('themeStudio.contrastTitle')).toBe('Chuẩn');
      expect(badgeFor('themeStudio.shadowTitle')).toBe('Nổi');
    });

    it('badges a missing shadow as off', () => {
      useAppStore.setState({ globalShadow: 'none' } as never);
      mount();
      expect(badgeFor('themeStudio.shadowTitle')).toBe('Tắt');
    });
  });
});

describe('ThemeStudioModal — switches', () => {
  it('shows the haptics and reduce motion switches with store values', () => {
    useAppStore.setState({ hapticsEnabled: false, reduceMotion: true } as never);
    mount();
    expect(switches().map(node => node.props.value)).toEqual([false, true]);
    expect(texts()).toEqual(expect.arrayContaining([i18n.t('themeStudio.hapticsTitle'), i18n.t('themeStudio.reduceMotionTitle')]));
  });

  it('turning haptics on stores it and plays a success haptic', () => {
    useAppStore.setState({ hapticsEnabled: false } as never);
    mount();
    act(() => {
      switches()[0].props.onValueChange(true);
    });
    expect(state().hapticsEnabled).toBe(true);
    expect(haptics.success).toHaveBeenCalledTimes(1);
  });

  it('turning haptics off stays silent', () => {
    mount();
    act(() => {
      switches()[0].props.onValueChange(false);
    });
    expect(state().hapticsEnabled).toBe(false);
    expect(haptics.success).not.toHaveBeenCalled();
  });

  it('toggling reduce motion plays a light haptic when haptics are on', () => {
    mount();
    act(() => {
      switches()[1].props.onValueChange(true);
    });
    expect(state().reduceMotion).toBe(true);
    expect(haptics.light).toHaveBeenCalledTimes(1);
  });

  it('toggling reduce motion is silent when haptics are off', () => {
    useAppStore.setState({ hapticsEnabled: false } as never);
    mount();
    act(() => {
      switches()[1].props.onValueChange(true);
    });
    expect(state().reduceMotion).toBe(true);
    expect(haptics.light).not.toHaveBeenCalled();
  });
});
