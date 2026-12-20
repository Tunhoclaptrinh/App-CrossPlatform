import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Alert, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Activity,
  Check,
  Hand,
  LayoutGrid,
  MessagesSquare,
  Mic,
  RotateCcw,
  Smartphone,
  Volume2,
  AudioLines,
} from 'lucide-react-native';
import type { LucideIcon } from 'lucide-react-native';
import {
  AppBadge,
  AppCard,
  AppDivider,
  AppListGroup,
  AppListItem,
  AppScreenLayout,
  AppSegmentedControl,
  AppSelect,
  AppSwitch,
  AppText,
} from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import {
  SectionLabel,
  SoftIcon,
  TextLinkButton,
} from '@/screens/EveSenseShared';
import { useSegmentedLook } from '@/screens/EveSenseShared/segmented';
import {
  isDeviceModuleAvailable,
  pinCaptureWidget,
  speak,
  stopSpeaking,
} from '@/services/device';
import type {
  AiVoicePersona,
  GestureSensitivity,
  GestureTriggerAction,
} from '@/types/evesense';
import { ACTION_OPTIONS, SENSITIVITY_OPTIONS, VOICE_OPTIONS } from './options';
import { createStyles } from './styles';
import { TryOutCard } from './TryOutCard';
import { useMicTest } from './useMicTest';
import { useShakeTest } from './useShakeTest';
import type { GestureVoiceSettingsScreenProps } from './types';
import { localeTag } from '@/utils/localeTag';

/** Short confirmation shown under the group the user just changed. */
type NoticeArea = 'shake' | 'touch' | 'voice' | 'reset';

export const GestureVoiceSettingsScreen: React.FC<
  GestureVoiceSettingsScreenProps
> = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const segmentedLook = useSegmentedLook();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);
  const language = localeTag(i18n.language);

  const voiceSettings = useAppStore(state => state.voiceSettings);
  const setVoiceSettings = useAppStore(state => state.setVoiceSettings);
  const resetVoiceSettings = useAppStore(state => state.resetVoiceSettings);
  const gestureSettings = useAppStore(state => state.gestureSettings);
  const setGestureSettings = useAppStore(state => state.setGestureSettings);
  const resetGestureSettings = useAppStore(state => state.resetGestureSettings);
  const hapticsEnabled = useAppStore(state => state.hapticsEnabled);
  const offline = useAppStore(state => state.routingMode === 'edge_local');

  const mic = useMicTest(language, offline);
  const shake = useShakeTest(gestureSettings.shakeSensitivity);

  const [notice, setNotice] = useState<{ area: NoticeArea; text: string }>();
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      clearTimeout(noticeTimer.current);
      stopSpeaking();
    };
  }, []);

  const showNotice = useCallback((area: NoticeArea, text: string) => {
    if (!mounted.current) return;
    clearTimeout(noticeTimer.current);
    setNotice({ area, text });
    noticeTimer.current = setTimeout(() => setNotice(undefined), 3500);
  }, []);

  const renderNotice = (area: NoticeArea) =>
    notice?.area === area ? (
      <AppText accessibilityLiveRegion="polite" style={styles.notice}>
        {notice.text}
      </AppText>
    ) : null;

  const actionName = (action: GestureTriggerAction) =>
    t(`evesense.voiceLab.actions.${action}`);

  const handleSelectVoice = (voice: AiVoicePersona) => {
    haptics.selection();
    mic.cancel(); // the mic must not hear the preview
    setVoiceSettings({ aiVoice: voice });
    showNotice(
      'voice',
      t('evesense.voiceLab.voiceSaved', {
        voice: t(`evesense.voiceLab.voices.${voice}.name`),
      }),
    );
    // Preview the voice so the choice is audible, not just a saved setting.
    speak(
      t('evesense.voiceLab.sample'),
      voice,
      voiceSettings.speechRate,
      language,
    ).then(result => {
      if (result === 'unavailable')
        showNotice('voice', t('evesense.voiceLab.ttsUnavailable'));
      else if (result === 'languageFallback')
        showNotice('voice', t('evesense.voiceLab.ttsFallback'));
    });
  };

  const handleResetAll = () => {
    haptics.medium();
    resetVoiceSettings();
    resetGestureSettings();
    showNotice('reset', t('evesense.voiceLab.resetDone'));
  };

  const handleAddWidget = () => {
    pinCaptureWidget()
      .catch(() => false)
      .then(asked => {
        if (!asked)
          Alert.alert(t('evesense.widget.title'), t('evesense.widget.manual'));
      });
  };

  const switchRow = (row: {
    testID: string;
    icon: LucideIcon;
    title: string;
    subtitle: string;
    value: boolean;
    onChange?: (value: boolean) => void;
    badge?: string;
    note?: string;
  }) => (
    <View style={styles.settingRow}>
      <SoftIcon icon={row.icon} />
      <View style={styles.settingTextGroup}>
        <AppText style={[styles.settingTitle, !row.onChange && styles.dimmed]}>
          {row.title}
        </AppText>
        {row.badge ? (
          <AppBadge
            label={row.badge}
            variant="warning"
            size="sm"
            shape="pill"
            style={styles.badgeLine}
          />
        ) : null}
        <AppText style={styles.settingSubtitle}>{row.subtitle}</AppText>
        {row.note ? (
          <AppText style={styles.settingSubtitle}>{row.note}</AppText>
        ) : null}
      </View>
      <AppSwitch
        testID={row.testID}
        accessibilityLabel={row.title}
        disabled={!row.onChange}
        value={row.value}
        onValueChange={value => {
          haptics.selection();
          row.onChange?.(value);
        }}
      />
    </View>
  );

  /** One compact picker per shortcut instead of a rail of six chips. */
  const actionSelect = (
    area: NoticeArea,
    gesture: string,
    value: GestureTriggerAction,
    onSelect: (action: GestureTriggerAction) => void,
  ) => (
    <AppSelect<GestureTriggerAction>
      size="sm"
      label={t('evesense.voiceLab.mappingTitle')}
      sheetTitle={t('evesense.voiceLab.mappingTitle')}
      value={value}
      options={ACTION_OPTIONS.map(action => ({
        value: action,
        label: actionName(action),
      }))}
      onSelect={action => {
        haptics.selection();
        onSelect(action);
        showNotice(
          area,
          t('evesense.voiceLab.assigned', {
            gesture,
            action: actionName(action),
          }),
        );
      }}
    />
  );

  return (
    <AppScreenLayout
      surface="theme"
      contentContainerStyle={styles.contentContainer}
      header={{
        title: t('evesense.voiceLab.screenTitle'),
        subtitle: t('evesense.voiceLab.screenSubtitle'),
        showBack: navigation.canGoBack(),
        onBack: navigation.canGoBack() ? () => navigation.goBack() : undefined,
      }}
    >
      <TryOutCard
        styles={styles}
        accentColor={theme.primary}
        mic={mic}
        shakeStatus={shake.status}
        onShakeTest={() => {
          haptics.selection();
          shake.toggle();
        }}
        shakeActionName={
          gestureSettings.shakeToTrigger &&
          gestureSettings.shakeAction !== 'none'
            ? actionName(gestureSettings.shakeAction)
            : undefined
        }
      />

      <View style={styles.section}>
        <SectionLabel>{t('evesense.voiceLab.shakeGroup')}</SectionLabel>
        <AppCard surface="theme" shadow="none" gap="md">
          {switchRow({
            testID: 'switch-shake',
            icon: Smartphone,
            title: t('evesense.voiceLab.shakeTitle'),
            subtitle: t('evesense.voiceLab.shakePreference'),
            value: gestureSettings.shakeToTrigger,
            onChange: value => setGestureSettings({ shakeToTrigger: value }),
          })}
          {gestureSettings.shakeToTrigger && (
            <View style={styles.nested}>
              {actionSelect(
                'shake',
                t('evesense.voiceLab.shakeGroup'),
                gestureSettings.shakeAction,
                shakeAction => setGestureSettings({ shakeAction }),
              )}
            </View>
          )}
          {/* Also used by the shake test above, so it stays when the switch is off. */}
          <View style={styles.nested}>
            <AppText style={styles.fieldLabel}>
              {t('evesense.voiceLab.sensitivityTitle')}
            </AppText>
            <AppSegmentedControl<GestureSensitivity>
              value={gestureSettings.shakeSensitivity}
              onChange={shakeSensitivity =>
                setGestureSettings({ shakeSensitivity })
              }
              {...segmentedLook}
              size="sm"
              fullWidth
              options={SENSITIVITY_OPTIONS.map(value => ({
                value,
                label: t(`evesense.voiceLab.sensitivity.${value}`),
              }))}
            />
            <AppText style={styles.settingSubtitle}>
              {t('evesense.voiceLab.sensitivityHint')}
            </AppText>
          </View>
        </AppCard>
        {renderNotice('shake')}

        <SectionLabel>{t('evesense.voiceLab.touchGroup')}</SectionLabel>
        <AppCard surface="theme" shadow="none" gap="md">
          {switchRow({
            testID: 'switch-double-tap',
            icon: Hand,
            title: t('evesense.voiceLab.doubleTapTitle'),
            subtitle: t('evesense.voiceLab.doubleTapPreference'),
            value: gestureSettings.doubleTapViewfinder,
            onChange: value =>
              setGestureSettings({ doubleTapViewfinder: value }),
          })}
          {gestureSettings.doubleTapViewfinder && (
            <View style={styles.nested}>
              {actionSelect(
                'touch',
                t('evesense.voiceLab.doubleTapTitle'),
                gestureSettings.doubleTapAction,
                doubleTapAction => setGestureSettings({ doubleTapAction }),
              )}
            </View>
          )}
          <AppDivider />
          {switchRow({
            testID: 'switch-mic-key',
            icon: Mic,
            title: t('evesense.voiceLab.holdTitle'),
            subtitle: t('evesense.voiceLab.holdPreference'),
            value: gestureSettings.holdToTalk,
            onChange: value => setGestureSettings({ holdToTalk: value }),
          })}
          {gestureSettings.holdToTalk && (
            <View style={styles.nested}>
              {actionSelect(
                'touch',
                t('evesense.voiceLab.holdTitle'),
                gestureSettings.holdToTalkAction,
                holdToTalkAction => setGestureSettings({ holdToTalkAction }),
              )}
            </View>
          )}
        </AppCard>
        {renderNotice('touch')}

        <SectionLabel>{t('evesense.voiceLab.feedbackGroup')}</SectionLabel>
        <AppCard surface="theme" shadow="none" gap="md">
          {switchRow({
            testID: 'switch-haptics',
            icon: Activity,
            title: t('evesense.voiceLab.hapticsTitle'),
            subtitle: t('evesense.voiceLab.hapticsPreference'),
            note: hapticsEnabled
              ? undefined
              : t('evesense.voiceLab.hapticsOff'),
            value: gestureSettings.spatialHaptics,
            onChange: value => setGestureSettings({ spatialHaptics: value }),
          })}
        </AppCard>
      </View>

      <View style={styles.section}>
        <SectionLabel>{t('evesense.voiceLab.voiceOptions')}</SectionLabel>
        <AppCard surface="theme" shadow="none" gap="sm">
          {VOICE_OPTIONS.map(voice => {
            const selected = voiceSettings.aiVoice === voice;
            const name = t(`evesense.voiceLab.voices.${voice}.name`);
            return (
              <TouchableOpacity
                key={voice}
                testID={`voice-${voice}`}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityLabel={name}
                accessibilityState={{ checked: selected }}
                style={[styles.voiceRow, selected && styles.voiceRowSelected]}
                onPress={() => handleSelectVoice(voice)}
              >
                <SoftIcon icon={Volume2} />
                <View style={styles.settingTextGroup}>
                  <AppText style={styles.settingTitle}>{name}</AppText>
                  <AppText style={styles.settingSubtitle}>
                    {t(`evesense.voiceLab.voices.${voice}.description`)}
                  </AppText>
                </View>
                {selected && <Check size={18} color={theme.primary} />}
              </TouchableOpacity>
            );
          })}
        </AppCard>
        <AppText style={styles.hint}>
          {t('evesense.voiceLab.voiceNote')}
        </AppText>
        {renderNotice('voice')}

        <SectionLabel>{t('evesense.voiceLab.assistantGroup')}</SectionLabel>
        <AppCard surface="theme" shadow="none" gap="md">
          {switchRow({
            testID: 'switch-wake-word',
            icon: AudioLines,
            title: t('evesense.voiceLab.wakeTitle'),
            badge: t('evesense.voiceLab.unsupported'),
            subtitle: t('evesense.voiceLab.wakePreference'),
            // Keep unavailable until Vietnamese wake recognition is verified on real devices.
            value: false,
          })}
          <AppText style={styles.hint}>{t('evesense.speaker.wakeScope')}</AppText>
          <AppDivider />
          {switchRow({
            testID: 'switch-auto-read',
            icon: Volume2,
            title: t('evesense.voiceLab.ttsTitle'),
            subtitle: t('evesense.voiceLab.ttsPreference'),
            value: voiceSettings.autoReadResponses,
            onChange: value => setVoiceSettings({ autoReadResponses: value }),
          })}
          <AppDivider />
          {switchRow({
            testID: 'switch-conversation',
            icon: MessagesSquare,
            title: t('evesense.voiceLab.conversationTitle'),
            subtitle: t('evesense.voiceLab.conversationPreference'),
            value: voiceSettings.continuousConversation,
            onChange: value =>
              setVoiceSettings({ continuousConversation: value }),
          })}
        </AppCard>
      </View>

      {isDeviceModuleAvailable() && (
        <View style={styles.section}>
          <SectionLabel>{t('evesense.voiceLab.outsideGroup')}</SectionLabel>
          <AppListGroup surface="theme" style={styles.group}>
            <AppListItem
              testID="gesture-add-widget"
              title={t('evesense.widget.title')}
              subtitle={t('evesense.widget.subtitle')}
              showDivider={false}
              leading={<SoftIcon icon={LayoutGrid} />}
              onPress={handleAddWidget}
            />
          </AppListGroup>
        </View>
      )}

      <View style={styles.footer}>
        <TextLinkButton
          testID="reset-gestures"
          icon={RotateCcw}
          title={t('evesense.voiceLab.reset')}
          onPress={handleResetAll}
        />
        {renderNotice('reset')}
      </View>
    </AppScreenLayout>
  );
};
