import React, {
  useState,
  useCallback,
  useEffect,
  useRef,
  useMemo,
} from 'react';
import { View, Animated, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Mic,
  Volume2,
  Smartphone,
  Radio,
  Check,
  RotateCcw,
  Hand,
  Activity,
  Bot,
  Zap,
} from 'lucide-react-native';
import {
  AppScreenLayout,
  AppText,
  AppCard,
  AppBadge,
  AppButton,
  AppSwitch,
  AppDivider,
} from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import { BorderRadius, Palette } from '@/constants';
import type {
  AiVoicePersona,
  GestureTriggerAction,
  GestureSensitivity,
} from '@/types/evesense';
import {
  createStyles,
  createVoiceAccentStyles,
  createWaveMotionStyles,
} from './styles';
import type { GestureVoiceSettingsScreenProps } from './types';

const ACTION_NODE_OPTIONS: Array<{
  id: GestureTriggerAction;
  name: string;
  badge: string;
}> = [
  { id: 'task_field', name: 'Báo sự cố', badge: 'Jira' },
  { id: 'task_expense', name: 'Quét hóa đơn', badge: 'Sheets' },
  { id: 'task_inventory', name: 'Ghi nhớ đồ', badge: 'Notion' },
  { id: 'voice_assistant', name: 'Trợ lý AI', badge: 'Audio' },
  { id: 'quick_capture', name: 'Chụp nhanh', badge: 'Auto' },
  { id: 'none', name: 'Tắt gán', badge: 'Off' },
];

const SENSITIVITY_OPTIONS: Array<{
  id: GestureSensitivity;
  label: string;
}> = [
  { id: 'low', label: 'Thấp (Mạnh)' },
  { id: 'medium', label: 'Tiêu chuẩn' },
  { id: 'high', label: 'Nhạy cao' },
];

const VOICE_PERSONAS: Array<{
  id: AiVoicePersona;
  name: string;
  desc: string;
  badge: string;
  color: string;
}> = [
  {
    id: 'female_warm',
    name: 'Eve Nữ (Apple Neural)',
    desc: 'Giọng đọc tự nhiên, thanh lịch, ấm áp chuẩn trợ lý cá nhân.',
    badge: 'Mặc định',
    color: Palette.violet[500],
  },
  {
    id: 'male_deep',
    name: 'Eve Nam (Pro Studio)',
    desc: 'Giọng đọc nam trầm ấm, dứt khoát, chuyên nghiệp.',
    badge: 'Studio',
    color: Palette.cyan[600],
  },
  {
    id: 'synth_modern',
    name: 'Synth 2026 (Cyber Edge)',
    desc: 'Giọng tổng hợp hiện đại, độ trễ thấp, sắc bén.',
    badge: 'Tương lai',
    color: Palette.rose[500],
  },
];

export const GestureVoiceSettingsScreen: React.FC<
  GestureVoiceSettingsScreenProps
> = ({ navigation }) => {
  const { t } = useTranslation();
  const { theme, isDark, reduceMotion } = useThemeMode();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  const voiceSettings = useAppStore(state => state.voiceSettings);
  const setVoiceSettings = useAppStore(state => state.setVoiceSettings);
  const resetVoiceSettings = useAppStore(state => state.resetVoiceSettings);

  const gestureSettings = useAppStore(state => state.gestureSettings);
  const setGestureSettings = useAppStore(state => state.setGestureSettings);
  const resetGestureSettings = useAppStore(state => state.resetGestureSettings);

  const [isListeningTest, setIsListeningTest] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const testTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (testTimer.current !== null) clearTimeout(testTimer.current);
      if (toastTimer.current !== null) clearTimeout(toastTimer.current);
    },
    [],
  );

  // Animated Waveform heights (Native Driver for 60fps performance)
  const waveAnim1 = useRef(new Animated.Value(0.3)).current;
  const waveAnim2 = useRef(new Animated.Value(0.6)).current;
  const waveAnim3 = useRef(new Animated.Value(0.9)).current;
  const waveAnim4 = useRef(new Animated.Value(0.65)).current;
  const waveAnim5 = useRef(new Animated.Value(0.4)).current;
  const waveAnim6 = useRef(new Animated.Value(0.75)).current;
  const waveAnim7 = useRef(new Animated.Value(0.45)).current;

  const waveMotion = useMemo(
    () =>
      createWaveMotionStyles([
        waveAnim1,
        waveAnim2,
        waveAnim3,
        waveAnim4,
        waveAnim5,
        waveAnim6,
        waveAnim7,
      ]),
    [
      waveAnim1,
      waveAnim2,
      waveAnim3,
      waveAnim4,
      waveAnim5,
      waveAnim6,
      waveAnim7,
    ],
  );

  // Waveform loop when listening test is active
  useEffect(() => {
    let animationLoop: Animated.CompositeAnimation | null = null;
    if (isListeningTest && !reduceMotion) {
      const createBarAnim = (
        anim: Animated.Value,
        min: number,
        max: number,
        duration: number,
      ) =>
        Animated.loop(
          Animated.sequence([
            Animated.timing(anim, {
              toValue: max,
              duration,
              useNativeDriver: true,
            }),
            Animated.timing(anim, {
              toValue: min,
              duration,
              useNativeDriver: true,
            }),
          ]),
        );

      animationLoop = Animated.parallel([
        createBarAnim(waveAnim1, 0.2, 1.0, 420),
        createBarAnim(waveAnim2, 0.3, 1.15, 360),
        createBarAnim(waveAnim3, 0.4, 1.25, 310),
        createBarAnim(waveAnim4, 0.3, 1.05, 450),
        createBarAnim(waveAnim5, 0.25, 0.95, 390),
        createBarAnim(waveAnim6, 0.35, 1.1, 330),
        createBarAnim(waveAnim7, 0.2, 0.9, 400),
      ]);
      animationLoop.start();
    } else {
      waveAnim1.setValue(0.3);
      waveAnim2.setValue(0.6);
      waveAnim3.setValue(0.9);
      waveAnim4.setValue(0.65);
      waveAnim5.setValue(0.4);
      waveAnim6.setValue(0.75);
      waveAnim7.setValue(0.45);
    }

    return () => {
      animationLoop?.stop();
    };
  }, [
    isListeningTest,
    reduceMotion,
    waveAnim1,
    waveAnim2,
    waveAnim3,
    waveAnim4,
    waveAnim5,
    waveAnim6,
    waveAnim7,
  ]);

  const showToast = useCallback((msg: string) => {
    if (toastTimer.current !== null) clearTimeout(toastTimer.current);
    setToastMessage(msg);
    toastTimer.current = setTimeout(() => {
      toastTimer.current = null;
      setToastMessage(null);
    }, 3500);
  }, []);

  const handleTestMicToggle = useCallback(() => {
    haptics.heavy();
    if (testTimer.current !== null) {
      clearTimeout(testTimer.current);
      testTimer.current = null;
    }
    if (!isListeningTest) {
      setIsListeningTest(true);
      showToast(t('evesense.voiceLab.started'));
      testTimer.current = setTimeout(() => {
        testTimer.current = null;
        setIsListeningTest(false);
        const action = ACTION_NODE_OPTIONS.find(
          a => a.id === gestureSettings.holdToTalkAction,
        );
        showToast(
          t('evesense.voiceLab.finished', {
            action: action?.name ?? 'EveSense',
          }),
        );
      }, 3000);
    } else {
      setIsListeningTest(false);
      showToast(t('evesense.voiceLab.cancelled'));
    }
  }, [isListeningTest, gestureSettings.holdToTalkAction, showToast, t]);

  const handleSimulateShake = useCallback(() => {
    haptics.heavy();
    const action = ACTION_NODE_OPTIONS.find(
      a => a.id === gestureSettings.shakeAction,
    );
    showToast(
      t('evesense.voiceLab.shakeMessage', {
        action: action?.name ?? 'EveSense',
      }),
    );
  }, [gestureSettings.shakeAction, showToast, t]);

  const handleSelectVoice = useCallback(
    (voiceId: AiVoicePersona) => {
      haptics.selection();
      setVoiceSettings({ aiVoice: voiceId });
      showToast(
        t('evesense.voiceLab.voiceSaved', {
          voice: VOICE_PERSONAS.find(p => p.id === voiceId)?.name,
        }),
      );
    },
    [setVoiceSettings, showToast, t],
  );

  const handleResetAll = useCallback(() => {
    haptics.medium();
    resetVoiceSettings();
    resetGestureSettings();
    showToast('Đã khôi phục cài đặt giọng nói & cử chỉ về mặc định');
  }, [resetVoiceSettings, resetGestureSettings, showToast]);

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentContainer}
      header={{
        title: 'Cử chỉ & Macro',
        subtitle: 'Cảm biến cử chỉ & Tự động hóa',
        showBack: navigation.canGoBack(),
        backStyle: 'circle',
        onBack: navigation.canGoBack() ? () => navigation.goBack() : undefined,
        rightAction: (
          <AppBadge
            label="Macro Engine"
            variant="info"
            size="sm"
            shape="pill"
            icon={<Zap size={12} color={Palette.violet[500]} />}
          />
        ),
      }}
    >
      {/* 1. HERO CARD: AUDIO WAVEFORM VISUALIZER */}
      <AppCard surface="theme" variant="glass" style={styles.heroCard}>
        <View style={styles.heroBadgeRow}>
          <AppBadge
            label={t(
              isListeningTest
                ? 'evesense.voiceLab.active'
                : 'evesense.voiceLab.idle',
            )}
            variant={isListeningTest ? 'error' : 'neutral'}
            size="sm"
            shape="pill"
            icon={
              <Radio
                size={12}
                color={isListeningTest ? theme.errorText : theme.textSecondary}
              />
            }
          />
          <AppText variant="caption" color={theme.textSecondary}>
            {t('evesense.voiceLab.notRecording')}
          </AppText>
        </View>

        <AppText style={styles.heroTitle}>
          {t('evesense.voiceLab.title')}
        </AppText>
        <AppText style={styles.heroDescription}>
          {t('evesense.voiceLab.description')}
        </AppText>

        {/* Live Audio Waveform */}
        <View style={styles.waveformContainer}>
          <Animated.View style={[styles.waveBar, waveMotion.bar1]} />
          <Animated.View
            style={[styles.waveBar, styles.waveBarCyan, waveMotion.bar2]}
          />
          <Animated.View
            style={[styles.waveBar, styles.waveBarPink, waveMotion.bar3]}
          />
          <Animated.View style={[styles.waveBar, waveMotion.bar4]} />
          <Animated.View
            style={[styles.waveBar, styles.waveBarAmber, waveMotion.bar5]}
          />
          <Animated.View
            style={[styles.waveBar, styles.waveBarCyan, waveMotion.bar6]}
          />
          <Animated.View
            style={[styles.waveBar, styles.waveBarPink, waveMotion.bar7]}
          />
        </View>

        <View style={styles.heroActionRow}>
          <AppButton
            testID="simulate-voice"
            title={t(
              isListeningTest
                ? 'evesense.voiceLab.stop'
                : 'evesense.voiceLab.start',
            )}
            variant={isListeningTest ? 'danger' : 'primary'}
            size="sm"
            borderRadius={BorderRadius.pill}
            leftIcon={<Mic size={15} color={Palette.white} />}
            style={styles.heroActionBtn}
            onPress={handleTestMicToggle}
          />
          <AppButton
            testID="simulate-shake"
            title={t('evesense.voiceLab.shake')}
            variant="tonal"
            size="sm"
            borderRadius={BorderRadius.pill}
            leftIcon={<Smartphone size={15} color={theme.primary} />}
            style={styles.heroActionBtn}
            onPress={handleSimulateShake}
          />
        </View>
      </AppCard>

      {/* FEEDBACK TOAST */}
      {toastMessage && (
        <View style={styles.statusToast}>
          <Activity size={16} color={theme.successText} />
          <AppText style={styles.statusToastText}>{toastMessage}</AppText>
        </View>
      )}

      {/* 2. AI VOICE PERSONA SELECTION */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Bot size={18} color={theme.primary} />
          <AppText style={styles.sectionTitle}>
            {t('evesense.voiceLab.voiceOptions')}
          </AppText>
        </View>

        <View style={styles.voiceGrid}>
          {VOICE_PERSONAS.map(p => {
            const isSelected = voiceSettings.aiVoice === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityLabel={p.name}
                accessibilityState={{ checked: isSelected }}
                style={[
                  styles.voiceCard,
                  isSelected && styles.voiceCardSelected,
                ]}
                onPress={() => handleSelectVoice(p.id)}
              >
                <View style={styles.voiceInfoLeft}>
                  <View
                    style={[
                      styles.voiceIconCircle,
                      createVoiceAccentStyles(p.color).icon,
                    ]}
                  >
                    <Volume2 size={20} color={p.color} strokeWidth={2.2} />
                  </View>
                  <View style={styles.voiceTextGroup}>
                    <AppText style={styles.voiceName}>{p.name}</AppText>
                    <AppText style={styles.voiceDesc}>{p.desc}</AppText>
                  </View>
                </View>

                {isSelected ? (
                  <AppBadge
                    label="Đang chọn"
                    variant="success"
                    size="sm"
                    shape="pill"
                    icon={<Check size={12} color={theme.successText} />}
                  />
                ) : (
                  <AppBadge
                    label={p.badge}
                    variant="neutral"
                    size="sm"
                    shape="pill"
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 3. VOICE INTERACTION TOGGLES */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Mic size={18} color={theme.primary} />
          <AppText style={styles.sectionTitle}>Kích Hoạt Giọng Nói</AppText>
        </View>

        <AppCard surface="theme" variant="glass">
          <View style={styles.settingRow}>
            <View style={styles.settingRowLeft}>
              <View style={[styles.settingIconWrap, styles.iconWrapViolet]}>
                <Radio size={18} color={Palette.violet[500]} strokeWidth={2} />
              </View>
              <View style={styles.settingTextGroup}>
                <AppText style={styles.settingTitle}>
                  Từ khóa đánh thức "Hey Eve"
                </AppText>
                <AppText style={styles.settingSubtitle}>
                  {t('evesense.voiceLab.wakePreference')}
                </AppText>
              </View>
            </View>
            <AppSwitch
              value={voiceSettings.wakeWordEnabled}
              onValueChange={val => {
                haptics.selection();
                setVoiceSettings({ wakeWordEnabled: val });
              }}
            />
          </View>

          <AppDivider />

          <View style={styles.settingRow}>
            <View style={styles.settingRowLeft}>
              <View style={[styles.settingIconWrap, styles.iconWrapCyan]}>
                <Volume2 size={18} color={Palette.cyan[600]} strokeWidth={2} />
              </View>
              <View style={styles.settingTextGroup}>
                <AppText style={styles.settingTitle}>
                  Tự động đọc phản hồi (Auto TTS)
                </AppText>
                <AppText style={styles.settingSubtitle}>
                  {t('evesense.voiceLab.ttsPreference')}
                </AppText>
              </View>
            </View>
            <AppSwitch
              value={voiceSettings.autoReadResponses}
              onValueChange={val => {
                haptics.selection();
                setVoiceSettings({ autoReadResponses: val });
              }}
            />
          </View>

          <AppDivider />

          <View style={styles.settingRow}>
            <View style={styles.settingRowLeft}>
              <View style={[styles.settingIconWrap, styles.iconWrapPink]}>
                <Bot size={18} color={Palette.rose[500]} strokeWidth={2} />
              </View>
              <View style={styles.settingTextGroup}>
                <AppText style={styles.settingTitle}>
                  Hội thoại liên tục (Continuous Q&A)
                </AppText>
                <AppText style={styles.settingSubtitle}>
                  {t('evesense.voiceLab.conversationPreference')}
                </AppText>
              </View>
            </View>
            <AppSwitch
              value={voiceSettings.continuousConversation}
              onValueChange={val => {
                haptics.selection();
                setVoiceSettings({ continuousConversation: val });
              }}
            />
          </View>
        </AppCard>
      </View>

      {/* 4. SMART GESTURES */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Hand size={18} color={theme.primary} />
          <AppText style={styles.sectionTitle}>
            Cử Chỉ Thông Minh & Rung
          </AppText>
        </View>

        <AppCard surface="theme" variant="glass">
          <View style={styles.settingRow}>
            <View style={styles.settingRowLeft}>
              <View style={[styles.settingIconWrap, styles.iconWrapAmber]}>
                <Smartphone
                  size={18}
                  color={Palette.amber[600]}
                  strokeWidth={2}
                />
              </View>
              <View style={styles.settingTextGroup}>
                <AppText style={styles.settingTitle}>
                  Lắc máy để quét (Shake to Scan)
                </AppText>
                <AppText style={styles.settingSubtitle}>
                  {t('evesense.voiceLab.shakePreference')}
                </AppText>
              </View>
            </View>
            <AppSwitch
              value={gestureSettings.shakeToTrigger}
              onValueChange={val => {
                haptics.selection();
                setGestureSettings({ shakeToTrigger: val });
              }}
            />
          </View>

          {gestureSettings.shakeToTrigger && (
            <View style={styles.actionMappingBox}>
              <View style={styles.actionMappingHeader}>
                <AppText style={styles.actionMappingTitle}>
                  {t('evesense.voiceLab.mappingTitle')}
                </AppText>
                <AppBadge
                  label={
                    ACTION_NODE_OPTIONS.find(
                      a => a.id === gestureSettings.shakeAction,
                    )?.name || 'Chưa gán'
                  }
                  variant="primary"
                  size="sm"
                  shape="pill"
                />
              </View>
              <View style={styles.actionChipsWrap}>
                {ACTION_NODE_OPTIONS.map(opt => {
                  const isActive = gestureSettings.shakeAction === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      style={[
                        styles.actionChip,
                        isActive && styles.actionChipActive,
                      ]}
                      onPress={() => {
                        haptics.selection();
                        setGestureSettings({ shakeAction: opt.id });
                        showToast(`Đã gán Lắc máy -> ${opt.name}`);
                      }}
                    >
                      <AppText
                        style={[
                          styles.actionChipText,
                          isActive && styles.actionChipTextActive,
                        ]}
                      >
                        {opt.name}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={styles.actionMappingHeader}>
                <AppText style={styles.actionMappingTitle}>
                  {t('evesense.voiceLab.sensitivityTitle')}
                </AppText>
              </View>
              <View style={styles.sensitivityRow}>
                {SENSITIVITY_OPTIONS.map(s => {
                  const isActive = gestureSettings.shakeSensitivity === s.id;
                  return (
                    <TouchableOpacity
                      key={s.id}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      style={[
                        styles.sensitivityBtn,
                        isActive && styles.sensitivityBtnActive,
                      ]}
                      onPress={() => {
                        haptics.selection();
                        setGestureSettings({ shakeSensitivity: s.id });
                      }}
                    >
                      <AppText
                        style={[
                          styles.sensitivityText,
                          isActive && styles.sensitivityTextActive,
                        ]}
                      >
                        {s.label}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <AppDivider />

          <View style={styles.settingRow}>
            <View style={styles.settingRowLeft}>
              <View style={[styles.settingIconWrap, styles.iconWrapEmerald]}>
                <Hand size={18} color={theme.successText} strokeWidth={2} />
              </View>
              <View style={styles.settingTextGroup}>
                <AppText style={styles.settingTitle}>
                  Nhấp đúp khung ngắm (Double Tap)
                </AppText>
                <AppText style={styles.settingSubtitle}>
                  {t('evesense.voiceLab.doubleTapPreference')}
                </AppText>
              </View>
            </View>
            <AppSwitch
              value={gestureSettings.doubleTapViewfinder}
              onValueChange={val => {
                haptics.selection();
                setGestureSettings({ doubleTapViewfinder: val });
              }}
            />
          </View>

          {gestureSettings.doubleTapViewfinder && (
            <View style={styles.actionMappingBox}>
              <View style={styles.actionMappingHeader}>
                <AppText style={styles.actionMappingTitle}>
                  {t('evesense.voiceLab.mappingTitle')}
                </AppText>
                <AppBadge
                  label={
                    ACTION_NODE_OPTIONS.find(
                      a => a.id === gestureSettings.doubleTapAction,
                    )?.name || 'Chưa gán'
                  }
                  variant="success"
                  size="sm"
                  shape="pill"
                />
              </View>
              <View style={styles.actionChipsWrap}>
                {ACTION_NODE_OPTIONS.map(opt => {
                  const isActive = gestureSettings.doubleTapAction === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      style={[
                        styles.actionChip,
                        isActive && styles.actionChipActive,
                      ]}
                      onPress={() => {
                        haptics.selection();
                        setGestureSettings({ doubleTapAction: opt.id });
                        showToast(`Đã gán Chạm đúp -> ${opt.name}`);
                      }}
                    >
                      <AppText
                        style={[
                          styles.actionChipText,
                          isActive && styles.actionChipTextActive,
                        ]}
                      >
                        {opt.name}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <AppDivider />

          <View style={styles.settingRow}>
            <View style={styles.settingRowLeft}>
              <View style={[styles.settingIconWrap, styles.iconWrapBlue]}>
                <Mic size={18} color={Palette.primary[600]} strokeWidth={2} />
              </View>
              <View style={styles.settingTextGroup}>
                <AppText style={styles.settingTitle}>
                  {t('evesense.voiceLab.holdTitle')}
                </AppText>
                <AppText style={styles.settingSubtitle}>
                  {t('evesense.voiceLab.holdPreference')}
                </AppText>
              </View>
            </View>
            <AppSwitch
              value={gestureSettings.holdToTalk}
              onValueChange={val => {
                haptics.selection();
                setGestureSettings({ holdToTalk: val });
              }}
            />
          </View>

          {gestureSettings.holdToTalk && (
            <View style={styles.actionMappingBox}>
              <View style={styles.actionMappingHeader}>
                <AppText style={styles.actionMappingTitle}>
                  {t('evesense.voiceLab.mappingTitle')}
                </AppText>
                <AppBadge
                  label={
                    ACTION_NODE_OPTIONS.find(
                      a => a.id === gestureSettings.holdToTalkAction,
                    )?.name || 'Chưa gán'
                  }
                  variant="info"
                  size="sm"
                  shape="pill"
                />
              </View>
              <View style={styles.actionChipsWrap}>
                {ACTION_NODE_OPTIONS.map(opt => {
                  const isActive = gestureSettings.holdToTalkAction === opt.id;
                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.7}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      style={[
                        styles.actionChip,
                        isActive && styles.actionChipActive,
                      ]}
                      onPress={() => {
                        haptics.selection();
                        setGestureSettings({ holdToTalkAction: opt.id });
                        showToast(`Đã gán Push-to-Talk -> ${opt.name}`);
                      }}
                    >
                      <AppText
                        style={[
                          styles.actionChipText,
                          isActive && styles.actionChipTextActive,
                        ]}
                      >
                        {opt.name}
                      </AppText>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          <AppDivider />

          <View style={styles.settingRow}>
            <View style={styles.settingRowLeft}>
              <View style={[styles.settingIconWrap, styles.iconWrapViolet]}>
                <Activity
                  size={18}
                  color={Palette.violet[500]}
                  strokeWidth={2}
                />
              </View>
              <View style={styles.settingTextGroup}>
                <AppText style={styles.settingTitle}>
                  Rung không gian (Spatial Haptics)
                </AppText>
                <AppText style={styles.settingSubtitle}>
                  Phản hồi rung đa xung mô phỏng lực xúc giác Apple Taptic
                  Engine.
                </AppText>
              </View>
            </View>
            <AppSwitch
              value={gestureSettings.spatialHaptics}
              onValueChange={val => {
                haptics.selection();
                setGestureSettings({ spatialHaptics: val });
              }}
            />
          </View>
        </AppCard>
      </View>

      {/* 5. RESET BUTTON */}
      <AppButton
        title="Khôi phục mặc định cử chỉ & giọng nói"
        variant="ghost"
        size="md"
        leftIcon={<RotateCcw size={16} color={theme.textSecondary} />}
        onPress={handleResetAll}
      />
    </AppScreenLayout>
  );
};
