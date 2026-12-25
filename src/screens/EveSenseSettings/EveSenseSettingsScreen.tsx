import React, { useMemo, useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ArchiveRestore,
  Globe,
  Hand,
  Languages,
  LayoutGrid,
  Lock,
  Plug,
  Palette as PaletteIcon,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Vibrate,
  Wind,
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
  EmptyState,
} from '@/components';
import { AppConfig, BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import {
  isDeviceModuleAvailable,
  pinCaptureWidget,
} from '@/services/device/eveSenseDevice';
import type { EveSenseSettingsScreenProps } from '@/navigation/types';
import { ConfigurationBackupPanel } from './components/ConfigurationBackupPanel/ConfigurationBackupPanel';
import { createStyles } from './styles';
import { ProviderMark } from './components/ConnectionOverview/ProviderMark';
import { matchesSettings } from './settingsSearch';
import { SecuritySheet } from './components/SecuritySheet/SecuritySheet';
import { securityFacts } from './components/SecuritySheet/securityFacts';
import { SoftIcon, useTabBarIndicatorInsets } from '@/screens/EveSenseShared';
import { useSegmentedLook } from '@/screens/EveSenseShared/segmented';

export const EveSenseSettingsScreen: React.FC<EveSenseSettingsScreenProps> = ({
  navigation,
}) => {
  const tabBarIndicatorInsets = useTabBarIndicatorInsets();
  const { t } = useTranslation();
  const segmentedLook = useSegmentedLook();
  const {
    theme,
    hapticsEnabled,
    setHapticsEnabled,
    reduceMotion,
    setReduceMotion,
  } = useThemeMode();

  const language = useAppStore(state => state.language);
  const routingMode = useAppStore(state => state.routingMode);
  const connections = useAppStore(state => state.connections);
  const accountEmail = useAppStore(state => state.gatewayAccount?.user.email);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const disabled = hydration !== 'ready';
  const styles = useMemo(() => createStyles(theme), [theme]);

  const [searching, setSearching] = useState(false);
  const [query, setQuery] = useState('');
  const [securityOpen, setSecurityOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);

  // A row shows when it, or its group heading, matches what was typed.
  const found = (group: string, ...keys: string[]) =>
    matchesSettings(
      query,
      group ? t(`evesense.settings.${group}`) : '',
      ...keys.map(key => t(`evesense.${key}`)),
    );
  const show = {
    account: matchesSettings(query, t('evesense.googleAccount.title'), 'Google', 'Gmail', accountEmail ?? ''),
    appearance: found(
      '',
      'appearance.title',
      'appearance.open',
      'settings.appearance',
      'settings.theme',
      'settings.dark',
      'settings.light',
      'settings.accent',
      'settings.surface',
      'settings.header',
      'settings.studio',
      'appearance.photoChoose',
    ),
    widget:
      isDeviceModuleAvailable() && found('', 'widget.title', 'widget.subtitle'),
    shortcuts: found(
      'groupCapture',
      'settings.shortcuts',
      'settings.shortcutsHint',
    ),
    advanced: found(
      'groupCapture',
      'settings.advanced',
      'settings.advancedHint',
    ),
    addConnection: found(
      'groupConnections',
      'settings.addConnection',
      'settings.noConnection',
    ),
    language: matchesSettings(
      query,
      t('evesense.settings.language'),
      'Tiếng Việt',
      'English',
      'language',
    ),
    haptics: found(
      'experience',
      'settings.haptics',
      'settings.hapticsDescription',
    ),
    motion: found(
      'experience',
      'settings.reduceMotion',
      'settings.reduceMotionDescription',
    ),
    data: found('groupData'),
    security: found(
      'groupData',
      'security.title',
      'security.subtitle',
      ...securityFacts(Platform.OS).flatMap(item => [
        item.titleKey,
        item.bodyKey,
      ]),
    ),
    version: found('about', 'brand'),
    localData: found('about', 'settings.localDataTitle', 'settings.localData'),
    uiKit: __DEV__ && found('about', 'settings.uiKit', 'settings.groupDev'),
  };
  const shownConnections = connections.filter(connection =>
    matchesSettings(
      query,
      t('evesense.settings.groupConnections'),
      connection.name,
    ),
  );
  const needCheck = shownConnections.filter(
    connection => connection.lastTestStatus === 'failed' || !!connection.revokedAt,
  ).length;
  const showConnections = shownConnections.length > 0 || show.addConnection;
  const nothingFound = !showConnections && !Object.values(show).some(Boolean);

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
        searchable: true,
        isSearching: searching,
        onSearchToggle: (next: boolean) => {
          setSearching(next);
          if (!next) setQuery('');
        },
        searchValue: query,
        onSearchChange: setQuery,
        searchPlaceholder: t('evesense.settings.searchPlaceholder'),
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

      {nothingFound && (
        <EmptyState
          size="sm"
          title={t('evesense.settings.noResults')}
          description={t('evesense.tryDifferentSearch')}
          actionText={t('evesense.clearSearch')}
          borderRadius={BorderRadius.pill}
          onActionPress={() => setQuery('')}
        />
      )}

      {show.account && <AppListGroup style={styles.group} surface="theme">
        <AppListItem title={t('evesense.googleAccount.title')} subtitle={accountEmail ?? t('evesense.googleAccount.continue')}
          leading={<SoftIcon icon={Globe} />} onPress={() => navigation.navigate('GoogleAccount')} />
      </AppListGroup>}

      {(show.appearance || show.widget) && (
        <AppListGroup style={styles.group} surface="theme">
          {show.appearance && (
            <AppListItem
              testID="open-appearance-settings"
              title={t('evesense.appearance.title')}
              subtitle={t('evesense.appearance.open')}
              showDivider={show.widget}
              onPress={() => navigation.navigate('AppearanceSettings')}
              leading={<SoftIcon icon={PaletteIcon} />}
            />
          )}
          {show.widget && (
            <AppListItem
              testID="add-widget"
              title={t('evesense.widget.title')}
              subtitle={t('evesense.widget.subtitle')}
              showDivider={false}
              onPress={() => {
                pinCaptureWidget()
                  .catch(() => false)
                  .then(asked => {
                    if (!asked)
                      Alert.alert(
                        t('evesense.widget.title'),
                        t('evesense.widget.manual'),
                      );
                  });
              }}
              leading={<SoftIcon icon={LayoutGrid} />}
            />
          )}
        </AppListGroup>
      )}

      {/* Capture */}
      {(show.shortcuts || show.advanced) && (
        <AppListGroup
          style={styles.group}
          title={t('evesense.settings.groupCapture')}
          surface="theme"
        >
          {show.shortcuts && (
            <AppListItem
              testID="open-gesture-settings"
              showDivider={show.advanced}
              title={t('evesense.settings.shortcuts')}
              subtitle={t('evesense.settings.shortcutsHint')}
              onPress={() => navigation.navigate('GestureVoiceSettings')}
              leading={<SoftIcon icon={Hand} />}
            />
          )}
          {show.advanced && (
            <AppListItem
              testID="open-advanced-settings"
              title={t('evesense.settings.advanced')}
              subtitle={t('evesense.settings.advancedHint')}
              value={t(`evesense.router.modes.${routingMode}.short`)}
              showDivider={false}
              onPress={() => navigation.navigate('AdvancedSettings')}
              leading={<SoftIcon icon={SlidersHorizontal} />}
            />
          )}
        </AppListGroup>
      )}

      {showConnections && (
        <AppListGroup
          style={styles.group}
          title={t('evesense.settings.groupConnections')}
          surface="theme"
        >
          <AppListItem
            testID="settings-connections-summary"
            title={
              shownConnections.length === 0
                ? t('evesense.settings.noConnection')
                : t('evesense.settings.connectionsCount', {
                    count: shownConnections.length,
                  })
            }
            subtitle={
              shownConnections.length === 0
                ? t('evesense.settings.addConnection')
                : [
                    shownConnections.map(item => item.name).join(', '),
                    needCheck > 0
                      ? t('evesense.settings.connectionsNeedCheck', {
                          count: needCheck,
                        })
                      : '',
                  ]
                    .filter(Boolean)
                    .join(' · ')
            }
            numberOfLinesSubtitle={2}
            showDivider={false}
            onPress={() => navigation.navigate('AdvancedSettings')}
            leading={
              shownConnections.length > 0 ? (
                <ProviderMark provider={shownConnections[0].provider} />
              ) : (
                <SoftIcon icon={Plug} />
              )
            }
          />
        </AppListGroup>
      )}

      {show.language && (
        <View style={styles.section}>
          <AppText style={styles.groupTitle}>
            {t('evesense.settings.language')}
          </AppText>
          <AppSegmentedControl<'vi' | 'en'>
            value={language}
            onChange={value => useAppStore.getState().setLanguage(value)}
            {...segmentedLook}
            disabled={disabled}
            fullWidth
            options={[
              {
                value: 'vi',
                label: 'Tiếng Việt',
                icon: <Languages size={14} />,
              },
              { value: 'en', label: 'English', icon: <Globe size={14} /> },
            ]}
          />
        </View>
      )}

      {/* Experience */}
      {(show.haptics || show.motion) && (
        <AppListGroup
          style={styles.group}
          title={t('evesense.settings.experience')}
          surface="theme"
        >
          {show.haptics && (
            <AppListItem
              showDivider={show.motion}
              title={t('evesense.settings.haptics')}
              subtitle={t('evesense.settings.hapticsDescription')}
              numberOfLinesSubtitle={2}
              leading={<SoftIcon icon={Vibrate} />}
              trailing={
                <AppSwitch
                  accessibilityLabel={t('evesense.settings.haptics')}
                  value={hapticsEnabled}
                  onValueChange={setHapticsEnabled}
                  disabled={disabled}
                />
              }
            />
          )}
          {show.motion && (
            <AppListItem
              title={t('evesense.settings.reduceMotion')}
              subtitle={t('evesense.settings.reduceMotionDescription')}
              numberOfLinesSubtitle={2}
              showDivider={false}
              leading={<SoftIcon icon={Wind} />}
              trailing={
                <AppSwitch
                  accessibilityLabel={t('evesense.settings.reduceMotion')}
                  value={reduceMotion}
                  onValueChange={setReduceMotion}
                  disabled={disabled}
                />
              }
            />
          )}
        </AppListGroup>
      )}

      {/* Data */}
      {(show.data || show.security) && (
        <AppListGroup
          style={styles.group}
          title={t('evesense.settings.groupData')}
          surface="theme"
        >
          {show.security && (
            <AppListItem
              testID="open-security-sheet"
              title={t('evesense.security.title')}
              subtitle={t('evesense.security.subtitle')}
              numberOfLinesSubtitle={2}
              showDivider={show.data}
              onPress={() => setSecurityOpen(true)}
              leading={<SoftIcon icon={Lock} />}
            />
          )}
          {show.data && (
            <AppListItem
              testID="open-backup-sheet"
              title={t('evesense.backup.title')}
              subtitle={t('evesense.backup.description')}
              numberOfLinesSubtitle={2}
              showDivider={false}
              onPress={() => setBackupOpen(true)}
              leading={<SoftIcon icon={ArchiveRestore} />}
            />
          )}
        </AppListGroup>
      )}

      {/* About */}
      {(show.version || show.localData || show.uiKit) && (
        <AppListGroup
          style={styles.group}
          title={t('evesense.settings.about')}
          surface="theme"
        >
          {show.version && (
            <AppListItem
              title={t('evesense.brand')}
              value={AppConfig.VERSION}
              leading={<SoftIcon icon={Smartphone} />}
            />
          )}
          {show.localData && (
            <AppListItem
              title={t('evesense.settings.localDataTitle')}
              subtitle={t('evesense.settings.localData')}
              numberOfLinesSubtitle={2}
              showDivider={show.uiKit}
              leading={<SoftIcon icon={ShieldCheck} />}
            />
          )}
          {show.uiKit && (
            <AppListItem
              title={t('evesense.settings.uiKit')}
              subtitle={t('evesense.settings.groupDev')}
              showDivider={false}
              onPress={() => navigation.navigate('Home')}
              leading={<SoftIcon icon={LayoutGrid} />}
            />
          )}
        </AppListGroup>
      )}
      <ConfigurationBackupPanel
        visible={backupOpen}
        onClose={() => setBackupOpen(false)}
      />
      <SecuritySheet
        visible={securityOpen}
        onClose={() => setSecurityOpen(false)}
      />
    </AppScreenLayout>
  );
};
