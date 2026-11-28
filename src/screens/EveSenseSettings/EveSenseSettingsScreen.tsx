import React, { useMemo, useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Check,
  Globe,
  Hand,
  Languages,
  Layers,
  LayoutGrid,
  Moon,
  Palette as PaletteIcon,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Sun,
  Vibrate,
  Wind,
} from 'lucide-react-native';
import {
  AppButton,
  AppCard,
  AppListGroup,
  AppListItem,
  AppScreenLayout,
  AppSegmentedControl,
  AppSwitch,
  AppText,
  CupertinoIconTile,
  ThemeStudioModal,
} from '@/components';
import { AppConfig, BorderRadius, Palette } from '@/constants';
import type { AccentColor } from '@/constants/colors';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import type { EveSenseSettingsScreenProps } from '@/navigation/types';
import type { ThemeMode, ThemeStyle } from '@/hooks/useAppStore';
import { ConfigurationBackupPanel } from './components/ConfigurationBackupPanel/ConfigurationBackupPanel';
import { createStyles, createAccentStyles } from './styles';
import { FadeInView, StatHero } from '@/screens/EveSenseShared';

const ACCENT_OPTIONS: Array<{ id: AccentColor; hex: string; label: string }> = [
  { id: 'blue', hex: '#2563EB', label: 'Royal Blue' },
  { id: 'emerald', hex: '#059669', label: 'Emerald' },
  { id: 'violet', hex: '#7C3AED', label: 'Violet' },
  { id: 'amber', hex: '#D97706', label: 'Amber' },
  { id: 'rose', hex: '#E11D48', label: 'Rose' },
  { id: 'cyan', hex: '#0891B2', label: 'Cyan' },
];

export const EveSenseSettingsScreen: React.FC<EveSenseSettingsScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const {
    theme,
    mode,
    setThemeMode,
    accentColor,
    setAccentColor,
    themeStyle,
    setThemeStyle,
    hapticsEnabled,
    setHapticsEnabled,
    reduceMotion,
    setReduceMotion,
  } = useThemeMode();

  const language = useAppStore(state => state.language);
  const routingMode = useAppStore(state => state.routingMode);
  const taskCount = useAppStore(state => state.quickTasks.length);
  const archiveCount = useAppStore(state => state.evidenceArchiveEntries.length);
  const connectionCount = useAppStore(
    state => state.connections.filter(item => item.provider !== 'device').length,
  );
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const disabled = hydration !== 'ready';
  const styles = useMemo(() => createStyles(theme), [theme]);
  const accentStyles = useMemo(
    () => createAccentStyles(ACCENT_OPTIONS.map(option => option.hex)),
    [],
  );

  const [themeStudioVisible, setThemeStudioVisible] = useState(false);

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.tabs.settings'),
      }}
    >
      {hydration === 'error' && (
        <AppCard surface="theme" shadow="none" gap="md">
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            borderRadius={BorderRadius.pill}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </AppCard>
      )}

      {/* Profile header */}
      <FadeInView>
        <StatHero
          title={t('evesense.settings.profileTitle')}
          subtitle={`${t('evesense.settings.profileSubtitle')} • v${AppConfig.VERSION}`}
          icon={Sparkles}
          colors={[theme.primary, Palette.violet[600]]}
          stats={[
            { value: taskCount, label: t('evesense.settings.statTasks') },
            { value: archiveCount, label: t('evesense.settings.statRecords') },
            { value: connectionCount, label: t('evesense.settings.statConnections') },
          ]}
        />
      </FadeInView>

      {/* Capture */}
      <AppListGroup title={t('evesense.settings.groupCapture')} surface="theme">
        <AppListItem
          testID="open-gesture-settings"
          title={t('evesense.settings.shortcuts')}
          subtitle={t('evesense.settings.shortcutsHint')}
          onPress={() => navigation.navigate('GestureVoiceSettings')}
          leading={
            <CupertinoIconTile
              icon={Hand}
              baseColor={Palette.violet[600]}
              size="sm"
            />
          }
        />
        <AppListItem
          testID="open-advanced-settings"
          title={t('evesense.settings.advanced')}
          subtitle={t('evesense.settings.advancedHint')}
          value={t(`evesense.router.modes.${routingMode}.short`)}
          showDivider={false}
          onPress={() => navigation.navigate('AdvancedSettings')}
          leading={
            <CupertinoIconTile
              icon={SlidersHorizontal}
              baseColor={Palette.slate[600]}
              size="sm"
            />
          }
        />
      </AppListGroup>

      {/* Appearance */}
      <View style={styles.section}>
        <AppText style={styles.groupTitle}>
          {t('evesense.settings.appearance')}
        </AppText>
        <AppCard surface="theme" shadow="none" gap="md">
          <AppText style={styles.fieldLabel}>
            {t('evesense.settings.theme')}
          </AppText>
          <AppSegmentedControl<ThemeMode>
            value={mode}
            onChange={setThemeMode}
            variant="standard"
            disabled={disabled}
            fullWidth
            options={[
              {
                value: 'system',
                label: t('evesense.settings.system'),
                icon: <Smartphone size={14} />,
              },
              {
                value: 'light',
                label: t('evesense.settings.light'),
                icon: <Sun size={14} />,
              },
              {
                value: 'dark',
                label: t('evesense.settings.dark'),
                icon: <Moon size={14} />,
              },
            ]}
          />

          <AppText style={styles.fieldLabel}>
            {t('evesense.settings.accent')}
          </AppText>
          <View style={styles.accentGrid}>
            {ACCENT_OPTIONS.map((acc, index) => {
              const isSelected = accentColor === acc.id;
              return (
                <TouchableOpacity
                  key={acc.id}
                  activeOpacity={0.8}
                  style={[
                    styles.accentCircle,
                    accentStyles[index],
                    isSelected && styles.accentCircleActive,
                  ]}
                  onPress={() => {
                    haptics.selection();
                    setAccentColor(acc.id);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={acc.label}
                >
                  {isSelected && (
                    <Check size={18} color={Palette.white} strokeWidth={3} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <AppText style={styles.fieldLabel}>
            {t('evesense.settings.surface')}
          </AppText>
          <AppSegmentedControl<ThemeStyle>
            value={themeStyle}
            onChange={setThemeStyle}
            variant="standard"
            disabled={disabled}
            fullWidth
            options={[
              {
                value: 'apple-glass',
                label: t('evesense.settings.surfaceGlass'),
                icon: <Sparkles size={14} />,
              },
              {
                value: 'default',
                label: t('evesense.settings.surfaceFlat'),
                icon: <Layers size={14} />,
              },
            ]}
          />

          <AppText style={styles.fieldLabel}>
            {t('evesense.settings.language')}
          </AppText>
          <AppSegmentedControl<'vi' | 'en'>
            value={language}
            onChange={value => useAppStore.getState().setLanguage(value)}
            variant="standard"
            disabled={disabled}
            fullWidth
            options={[
              {
                value: 'vi',
                label: 'Tiếng Việt',
                icon: <Languages size={14} />,
              },
              {
                value: 'en',
                label: 'English',
                icon: <Globe size={14} />,
              },
            ]}
          />
        </AppCard>
        <AppListGroup surface="theme">
          <AppListItem
            title={t('evesense.settings.studio')}
            subtitle={t('evesense.settings.studioHint')}
            showDivider={false}
            onPress={() => {
              haptics.medium();
              setThemeStudioVisible(true);
            }}
            leading={
              <CupertinoIconTile
                icon={PaletteIcon}
                baseColor={Palette.rose[600]}
                size="sm"
              />
            }
          />
        </AppListGroup>
      </View>

      {/* Experience */}
      <AppListGroup title={t('evesense.settings.experience')} surface="theme">
        <AppListItem
          title={t('evesense.settings.haptics')}
          subtitle={t('evesense.settings.hapticsDescription')}
          numberOfLinesSubtitle={2}
          leading={
            <CupertinoIconTile
              icon={Vibrate}
              baseColor={Palette.emerald[600]}
              size="sm"
            />
          }
          trailing={
            <AppSwitch
              accessibilityLabel={t('evesense.settings.haptics')}
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              disabled={disabled}
            />
          }
        />
        <AppListItem
          title={t('evesense.settings.reduceMotion')}
          subtitle={t('evesense.settings.reduceMotionDescription')}
          numberOfLinesSubtitle={2}
          showDivider={false}
          leading={
            <CupertinoIconTile
              icon={Wind}
              baseColor={Palette.cyan[600]}
              size="sm"
            />
          }
          trailing={
            <AppSwitch
              accessibilityLabel={t('evesense.settings.reduceMotion')}
              value={reduceMotion}
              onValueChange={setReduceMotion}
              disabled={disabled}
            />
          }
        />
      </AppListGroup>

      {/* Data */}
      <View style={styles.section}>
        <AppText style={styles.groupTitle}>
          {t('evesense.settings.groupData')}
        </AppText>
        <ConfigurationBackupPanel />
      </View>

      {/* About */}
      <AppListGroup title={t('evesense.settings.about')} surface="theme">
        <AppListItem
          title={t('evesense.brand')}
          value={AppConfig.VERSION}
          leading={
            <CupertinoIconTile
              icon={Smartphone}
              baseColor={Palette.primary[600]}
              size="sm"
            />
          }
        />
        <AppListItem
          title={t('evesense.settings.localData')}
          subtitle={t('evesense.configurationOnly')}
          numberOfLinesTitle={0}
          numberOfLinesSubtitle={3}
          showDivider={__DEV__}
          leading={
            <CupertinoIconTile
              icon={ShieldCheck}
              baseColor={Palette.violet[600]}
              size="sm"
            />
          }
        />
        {__DEV__ && (
          <AppListItem
            title={t('evesense.settings.uiKit')}
            subtitle={t('evesense.settings.groupDev')}
            showDivider={false}
            onPress={() => navigation.navigate('Home')}
            leading={
              <CupertinoIconTile
                icon={LayoutGrid}
                baseColor={Palette.amber[600]}
                size="sm"
              />
            }
          />
        )}
      </AppListGroup>

      <ThemeStudioModal
        visible={themeStudioVisible}
        onClose={() => setThemeStudioVisible(false)}
      />
    </AppScreenLayout>
  );
};
