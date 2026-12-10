import React, { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { AppBottomSheet, AppButton, AppSegmentedControl, AppSwitch, AppText } from '@/components';
import { AccentPalettes, Palette, type AccentColor } from '@/constants/colors';
import type { RadiusPreset } from '@/constants/theme';
import { useAppStore, useThemeMode } from '@/hooks';
import { DEFAULT_HOME_APPEARANCE, HOME_SCENES, type HomeScene } from '@/types/appearance';
import { JadeRabbit } from './JadeRabbit';
import { SceneBackdrop } from './SceneBackdrop';
import { SCENE_ACCENTS, SCENE_PALETTES } from './scenePalettes';
import { createSheetStyles } from './styles';

export interface AppearanceSheetProps {
  visible: boolean;
  onClose: () => void;
}

/** "My look": scene, accent, shapes and home blocks, applied live. */
export const AppearanceSheet: React.FC<AppearanceSheetProps> = ({ visible, onClose }) => {
  const headerFloating = useAppStore(state => state.headerFloating);
  const { t } = useTranslation();
  const {
    theme, isDark, mode, setThemeMode, accentColor, setAccentColor, radiusPreset, setRadiusPreset,
    radiusTokens, themeStyle, setThemeStyle, globalControlSize, setGlobalControlSize,
  } = useThemeMode();
  const appearance = useAppStore(state => state.homeAppearance);
  const setAppearance = useAppStore(state => state.setHomeAppearance);
  const styles = useMemo(
    () => createSheetStyles(theme, radiusTokens, isDark),
    [theme, radiusTokens, isDark],
  );

  const resetLook = () => {
    useAppStore.getState().setHomeAppearance(DEFAULT_HOME_APPEARANCE);
    setAccentColor('blue');
    setRadiusPreset('standard');
    setGlobalControlSize('md');
  };

  // Picking a scene also picks its accent; the dots below can override it.
  const chooseScene = (scene: HomeScene) => {
    setAppearance({ scene });
    if (scene !== 'none') setAccentColor(SCENE_ACCENTS[scene]);
  };

  const section = (title: string, children: React.ReactNode) => (
    <View style={styles.section}>
      <AppText style={styles.sectionTitle}>{title}</AppText>
      {children}
    </View>
  );

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title={t('evesense.appearance.title')} snapPoint="full" style={styles.sheet}>
      <View style={styles.preview}>
        {appearance.scene !== 'none' && <SceneBackdrop scene={appearance.scene} isDark={isDark} />}
        {appearance.mascot && <JadeRabbit size={88} orbColor={theme.primary} />}
      </View>

      {section(t('evesense.appearance.scene'), (
        <View style={styles.row}>
          {HOME_SCENES.map(scene => {
            const selected = appearance.scene === scene;
            const fill = scene === 'none' ? theme.surfaceSubtle : SCENE_PALETTES[scene][isDark ? 'dark' : 'light'].sky;
            return (
              <Pressable
                key={scene}
                testID={`scene-${scene}`}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => chooseScene(scene)}
                style={[styles.scene, { backgroundColor: fill }, selected && styles.sceneSelected]}
              >
                <AppText style={styles.sceneLabel} numberOfLines={1}>
                  {t(`evesense.appearance.scenes.${scene}`)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      ))}

      {section(t('evesense.appearance.accent'), (
        <View style={styles.dots}>
          {(Object.keys(AccentPalettes) as AccentColor[]).map(accent => {
            const selected = accentColor === accent;
            return (
              <Pressable
                key={accent}
                testID={`accent-${accent}`}
                accessibilityRole="button"
                accessibilityLabel={AccentPalettes[accent].nameVi}
                accessibilityState={{ selected }}
                onPress={() => setAccentColor(accent)}
                style={[styles.dot, { backgroundColor: AccentPalettes[accent].hex }]}
              >
                {selected && <Check size={20} color={Palette.white} strokeWidth={3} />}
              </Pressable>
            );
          })}
        </View>
      ))}

      {section(t('evesense.appearance.corners'), (
        <AppSegmentedControl<RadiusPreset>
          value={radiusPreset}
          onChange={setRadiusPreset}
          variant="standard"
          fullWidth
          options={(['compact', 'standard', 'smooth'] as const).map(value => ({
            value,
            label: t(`evesense.appearance.cornerOptions.${value}`),
          }))}
        />
      ))}

      {section(t('evesense.appearance.buttonSize'), (
        <AppSegmentedControl<'sm' | 'md' | 'lg'>
          value={globalControlSize}
          onChange={setGlobalControlSize}
          variant="standard"
          fullWidth
          options={(['sm', 'md', 'lg'] as const).map(value => ({
            value,
            label: t(`evesense.appearance.sizes.${value}`),
          }))}
        />
      ))}

      {section(t('evesense.settings.surface'), (
        <AppSegmentedControl<'liquid' | 'apple-glass' | 'default'>
          value={themeStyle}
          onChange={setThemeStyle}
          variant="standard"
          fullWidth
          options={[
            { value: 'liquid', label: t('evesense.settings.surfaceLiquid') },
            { value: 'apple-glass', label: t('evesense.settings.surfaceGlass') },
            { value: 'default', label: t('evesense.settings.surfaceFlat') },
          ]}
        />
      ))}

      {section(t('evesense.settings.header'), (
        <AppSegmentedControl<'floating' | 'fixed'>
          value={headerFloating ? 'floating' : 'fixed'}
          onChange={value => useAppStore.getState().setHeaderFloating(value === 'floating')}
          variant="standard"
          fullWidth
          options={[
            { value: 'floating', label: t('evesense.settings.headerFloating') },
            { value: 'fixed', label: t('evesense.settings.headerFixed') },
          ]}
        />
      ))}

      {section(t('evesense.appearance.mode'), (
        <AppSegmentedControl<'system' | 'light' | 'dark'>
          value={mode}
          onChange={setThemeMode}
          variant="standard"
          fullWidth
          options={(['system', 'light', 'dark'] as const).map(value => ({
            value,
            label: t(`evesense.appearance.modes.${value}`),
          }))}
        />
      ))}

      {section(t('evesense.appearance.blocks'), (
        <View style={styles.switches}>
          {(['mascot', 'tips', 'edgeHandle', 'showProfiles', 'showTasks'] as const).map(key => (
            <AppSwitch
              key={key}
              testID={`appearance-${key}`}
              label={t(`evesense.appearance.${key}`)}
              value={appearance[key]}
              onValueChange={value => setAppearance({ [key]: value })}
            />
          ))}
        </View>
      ))}

      <AppButton title={t('evesense.appearance.reset')} variant="outline" onPress={resetLook} />
    </AppBottomSheet>
  );
};
