import { getBadgeColors } from '@/components/common/AppBadge/styles';
import { Colors, AccentPalettes } from '@/constants/colors';
import { readableOnColor, contrastRatio } from '@/utils/colorContrast';
import {
  createButtonStyles,
  getButtonTextColor,
} from '@/components/common/AppButton/styles';

test('solid button labels meet AA contrast across light/dark themes and every accent palette', () => {
  expect(contrastRatio('#000', '#FFF')).toBe(21);
  expect(contrastRatio('#FFFFFF', '#10B981')).toBeLessThan(4.5);
  expect(
    contrastRatio(readableOnColor('#10B981'), '#10B981'),
  ).toBeGreaterThanOrEqual(4.5);
  for (const mode of ['light', 'dark'] as const) {
    for (const accent of Object.values(AccentPalettes)) {
      const colors = { ...Colors[mode], ...accent[mode] };
      for (const variant of [
        'primary',
        'secondary',
        'success',
        'danger',
      ] as const) {
        const background = createButtonStyles(colors)[variant].backgroundColor as string;
        const label = getButtonTextColor(variant, colors);
        expect(contrastRatio(label, background)).toBeGreaterThanOrEqual(4.5);
        // Red and green buttons keep a white label, never black on a bright fill.
        if (variant === 'danger' || variant === 'success') expect(label).toBe('#FFFFFF');
      }
    }
  }
  expect(getButtonTextColor('primary', Colors.light, '#FFF')).toBe('#000000');
  expect(createButtonStyles(Colors.light).touchTarget).toMatchObject({
    minHeight: 44,
    minWidth: 44,
  });
});


test('tonal buttons and primary badges retain readable labels for all accent palettes', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const accent of Object.values(AccentPalettes)) {
      const colors = { ...Colors[mode], ...accent[mode] };
      const badge = getBadgeColors('primary', colors);
      expect(contrastRatio(badge.text, badge.bg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getButtonTextColor('tonal', colors), colors.primaryLight)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(getButtonTextColor('outline', colors), Colors[mode].card)).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(contrastRatio(Colors.light.infoText, Colors.light.infoLight)).toBeGreaterThanOrEqual(4.5);
});
