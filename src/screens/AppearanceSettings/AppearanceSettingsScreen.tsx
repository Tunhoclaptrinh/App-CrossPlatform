import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Brush, Check, Image as ImageIcon } from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppListGroup,
  AppListItem,
  AppScreenLayout,
  AppSegmentedControl,
  AppSwitch,
  AppText,
  ThemeStudioModal,
} from '@/components';
import { BorderRadius } from '@/constants';
import { AccentPalettes, Palette, type AccentColor } from '@/constants/colors';
import type { RadiusPreset } from '@/constants/theme';
import { useAppStore, useThemeMode } from '@/hooks';
import type { AppearanceSettingsScreenProps } from '@/navigation/types';
import { SoftIcon, useSegmentedLook } from '@/screens/EveSenseShared';
import {
  HomeBackdrop,
  JadeRabbit,
  SCENE_ACCENTS,
  SCENE_PALETTES,
  pickBannerPhoto,
  removeBannerPhoto,
} from '@/screens/EveSenseShared/appearance';
import {
  DEFAULT_HOME_APPEARANCE,
  HOME_SCENES,
  type HomeScene,
} from '@/types/appearance';
import { readableAccentColor } from '@/utils/colorContrast';
import { createStyles } from './styles';

/** "My look": banner, colours, shapes and home blocks, applied live. */
export const AppearanceSettingsScreen: React.FC<
  AppearanceSettingsScreenProps
> = ({ navigation }) => {
  const headerFloating = useAppStore(state => state.headerFloating);
  const language = useAppStore(state => state.language);
  const { t } = useTranslation();
  const segmentedLook = useSegmentedLook();
  const {
    theme,
    isDark,
    mode,
    setThemeMode,
    accentColor,
    setAccentColor,
    radiusPreset,
    setRadiusPreset,
    radiusTokens,
    themeStyle,
    setThemeStyle,
    globalControlSize,
    setGlobalControlSize,
  } = useThemeMode();
  const appearance = useAppStore(state => state.homeAppearance);
  const setAppearance = useAppStore(state => state.setHomeAppearance);
  const styles = useMemo(
    () => createStyles(theme, radiusTokens, isDark),
    [theme, radiusTokens, isDark],
  );

  const [studioVisible, setStudioVisible] = useState(false);
  const [photoError, setPhotoError] = useState(false);
  const photo = appearance.bannerUri;

  const clearPhoto = () => {
    setAppearance({ bannerUri: undefined });
    removeBannerPhoto(photo).catch(() => {});
  };

  const choosePhoto = async () => {
    setPhotoError(false);
    try {
      const next = await pickBannerPhoto();
      if (!next) return;
      setAppearance({ bannerUri: next });
      await removeBannerPhoto(photo);
    } catch {
      setPhotoError(true);
    }
  };

  const resetLook = () => {
    clearPhoto();
    useAppStore.getState().setHomeAppearance(DEFAULT_HOME_APPEARANCE);
    setAccentColor('blue');
    setRadiusPreset('standard');
    setGlobalControlSize('md');
  };

  // Picking a scene also picks its accent; the dots below can override it.
  const chooseScene = (scene: HomeScene) => {
    if (photo) clearPhoto();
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
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.appearance.title'),
        showBack: navigation.canGoBack(),
        onBack: navigation.canGoBack() ? () => navigation.goBack() : undefined,
      }}
    >
      <View style={styles.preview}>
        <HomeBackdrop scene={appearance.scene} isDark={isDark} />
        {appearance.mascot && <JadeRabbit size={88} orbColor={theme.primary} />}
      </View>

      <AppCard surface="theme" shadow="none" gap="md">
        {section(
          t('evesense.appearance.scene'),
          <View style={styles.row}>
            {HOME_SCENES.map(scene => {
              const selected = !photo && appearance.scene === scene;
              const fill =
                scene === 'none'
                  ? theme.surfaceSubtle
                  : SCENE_PALETTES[scene][isDark ? 'dark' : 'light'].sky;
              return (
                <Pressable
                  key={scene}
                  testID={`scene-${scene}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => chooseScene(scene)}
                  style={[
                    styles.scene,
                    { backgroundColor: fill },
                    selected && styles.sceneSelected,
                  ]}
                >
                  <AppText style={styles.sceneLabel} numberOfLines={1}>
                    {t(`evesense.appearance.scenes.${scene}`)}
                  </AppText>
                </Pressable>
              );
            })}
          </View>,
        )}
        <AppButton
          testID="choose-banner-photo"
          title={t(
            photo
              ? 'evesense.appearance.photoChange'
              : 'evesense.appearance.photoChoose',
          )}
          variant="tonal"
          borderRadius={BorderRadius.pill}
          leftIcon={<ImageIcon size={16} color={readableAccentColor(theme)} />}
          onPress={choosePhoto}
        />
        {photo ? (
          <AppButton
            testID="remove-banner-photo"
            title={t('evesense.appearance.photoRemove')}
            variant="ghost"
            onPress={clearPhoto}
          />
        ) : null}
        {photoError && (
          <AppText accessibilityRole="alert" style={styles.error}>
            {t('evesense.appearance.photoError')}
          </AppText>
        )}
      </AppCard>

      <AppCard surface="theme" shadow="none" gap="md">
        {section(
          t('evesense.appearance.accent'),
          <View style={styles.dots}>
            {(Object.keys(AccentPalettes) as AccentColor[]).map(accent => {
              const selected = accentColor === accent;
              return (
                <Pressable
                  key={accent}
                  testID={`accent-${accent}`}
                  accessibilityRole="button"
                  accessibilityLabel={
                    AccentPalettes[accent][
                      language === 'vi' ? 'nameVi' : 'name'
                    ]
                  }
                  accessibilityState={{ selected }}
                  onPress={() => setAccentColor(accent)}
                  style={[
                    styles.dot,
                    { backgroundColor: AccentPalettes[accent].hex },
                  ]}
                >
                  {selected && (
                    <Check size={20} color={Palette.white} strokeWidth={3} />
                  )}
                </Pressable>
              );
            })}
          </View>,
        )}
        {section(
          t('evesense.appearance.mode'),
          <AppSegmentedControl<'system' | 'light' | 'dark'>
            value={mode}
            onChange={setThemeMode}
            {...segmentedLook}
            fullWidth
            options={(['system', 'light', 'dark'] as const).map(value => ({
              value,
              label: t(`evesense.appearance.modes.${value}`),
            }))}
          />,
        )}
        {section(
          t('evesense.settings.surface'),
          <AppSegmentedControl<'liquid' | 'apple-glass' | 'default'>
            value={themeStyle}
            onChange={setThemeStyle}
            {...segmentedLook}
            fullWidth
            options={[
              { value: 'liquid', label: t('evesense.settings.surfaceLiquid') },
              {
                value: 'apple-glass',
                label: t('evesense.settings.surfaceGlass'),
              },
              { value: 'default', label: t('evesense.settings.surfaceFlat') },
            ]}
          />,
        )}
        {section(
          t('evesense.settings.header'),
          <AppSegmentedControl<'floating' | 'fixed'>
            value={headerFloating ? 'floating' : 'fixed'}
            onChange={value =>
              useAppStore.getState().setHeaderFloating(value === 'floating')
            }
            {...segmentedLook}
            fullWidth
            options={[
              {
                value: 'floating',
                label: t('evesense.settings.headerFloating'),
              },
              { value: 'fixed', label: t('evesense.settings.headerFixed') },
            ]}
          />,
        )}
        {section(
          t('evesense.appearance.corners'),
          <AppSegmentedControl<RadiusPreset>
            value={radiusPreset}
            onChange={setRadiusPreset}
            {...segmentedLook}
            fullWidth
            options={(['compact', 'standard', 'smooth'] as const).map(
              value => ({
                value,
                label: t(`evesense.appearance.cornerOptions.${value}`),
              }),
            )}
          />,
        )}
        {section(
          t('evesense.appearance.buttonSize'),
          <AppSegmentedControl<'sm' | 'md' | 'lg'>
            value={globalControlSize}
            onChange={setGlobalControlSize}
            {...segmentedLook}
            fullWidth
            options={(['sm', 'md', 'lg'] as const).map(value => ({
              value,
              label: t(`evesense.appearance.sizes.${value}`),
            }))}
          />,
        )}
      </AppCard>

      <AppCard surface="theme" shadow="none" gap="md">
        {section(
          t('evesense.appearance.blocks'),
          <View style={styles.switches}>
            {(
              [
                'mascot',
                'tips',
                'edgeHandle',
                'showProfiles',
                'showTasks',
              ] as const
            ).map(key => (
              <AppSwitch
                key={key}
                testID={`appearance-${key}`}
                label={t(`evesense.appearance.${key}`)}
                value={appearance[key]}
                onValueChange={value => setAppearance({ [key]: value })}
              />
            ))}
          </View>,
        )}
      </AppCard>

      <AppListGroup surface="theme" style={styles.group}>
        <AppListItem
          testID="open-theme-studio"
          title={t('evesense.settings.studio')}
          subtitle={t('evesense.settings.studioHint')}
          showDivider={false}
          leading={<SoftIcon icon={Brush} />}
          onPress={() => setStudioVisible(true)}
        />
      </AppListGroup>

      <AppButton
        title={t('evesense.appearance.reset')}
        variant="outline"
        borderRadius={BorderRadius.pill}
        onPress={resetLook}
      />
      <ThemeStudioModal
        visible={studioVisible}
        onClose={() => setStudioVisible(false)}
      />
    </AppScreenLayout>
  );
};
