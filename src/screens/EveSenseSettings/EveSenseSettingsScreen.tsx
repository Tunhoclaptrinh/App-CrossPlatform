import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  ChevronRight,
  Palette,
  Sparkles,
  Check,
  Smartphone,
  Layers,
  ShieldCheck,
  LayoutGrid,
  Sun,
  Moon,
  Zap,
  Receipt,
  Server,
  Workflow,
  Globe,
  Languages,
} from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppSegmentedControl,
  AppSwitch,
  AppText,
  AppScreenLayout,
  AppCard,
  AppDivider,
  AppListGroup,
  AppListItem,
  CupertinoIconTile,
  ThemeStudioModal,
} from '@/components';
import { AppConfig, BorderRadius } from '@/constants';
import type { AccentColor } from '@/constants/colors';
import { BUILTIN_EXTENSIONS } from '@/extensions';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import type { EveSenseSettingsScreenProps } from '@/navigation/types';
import type { ThemeMode, ThemeStyle } from '@/hooks/useAppStore';
import { ConnectionManager } from './components/ConnectionManager';
import { RoutingModePicker } from './components/RoutingModePicker';
import { OnDeviceAiPanel } from './components/OnDeviceAiPanel/OnDeviceAiPanel';
import { ConfigurationBackupPanel } from './components/ConfigurationBackupPanel/ConfigurationBackupPanel';
import { createStyles } from './styles';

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
  const voiceSettings = useAppStore(state => state.voiceSettings);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const disabled = hydration !== 'ready';
  const styles = createStyles(theme);

  const [themeStudioVisible, setThemeStudioVisible] = useState(false);

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentBottomInset}
      header={{
        title: t('evesense.tabs.settings'),
        subtitle: `${AppConfig.APP_DISPLAY_NAME} • v${AppConfig.VERSION}`,
        rightAction: (
          <TouchableOpacity
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.headerStudioChip}
            onPress={() => {
              haptics.medium();
              setThemeStudioVisible(true);
            }}
            accessibilityLabel="Mở Studio UI"
          >
            <Palette size={13} color={theme.primary} strokeWidth={2.2} />
            <AppText style={styles.headerStudioChipText}>Studio UI</AppText>
          </TouchableOpacity>
        ),
      }}
    >
      {hydration === 'error' && (
        <AppCard surface="theme" variant="glass" shadow="none" gap="md">
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            borderRadius={BorderRadius.pill}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </AppCard>
      )}

      <RoutingModePicker />
      <OnDeviceAiPanel />
      <View style={styles.section}><ConfigurationBackupPanel /></View>

      {/* 1. GIAO DIỆN & PHONG CÁCH BASE UI */}
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.appearance')}
        </AppText>
        <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
          {/* Mode Selection */}
          <AppText variant="subtitle">{t('evesense.settings.theme')}</AppText>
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

          <AppDivider />

          {/* Accent Color Palette Swatches */}
          <AppText variant="subtitle">Màu điểm nhấn chủ đạo</AppText>
          <View style={styles.accentGrid}>
            {ACCENT_OPTIONS.map(acc => {
              const isSelected = accentColor === acc.id;
              return (
                <TouchableOpacity
                  key={acc.id}
                  activeOpacity={0.8}
                  style={[
                    styles.accentCircle,
                    { backgroundColor: acc.hex },
                    isSelected && styles.accentCircleActive,
                  ]}
                  onPress={() => {
                    haptics.selection();
                    setAccentColor(acc.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={acc.label}
                >
                  {isSelected && (
                    <Check size={18} color="#FFFFFF" strokeWidth={3} />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <AppDivider />

          {/* Theme Style: Liquid Glass vs Flat */}
          <AppText variant="subtitle">Phong cách bề mặt Base UI</AppText>
          <AppSegmentedControl<ThemeStyle>
            value={themeStyle}
            onChange={setThemeStyle}
            variant="standard"
            disabled={disabled}
            fullWidth
            options={[
              {
                value: 'apple-glass',
                label: 'Liquid Glass',
                icon: <Sparkles size={14} />,
              },
              {
                value: 'default',
                label: 'Flat Base',
                icon: <Layers size={14} />,
              },
            ]}
          />

          <AppDivider />

          {/* Language Selection */}
          <AppText variant="subtitle">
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

          <AppDivider />

          {/* Banner trigger ThemeStudioModal */}
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.studioBanner}
            onPress={() => setThemeStudioVisible(true)}
          >
            <View style={styles.studioBannerLeft}>
              <View style={styles.studioIconWrap}>
                <Sparkles size={22} color={theme.primary} strokeWidth={2.2} />
              </View>
              <View style={styles.studioTextWrap}>
                <AppText style={styles.studioTitle}>
                  Studio Tùy Biến Giao Diện Chi Tiết
                </AppText>
                <AppText style={styles.studioSubtitle}>
                  Tùy chỉnh bo góc, bóng đổ, font size, độ tương phản & header
                </AppText>
              </View>
            </View>
            <ChevronRight size={20} color={theme.textSecondary} />
          </TouchableOpacity>
        </AppCard>
      </View>

      {/* 2. TRẢI NGHIỆM & PHẢN HỒI XÚC GIÁC */}
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.experience')}
        </AppText>
        <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
          <AppSwitch
            label={t('evesense.settings.haptics')}
            accessibilityLabel={t('evesense.settings.haptics')}
            sublabel={t('evesense.settings.hapticsDescription')}
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
            disabled={disabled}
          />
          <AppDivider />
          <AppSwitch
            label={t('evesense.settings.reduceMotion')}
            accessibilityLabel={t('evesense.settings.reduceMotion')}
            sublabel={t('evesense.settings.reduceMotionDescription')}
            value={reduceMotion}
            onValueChange={setReduceMotion}
            disabled={disabled}
          />
        </AppCard>
      </View>

      {/* 3. TƯƠNG TÁC & CẢM BIẾN AI */}
      <View style={styles.section}>
        <AppText variant="subtitle" color={theme.textSecondary}>
          {t('evesense.settings.multimodalTitle', 'Tương tác & Cảm biến AI')}
        </AppText>
        <AppCard
          surface="theme"
          variant="glass"
          shadow="sm"
          onPress={() => navigation.navigate('GestureVoiceSettings')}
          accessibilityLabel="Mở cài đặt cử chỉ và giọng nói AI"
        >
          <View style={styles.gestureRow}>
            <View style={styles.gestureIconWrap}>
              <Mic size={22} color="#6366F1" strokeWidth={2.2} />
            </View>
            <View style={styles.gestureTextWrap}>
              <View style={styles.gestureTitleRow}>
                <AppText style={styles.gestureTitle}>Cử chỉ & Giọng nói AI</AppText>
                <AppBadge
                  label={t(voiceSettings.wakeWordEnabled ? 'evesense.voiceLab.preferenceOn' : 'evesense.voiceLab.preferenceOff')}
                  variant="success"
                  size="sm"
                  shape="pill"
                />
              </View>
              <AppText style={styles.gestureSubtitle} numberOfLines={2}>
                {t('evesense.voiceLab.entryDescription')}
              </AppText>
            </View>
            <ChevronRight size={20} color={theme.textSecondary} />
          </View>
        </AppCard>
      </View>

      {/* 4. KẾT NỐI & TỰ ĐỘNG HÓA */}
      <ConnectionManager />

      {/* 5. TRUNG TÂM TIỆN ÍCH MỞ RỘNG (EXTENSION HUB) */}
      <View style={styles.section}>
        <View style={styles.extensionSectionHeader}>
          <AppText variant="subtitle" color={theme.textSecondary}>
            {t('evesense.extensionHubTitle', 'Trung tâm Tiện ích Mở rộng (Extensions)')}
          </AppText>
          <AppBadge
            label={`${BUILTIN_EXTENSIONS.length} Đã cài`}
            variant="neutral"
            size="sm"
            shape="pill"
          />
        </View>
        <AppCard surface="theme" variant="glass" shadow="sm" gap="md">
          <AppText color={theme.textSecondary} variant="caption">
            {t(
              'evesense.extensionHubSubtitle',
              'Kiến trúc Module Extensible: Cho phép ứng dụng hoạt động độc lập (Offline), tự host (Private Docker) hoặc tích hợp Cloud (Make.com, Gemini).',
            )}
          </AppText>
          <AppDivider />
          {BUILTIN_EXTENSIONS.map((ext, idx) => {
            const ExtIcon =
              ext.icon === 'Receipt'
                ? Receipt
                : ext.icon === 'Zap'
                ? Zap
                : ext.icon === 'ShieldCheck'
                ? ShieldCheck
                : ext.icon === 'Server'
                ? Server
                : ext.icon === 'Workflow'
                ? Workflow
                : Sparkles;
            const iconBg =
              ext.runtime === 'local'
                ? '#10B981'
                : ext.runtime === 'hybrid'
                ? '#3B82F6'
                : '#8B5CF6';

            return (
              <React.Fragment key={ext.id}>
                {idx > 0 && <AppDivider />}
                <View style={styles.extensionItemRow}>
                  <View
                    style={[
                      styles.extensionIconWrap,
                      { backgroundColor: `${iconBg}18` },
                    ]}
                  >
                    <ExtIcon size={20} color={iconBg} strokeWidth={2.2} />
                  </View>
                  <View style={styles.extensionTextCol}>
                    <View style={styles.extensionTitleRow}>
                      <AppText style={styles.extensionTitle} numberOfLines={1}>
                        {language === 'vi' ? ext.nameVi : ext.name}
                      </AppText>
                      <AppBadge
                        label={`v${ext.version}`}
                        variant="neutral"
                        size="sm"
                        shape="pill"
                      />
                    </View>
                    <AppText
                      style={styles.extensionDesc}
                      color={theme.textSecondary}
                      numberOfLines={2}
                    >
                      {ext.description}
                    </AppText>
                    <View style={styles.extensionMetaRow}>
                      <AppBadge
                        label={
                          ext.runtime === 'local'
                            ? 'Độc lập (Local)'
                            : ext.runtime === 'hybrid'
                            ? 'Tự host (LAN Direct)'
                            : 'Đám mây (Cloud)'
                        }
                        variant={
                          ext.runtime === 'local'
                            ? 'success'
                            : ext.runtime === 'hybrid'
                            ? 'info'
                            : 'neutral'
                        }
                        size="sm"
                        shape="pill"
                      />
                      {ext.standaloneSupported && (
                        <AppBadge
                          label="Offline Ready"
                          variant="neutral"
                          size="sm"
                          shape="pill"
                        />
                      )}
                      {ext.selfHostSupported && (
                        <AppBadge
                          label="Docker"
                          variant="neutral"
                          size="sm"
                          shape="pill"
                        />
                      )}
                    </View>
                  </View>
                </View>
              </React.Fragment>
            );
          })}
        </AppCard>
      </View>

      {/* 6. VỀ EVESENSE & BASE UI */}
      <AppListGroup title={t('evesense.settings.about')} surface="theme">
        <AppListItem
          title={t('evesense.brand')}
          value={AppConfig.VERSION}
          leading={<CupertinoIconTile icon={Smartphone} baseColor="#2563EB" size="sm" />}
        />
        <AppListItem
          title="Kiến trúc New Architecture"
          value="Fabric & TurboModule"
          leading={<CupertinoIconTile icon={Layers} baseColor="#059669" size="sm" />}
        />
        <AppListItem
          title={t('evesense.settings.localData')}
          subtitle={t('evesense.configurationOnly')}
          numberOfLinesTitle={0}
          leading={<CupertinoIconTile icon={ShieldCheck} baseColor="#7C3AED" size="sm" />}
        />
        <AppListItem
          title="Bộ UI Base & Storybook"
          subtitle="Khám phá 30+ linh kiện UI và phòng thí nghiệm Motion"
          showChevron={true}
          onPress={() => navigation.navigate('Home')}
          leading={<CupertinoIconTile icon={LayoutGrid} baseColor="#D97706" size="sm" />}
        />
      </AppListGroup>

      {/* 6. MODAL THEME STUDIO TOÀN DIỆN */}
      <ThemeStudioModal
        visible={themeStudioVisible}
        onClose={() => setThemeStudioVisible(false)}
      />
    </AppScreenLayout>
  );
};
