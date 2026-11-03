import React, { useRef, useState, useCallback, useMemo } from 'react';
import {
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  CalendarDays,
  Camera,
  Layers,
  MessageSquare,
  Mic,
  Package,
  Receipt,
  ScanLine,
  Sparkles,
  Zap,
  Smartphone,
  Hand,
} from 'lucide-react-native';
import {
  AppBadge,
  AppButton,
  AppCard,
  AppScreenLayout,
  AppText,
} from '@/components';
import { BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { dispatchTaskEvent } from '@/services/evesense';
import type {
  QuickTask,
  GestureTriggerAction,
  TriggerSource,
} from '@/types/evesense';
import { haptics } from '@/utils';
import type { EveSenseHomeScreenProps } from '@/navigation/types';
import { MultimodalDialogueSheet } from './components/MultimodalDialogueSheet';
import { createStyles } from './styles';

type SensingMode = 'expense' | 'inventory' | 'calendar' | 'field';

interface SensingProfile {
  id: SensingMode;
  label: string;
  icon: any;
  color: string;
  prompt: string;
  subPrompt: string;
  targetSystem: string;
}

export const EveSenseHomeScreen: React.FC<EveSenseHomeScreenProps> = ({
  navigation,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  const tasks = useAppStore(state => state.quickTasks);
  const gestureSettings = useAppStore(state => state.gestureSettings);
  const connections = useAppStore(state => state.connections);

  // Sensing Node State
  const [activeProfile, setActiveProfile] = useState<SensingMode>('expense');
  const [currentTriggerSource, setCurrentTriggerSource] = useState<TriggerSource>('manual_fab');
  const [isRecording, setIsRecording] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [selectedTask, setSelectedTask] = useState<QuickTask | null>(null);
  const [transmissionFeedback, setTransmissionFeedback] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
  }>({ type: 'idle', message: '' });
  const lastTapRef = useRef<number>(0);
  const recordingStartRef = useRef<number>(0);

  const profiles: SensingProfile[] = useMemo(
    () => [
      {
        id: 'expense',
        label: t('evesense.templates.expense.title', 'Hóa đơn / chi tiêu'),
        icon: Receipt,
        color: '#2563EB',
        prompt: t(
          'evesense.templates.expense.prompt',
          'Lia camera vào hóa đơn để quét OCR',
        ),
        subPrompt: t(
          'evesense.templates.expense.subPrompt',
          'AI tự động bóc tách số tiền & đối soát VAT',
        ),
        targetSystem: t(
          'evesense.templates.expense.targetSystem',
          'n8n Webhook → Google Sheets',
        ),
      },
      {
        id: 'inventory',
        label: t('evesense.templates.inventory.title', 'Ghi nhớ đồ vật'),
        icon: Package,
        color: '#059669',
        prompt: t(
          'evesense.templates.inventory.prompt',
          'Chụp đồ vật & giữ mic để nói vị trí cất',
        ),
        subPrompt: t(
          'evesense.templates.inventory.subPrompt',
          'Tự động lập chỉ mục bộ nhớ vật lý vào Notion',
        ),
        targetSystem: t(
          'evesense.templates.inventory.targetSystem',
          'n8n Webhook → Notion Database',
        ),
      },
      {
        id: 'calendar',
        label: t('evesense.templates.calendar.title', 'Thêm lịch hẹn'),
        icon: CalendarDays,
        color: '#7C3AED',
        prompt: t(
          'evesense.templates.calendar.prompt',
          'Chụp thư mời hoặc nói nội dung cuộc hẹn',
        ),
        subPrompt: t(
          'evesense.templates.calendar.subPrompt',
          'Bóc tách ngày giờ và thêm vào Google Calendar',
        ),
        targetSystem: t(
          'evesense.templates.calendar.targetSystem',
          'Trên thiết bị → Calendar App',
        ),
      },
      {
        id: 'field',
        label: t('evesense.templates.field.title', 'Sự cố hiện trường'),
        icon: Zap,
        color: '#D97706',
        prompt: t(
          'evesense.templates.field.prompt',
          'Lắc mạnh máy hoặc chụp nhanh sự cố khẩn cấp',
        ),
        subPrompt: t(
          'evesense.templates.field.subPrompt',
          'Gửi báo cáo kèm vị trí GPS đến trạm chỉ huy',
        ),
        targetSystem: t(
          'evesense.templates.field.targetSystem',
          'Gateway E2EE → Slack / Email Cứu nạn',
        ),
      },
    ],
    [t],
  );

  const currentProfile = useMemo(
    () => profiles.find(p => p.id === activeProfile) || profiles[0],
    [activeProfile, profiles],
  );

  const boundConnection = useMemo(() => {
    return connections.find(c => c.provider === 'make') || connections[0];
  }, [connections]);

  const destinationLabel = useMemo(() => {
    if (!boundConnection) return currentProfile.targetSystem;
    if (boundConnection.provider === 'make') return 'Make.com Scenario';
    if (boundConnection.provider === 'n8n') return 'n8n Automation Flow';
    if (boundConnection.provider === 'gateway') return 'Trạm Gateway E2EE';
    if (boundConnection.provider === 'device') return 'Lưu Trữ Thiết Bị Cục Bộ';
    return boundConnection.name || currentProfile.targetSystem;
  }, [boundConnection, currentProfile.targetSystem]);

  const triggerActionNode = useCallback(
    (action: GestureTriggerAction | SensingMode, source: TriggerSource = 'manual_fab') => {
      let matchedMode: SensingMode = 'expense';
      if (action === 'task_expense' || action === 'expense') matchedMode = 'expense';
      else if (action === 'task_inventory' || action === 'inventory') matchedMode = 'inventory';
      else if (action === 'calendar') matchedMode = 'calendar';
      else if (action === 'task_field' || action === 'field') matchedMode = 'field';
      else if (action === 'quick_capture') matchedMode = activeProfile;

      setActiveProfile(matchedMode);
      setCurrentTriggerSource(source);

      const virtualTask: QuickTask = {
        id: `virtual-${matchedMode}`,
        templateId: matchedMode === 'field' ? 'expense' : matchedMode,
        templateVersion: 1,
        name: currentProfile.label,
        pinned: false,
        reviewBeforeRun: true,
        includeNote: true,
        feedbackEnabled: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setSelectedTask(virtualTask);
      setTransmissionFeedback({ type: 'idle', message: '' });
      setConfirmationVisible(true);
    },
    [activeProfile, currentProfile.label],
  );

  const handleDoubleTapViewfinder = useCallback(() => {
    const now = Date.now();
    const DOUBLE_TAP_DELAY = 350;
    if (now - lastTapRef.current < DOUBLE_TAP_DELAY) {
      haptics.heavy();
      triggerActionNode(gestureSettings.doubleTapAction, 'double_tap');
    } else {
      lastTapRef.current = now;
      haptics.selection();
    }
  }, [gestureSettings.doubleTapAction, triggerActionNode]);

  const handleTestShake = useCallback(() => {
    haptics.heavy();
    triggerActionNode(gestureSettings.shakeAction, 'shake_gesture');
  }, [gestureSettings.shakeAction, triggerActionNode]);

  const handlePressInMic = useCallback(() => {
    recordingStartRef.current = Date.now();
    setIsRecording(true);
    haptics.medium();
  }, []);

  const handlePressOutMic = useCallback(() => {
    const duration = Date.now() - recordingStartRef.current;
    setIsRecording(false);
    haptics.medium();

    if (duration > 300) {
      triggerActionNode(activeProfile, 'push_to_talk');
    }
  }, [activeProfile, triggerActionNode]);

  const handleConfirmTransmission = useCallback(
    async (note?: string, imageUri?: string) => {
      if (!selectedTask || !boundConnection) return;
      setIsTransmitting(true);
      setTransmissionFeedback({ type: 'idle', message: '' });

      try {
        const result = await dispatchTaskEvent(
          boundConnection,
          selectedTask,
          {
            note,
            imageUri,
            triggerSource: currentTriggerSource,
            sensorContext: {
              motion:
                currentTriggerSource === 'shake_gesture'
                  ? 'shake_detected'
                  : currentTriggerSource === 'double_tap'
                  ? 'double_tap'
                  : 'stationary',
              batteryLevel: 98,
              hapticFeedback: true,
            },
            data: {
              category: selectedTask.templateId,
              profileId: activeProfile,
              destination: destinationLabel,
            },
          },
        );

        if (result.success) {
          haptics.success();
          setTransmissionFeedback({
            type: 'success',
            message: result.message || 'Truyền tải thành công qua Action Node!',
          });
        } else {
          haptics.warning();
          setTransmissionFeedback({
            type: 'error',
            message: result.message || 'Không thể gửi gói tin. Vui lòng kiểm tra kết nối.',
          });
        }
      } catch (err: unknown) {
        haptics.error();
        const msg = err instanceof Error ? err.message : 'Lỗi ngoại lệ khi phát sóng';
        setTransmissionFeedback({ type: 'error', message: msg });
      } finally {
        setIsTransmitting(false);
      }
    },
    [selectedTask, boundConnection, currentTriggerSource, activeProfile, destinationLabel],
  );

  const ActiveIcon = currentProfile.icon;

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentContainer}
      header={{
        title: t('evesense.brand', 'EveSense AI'),
        subtitle: t('evesense.hubTitle', 'Tác vụ nhanh'),
        leftAction: (
          <View
            style={[
              styles.headerBrandBadge,
              { backgroundColor: `${theme.primary}18` },
            ]}
          >
            <Sparkles size={18} color={theme.primary} strokeWidth={2.2} />
          </View>
        ),
        rightAction: (
          <TouchableOpacity
            testID="open-template-library"
            accessibilityLabel={t('evesense.templatesTitle', 'Mẫu tác vụ')}
            onPress={() => navigation.navigate('TemplateLibrary')}
            activeOpacity={0.7}
          >
            <AppBadge
              label={t('evesense.statusLive', 'Trực tiếp')}
              variant="success"
              size="sm"
              shape="pill"
              icon={<View style={styles.liveDot} />}
            />
          </TouchableOpacity>
        ),
      }}
    >
      {/* 1. TOP PROFILE MODE SELECTOR (Tối Giản & Trực Quan) */}
      <View style={styles.profileScrollContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.profileScroll}
        >
          {profiles.map(p => {
            const isSelected = activeProfile === p.id;
            const PIcon = p.icon;
            return (
              <TouchableOpacity
                key={p.id}
                activeOpacity={0.7}
                onPress={() => {
                  haptics.selection();
                  setActiveProfile(p.id);
                }}
                style={[
                  styles.modeChip,
                  isSelected && {
                    backgroundColor: p.color,
                    borderColor: p.color,
                  },
                ]}
              >
                <PIcon
                  size={15}
                  color={isSelected ? '#FFFFFF' : p.color}
                  strokeWidth={2.2}
                />
                <AppText
                  style={[
                    styles.modeChipText,
                    isSelected && styles.modeChipActiveText,
                  ]}
                >
                  {p.label}
                </AppText>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. HERO SENSING CANVAS (Nhiều Diện Tích & Trọn Vẹn Nhất) */}
      <AppCard surface="theme" variant="glass" style={styles.heroCanvasCard}>
        {/* Canvas Header */}
        <View style={styles.canvasHeader}>
          <View style={styles.canvasHeaderLeft}>
            <ScanLine size={16} color={currentProfile.color} strokeWidth={2.2} />
            <AppText style={[styles.canvasHeaderTitle, { color: currentProfile.color }]}>
              {currentProfile.label}
            </AppText>
          </View>
          <AppBadge
            label="1-Chạm Thu Nhận"
            variant="neutral"
            size="sm"
            shape="pill"
          />
        </View>

        {/* Viewfinder Lens */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleDoubleTapViewfinder}
          style={styles.viewfinder}
        >
          {/* 4-Corner Camera Reticle */}
          <View style={[styles.cornerTL, { borderColor: currentProfile.color }]} />
          <View style={[styles.cornerTR, { borderColor: currentProfile.color }]} />
          <View style={[styles.cornerBL, { borderColor: currentProfile.color }]} />
          <View style={[styles.cornerBR, { borderColor: currentProfile.color }]} />

          {/* Center Focus Target */}
          <View style={styles.viewfinderCenter}>
            <View
              style={[
                styles.heroIconTile,
                {
                  backgroundColor: `${currentProfile.color}15`,
                  borderColor: `${currentProfile.color}35`,
                },
              ]}
            >
              <ActiveIcon size={32} color={currentProfile.color} strokeWidth={2.2} />
            </View>
            <AppText style={styles.heroPrompt}>
              {currentProfile.prompt}
            </AppText>
            <AppText style={styles.heroSubPrompt}>
              {currentProfile.subPrompt}
            </AppText>

            {/* Destination Pill */}
            <View style={styles.destinationPill}>
              <Sparkles size={11} color={theme.primary} strokeWidth={2} />
              <AppText style={styles.destinationText}>
                {destinationLabel}
              </AppText>
            </View>
          </View>
        </TouchableOpacity>

        {/* Sensor Macro Hints */}
        <View style={styles.gestureHintsRow}>
          <View style={styles.gestureHintPill}>
            <Hand size={12} color={theme.textSecondary} strokeWidth={2} />
            <AppText style={styles.gestureHintText}>
              Chạm đúp: Đối thoại
            </AppText>
          </View>

          <TouchableOpacity
            activeOpacity={0.7}
            style={styles.shakeTestBtn}
            onPress={handleTestShake}
          >
            <Smartphone size={12} color={isDark ? '#FBBF24' : '#B45309'} strokeWidth={2} />
            <AppText style={styles.shakeTestText}>
              Lắc máy để quét
            </AppText>
          </TouchableOpacity>
        </View>

        {/* Multimodal Action Dock (Chân trang thu nhận) */}
        <View style={styles.actionDock}>
          <AppButton
            title="Chụp ảnh & Quét ngay"
            variant="primary"
            size="lg"
            borderRadius={BorderRadius.pill}
            leftIcon={<Camera size={20} color="#FFFFFF" strokeWidth={2.2} />}
            style={styles.mainScanBtn}
            textStyle={styles.mainScanBtnText}
            onPress={() => triggerActionNode(activeProfile as GestureTriggerAction, 'manual_fab')}
          />

          {/* Press-to-Talk Mic */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPressIn={handlePressInMic}
            onPressOut={handlePressOutMic}
            style={[
              styles.circularActionBtn,
              isRecording && styles.circularActionBtnActive,
            ]}
            accessibilityLabel="Nhấn giữ để nói"
          >
            <Mic
              size={22}
              color={isRecording ? '#EF4444' : theme.text}
              strokeWidth={2.2}
            />
          </TouchableOpacity>

          {/* Multimodal Copilot Dialogue Trigger */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => triggerActionNode(activeProfile as GestureTriggerAction, 'quick_chip')}
            style={styles.circularActionBtn}
            accessibilityLabel="Mở đối thoại AI"
          >
            <MessageSquare size={20} color={theme.primary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>
      </AppCard>

      {/* CONFIGURED CUSTOM TASKS (Chỉ xuất hiện khi người dùng đã lưu tác vụ tùy biến) */}
      {tasks.length > 0 && (
        <View style={styles.savedTasksSection}>
          <View style={styles.savedTasksHeaderRow}>
            <View style={styles.savedTasksTitleRow}>
              <Layers size={16} color={theme.primary} strokeWidth={2} />
              <AppText variant="h3" style={styles.savedTasksTitle}>
                {t('evesense.tasksListTitle', 'Tác vụ đã cấu hình')}
              </AppText>
            </View>
            <AppBadge
              label={`${tasks.length}`}
              variant="neutral"
              size="sm"
              shape="pill"
            />
          </View>

          <View style={styles.savedTasksList}>
            {tasks.map(task => {
              return (
                <AppCard
                  key={task.id}
                  surface="theme"
                  variant="glass"
                  style={styles.savedTaskCard}
                >
                  <View style={styles.savedTaskContent}>
                    <View style={styles.savedTaskInfo}>
                      <AppText variant="title" style={styles.savedTaskName}>
                        {task.name}
                      </AppText>
                      <AppText
                        color={theme.textSecondary}
                        style={styles.savedTaskDesc}
                      >
                        {t(`evesense.templates.${task.templateId}.title`, task.templateId)}
                      </AppText>
                    </View>
                    <View style={styles.savedTaskActions}>
                      <AppButton
                        title={t('evesense.editTask', 'Cấu hình')}
                        variant="tonal"
                        size="sm"
                        borderRadius={BorderRadius.pill}
                        testID={`edit-task-${task.id}`}
                        onPress={() =>
                          navigation.navigate('QuickTaskEditor', {
                            templateId: task.templateId,
                            taskId: task.id,
                          })
                        }
                      />
                    </View>
                  </View>
                </AppCard>
              );
            })}
          </View>
        </View>
      )}

      {/* 3. MULTIMODAL AI INTERACTIVE DIALOGUE SHEET */}
      <MultimodalDialogueSheet
        visible={confirmationVisible}
        onClose={() => {
          if (!isTransmitting) {
            setConfirmationVisible(false);
            setTransmissionFeedback({ type: 'idle', message: '' });
          }
        }}
        selectedTask={selectedTask}
        activeProfileLabel={currentProfile.label}
        activeProfileColor={currentProfile.color}
        boundConnection={boundConnection}
        destinationLabel={destinationLabel}
        triggerSource={currentTriggerSource}
        onConfirmDispatch={handleConfirmTransmission}
        isTransmitting={isTransmitting}
        transmissionFeedback={transmissionFeedback}
      />
    </AppScreenLayout>
  );
};
