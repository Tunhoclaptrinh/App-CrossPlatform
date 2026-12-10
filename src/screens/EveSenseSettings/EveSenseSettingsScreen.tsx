import React, { useMemo, useState } from 'react';
import { Alert, View, TouchableOpacity } from 'react-native';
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
  Droplets,
  Sun,
  Vibrate,
  Wind,
  Link2,
  Settings as SettingsIcon,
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
  ThemeStudioModal,
} from '@/components';
import { AppConfig, BorderRadius, Palette } from '@/constants';
import type { AccentColor } from '@/constants/colors';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import { isDeviceModuleAvailable, pinCaptureWidget } from '@/services/device/eveSenseDevice';
import type { EveSenseSettingsScreenProps } from '@/navigation/types';
import type { ThemeMode, ThemeStyle } from '@/hooks/useAppStore';
import { ConfigurationBackupPanel } from './components/ConfigurationBackupPanel/ConfigurationBackupPanel';
import { createStyles, createAccentStyles } from './styles';
import { SoftIcon, TextLinkButton, useTabBarIndicatorInsets } from '@/screens/EveSenseShared';
import { AppearanceSheet } from '@/screens/EveSenseShared/appearance';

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
  const tabBarIndicatorInsets = useTabBarIndicatorInsets();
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
  const connections = useAppStore(state => state.connections);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const disabled = hydration !== 'ready';
  const headerFloating = useAppStore(state => state.headerFloating);
  const styles = useMemo(() => createStyles(theme), [theme]);
  const accentStyles = useMemo(
    () => createAccentStyles(ACCENT_OPTIONS.map(option => option.hex)),
    [],
  );

  const [themeStudioVisible, setThemeStudioVisible] = useState(false);
  const [appearanceVisible, setAppearanceVisible] = useState(false);

  return (
    <AppScreenLayout
      indicatorInsets={tabBarIndicatorInsets}
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.content}
      header={{
        title: t('evesense.tabs.settings'),
        leftAction: <SoftIcon icon={SettingsIcon} />,
        leftContainerStyle: styles.headerLeft,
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

      <AppListGroup surface="theme">
        <AppListItem
          testID="open-appearance-settings"
          title={t('evesense.appearance.title')}
          subtitle={t('evesense.appearance.open')}
          showDivider={isDeviceModuleAvailable()}
          onPress={() => setAppearanceVisible(true)}
          leading={
            <SoftIcon icon={PaletteIcon} />
          }
        />
        {isDeviceModuleAvailable() && (
          <AppListItem
            testID="add-widget"
            title={t('evesense.widget.title')}
            subtitle={t('evesense.widget.subtitle')}
            showDivider={false}
            onPress={() => {
              pinCaptureWidget()
                .catch(() => false)
                .then(asked => {
                  if (!asked) Alert.alert(t('evesense.widget.title'), t('evesense.widget.manual'));
                });
            }}
            leading={<SoftIcon icon={LayoutGrid} />}
          />
        )}
      </AppListGroup>

      {/* Capture */}
      <AppListGroup title={t('evesense.settings.groupCapture')} surface="theme">
        <AppListItem
          testID="open-gesture-settings"
          title={t('evesense.settings.shortcuts')}
          subtitle={t('evesense.settings.shortcutsHint')}
          onPress={() => navigation.navigate('GestureVoiceSettings')}
          leading={
            <SoftIcon icon={Hand} />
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
            <SoftIcon icon={SlidersHorizontal} />
          }
        />
      </AppListGroup>

      <View style={styles.section}>
        <AppListGroup title={t('evesense.settings.groupConnections')} surface="theme">
          {connections.length === 0 ? (
            <AppListItem
              title={t('evesense.settings.noConnection')}
              showDivider={false}
              leading={<SoftIcon icon={Link2} />}
              onPress={() => navigation.navigate('AdvancedSettings')}
            />
          ) : (
            connections.map((connection, index) => (
              <AppListItem
                key={connection.id}
                testID={`settings-connection-${connection.id}`}
                title={connection.name}
                numberOfLinesTitle={1}
                showDivider={index < connections.length - 1}
                leading={<SoftIcon icon={Link2} />}
                onPress={() => navigation.navigate('AdvancedSettings')}
              />
            ))
          )}
        </AppListGroup>
        <View style={styles.linkRow}>
          <TextLinkButton
            testID="settings-add-connection"
            title={t('evesense.settings.addConnection')}
            onPress={() => navigation.navigate('AdvancedSettings')}
          />
        </View>
      </View>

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
                value: 'liquid',
                label: t('evesense.settings.surfaceLiquid'),
                icon: <Droplets size={14} />,
              },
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
            {t('evesense.settings.header')}
          </AppText>
          <AppSegmentedControl<'floating' | 'fixed'>
            value={headerFloating ? 'floating' : 'fixed'}
            onChange={value => useAppStore.getState().setHeaderFloating(value === 'floating')}
            variant="standard"
            disabled={disabled}
            fullWidth
            options={[
              { value: 'floating', label: t('evesense.settings.headerFloating') },
              { value: 'fixed', label: t('evesense.settings.headerFixed') },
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
              <SoftIcon icon={PaletteIcon} />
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
            <SoftIcon icon={Vibrate} />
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
            <SoftIcon icon={Wind} />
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
            <SoftIcon icon={Smartphone} />
          }
        />
        <AppListItem
          title={t('evesense.settings.localDataTitle')}
          subtitle={t('evesense.settings.localData')}
          numberOfLinesSubtitle={2}
          showDivider={__DEV__}
          leading={
            <SoftIcon icon={ShieldCheck} />
          }
        />
        {__DEV__ && (
          <AppListItem
            title={t('evesense.settings.uiKit')}
            subtitle={t('evesense.settings.groupDev')}
            showDivider={false}
            onPress={() => navigation.navigate('Home')}
            leading={
              <SoftIcon icon={LayoutGrid} />
            }
          />
        )}
      </AppListGroup>

      <AppearanceSheet visible={appearanceVisible} onClose={() => setAppearanceVisible(false)} />
      <ThemeStudioModal
        visible={themeStudioVisible}
        onClose={() => setThemeStudioVisible(false)}
      />
    </AppScreenLayout>
  );
};
