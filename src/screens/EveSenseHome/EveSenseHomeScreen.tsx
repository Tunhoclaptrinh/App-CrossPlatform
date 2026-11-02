import React, { useRef, useState, useCallback, useMemo } from 'react';
import {
  ActivityIndicator,
  View,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Camera,
  ChevronRight,
  Layers,
  LayoutGrid,
  Mic,
  Package,
  Pin,
  PinOff,
  Plus,
  Receipt,
  ScanLine,
  Send,
  Sparkles,
  Zap,
} from 'lucide-react-native';
import {
  AppBadge,
  AppBottomSheet,
  AppButton,
  AppCard,
  AppChip,
  AppDivider,
  AppScreenLayout,
  AppText,
} from '@/components';
import { BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { dispatchTaskEvent } from '@/services/evesense';
import type { QuickTask } from '@/types/evesense';
import { haptics } from '@/utils';
import type { EveSenseHomeScreenProps } from '@/navigation/types';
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
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const connections = useAppStore(state => state.connections);

  // Sensing Node State
  const [activeProfile, setActiveProfile] = useState<SensingMode>('expense');
  const [isRecording, setIsRecording] = useState(false);
  const [confirmationVisible, setConfirmationVisible] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [selectedTask, setSelectedTask] = useState<QuickTask | null>(null);
  const [transmissionFeedback, setTransmissionFeedback] = useState<{
    type: 'idle' | 'success' | 'error';
    message: string;
  }>({ type: 'idle', message: '' });
  const [managing, setManaging] = useState(false);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const [writeError, setWriteError] = useState(false);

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
          'AI tự động bóc tách số tiền & lưu Google Sheets',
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
          'Chụp đồ vật & giữ nút để nói vị trí cất',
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
          'Chụp mã lỗi máy móc & mô tả sự cố',
        ),
        subPrompt: t(
          'evesense.templates.field.subPrompt',
          'Tự động tạo phiếu bảo trì trên Jira / Slack',
        ),
        targetSystem: t(
          'evesense.templates.field.targetSystem',
          'n8n Webhook → Jira Ticket',
        ),
      },
    ],
    [t],
  );

  const currentProfile = useMemo(
    () => profiles.find(p => p.id === activeProfile) || profiles[0],
    [profiles, activeProfile],
  );

  const boundConnection = useMemo(() => {
    if (selectedTask?.connectionId) {
      return connections.find(c => c.id === selectedTask.connectionId);
    }
    return undefined;
  }, [selectedTask, connections]);

  const destinationLabel = useMemo(() => {
    if (boundConnection) {
      const providerUpper =
        boundConnection.provider === 'custom'
          ? 'Webhook'
          : boundConnection.provider === 'gateway'
          ? `GATEWAY${boundConnection.encryptionEnabled ? ' • E2EE' : ''}`
          : boundConnection.provider.toUpperCase();
      return `${boundConnection.name} (${providerUpper})`;
    }
    if (selectedTask) {
      return t('evesense.connections.device', 'Trên thiết bị (Cục bộ)');
    }
    return currentProfile.targetSystem;
  }, [boundConnection, selectedTask, currentProfile, t]);

  const handleRunTask = useCallback((task: QuickTask) => {
    haptics.medium();
    setSelectedTask(task);
    setTransmissionFeedback({ type: 'idle', message: '' });
    setConfirmationVisible(true);
  }, []);

  // Handle Quick Trigger: Tap (Camera) or Hold (Voice)
  const handleQuickCapture = useCallback(() => {
    haptics.medium();
    setSelectedTask(null);
    setTransmissionFeedback({ type: 'idle', message: '' });
    setConfirmationVisible(true);
  }, []);

  const handleVoiceToggle = useCallback(() => {
    haptics.heavy();
    setIsRecording(prev => !prev);
    if (!isRecording) {
      setTimeout(() => {
        setIsRecording(false);
        setSelectedTask(null);
        setTransmissionFeedback({ type: 'idle', message: '' });
        setConfirmationVisible(true);
      }, 2000);
    }
  }, [isRecording]);

  const handleConfirmTransmission = useCallback(async () => {
    setIsTransmitting(true);
    setTransmissionFeedback({ type: 'idle', message: '' });

    const taskToRun: QuickTask = selectedTask || {
      id: `virtual-${currentProfile.id}`,
      templateId: currentProfile.id === 'field' ? 'expense' : currentProfile.id,
      templateVersion: 1,
      name: currentProfile.label,
      pinned: false,
      reviewBeforeRun: false,
      includeNote: true,
      feedbackEnabled: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      const result = await dispatchTaskEvent(boundConnection, taskToRun, {
        note: `Triggered via EveSense Hub (${currentProfile.label})`,
        capturedAt: new Date().toISOString(),
      });

      if (result.success) {
        haptics.success();
        setTransmissionFeedback({
          type: 'success',
          message:
            result.message ||
            t('evesense.connections.dispatchSuccess', 'Gửi sự kiện thành công'),
        });
        setTimeout(() => {
          setIsTransmitting(false);
          setConfirmationVisible(false);
          setTransmissionFeedback({ type: 'idle', message: '' });
        }, 1200);
      } else {
        haptics.error();
        setTransmissionFeedback({
          type: 'error',
          message:
            result.message ||
            t('evesense.connections.dispatchFailed', 'Gửi sự kiện thất bại'),
        });
        setIsTransmitting(false);
      }
    } catch (err: unknown) {
      haptics.error();
      const message =
        err instanceof Error
          ? err.message
          : t('evesense.connections.dispatchFailed', 'Gửi sự kiện thất bại');
      setTransmissionFeedback({
        type: 'error',
        message,
      });
      setIsTransmitting(false);
    }
  }, [selectedTask, currentProfile, boundConnection, t]);

  const update = async (operation: () => Promise<void>) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setWriteError(false);
    try {
      await operation();
    } catch {
      setWriteError(true);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const ActiveIcon = currentProfile.icon;

  return (
    <AppScreenLayout
      surface="theme"
      bottomInset={false}
      contentContainerStyle={styles.contentContainer}
      header={{
        title: t('evesense.hubTitle'),
        subtitle: t('evesense.nodeReady', 'Node Sẵn Sàng'),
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
        leftContainerStyle: styles.headerLeftContainer,
        rightAction: (
          <AppBadge
            label={t('evesense.statusLive', 'Trực tiếp')}
            variant="success"
            size="sm"
            shape="pill"
            icon={<View style={styles.liveDot} />}
          />
        ),
      }}
    >
      {/* 2. SMART MULTIMODAL CAPTURE VIEWPORT (Apple Liquid Glass) */}
      <AppCard surface="theme" variant="glass" style={styles.viewportCard}>
        <View style={styles.viewportHeader}>
          <View style={styles.viewportHeaderLeft}>
            <ScanLine size={15} color={theme.primary} strokeWidth={2} />
            <AppText style={styles.nodeTag}>
              {t('evesense.sensorLink', 'MẮT XÍCH CẢM BIẾN THỊ GIÁC')}
            </AppText>
          </View>
          <AppBadge
            label={t('evesense.oneTapCapture', '1-CHẠM THU NHẬN')}
            variant="success"
            size="sm"
          />
        </View>

        {/* Viewfinder with Laser Corner Frame */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={handleQuickCapture}
          style={styles.viewfinder}
        >
          <View style={styles.cornerTL} />
          <View style={styles.cornerTR} />
          <View style={styles.cornerBL} />
          <View style={styles.cornerBR} />

          <View style={styles.viewfinderCenter}>
            <View style={styles.viewfinderIconCircle}>
              {isRecording ? (
                <Mic size={24} color="#EF4444" strokeWidth={2.2} />
              ) : (
                <ActiveIcon
                  size={24}
                  color={currentProfile.color}
                  strokeWidth={2}
                />
              )}
            </View>
            <AppText style={styles.viewfinderPrompt} numberOfLines={2}>
              {isRecording
                ? t(
                    'evesense.listeningContext',
                    'Đang lắng nghe mô tả ngữ cảnh...',
                  )
                : currentProfile.prompt}
            </AppText>
            <AppText
              style={styles.viewfinderSubPrompt}
              color={theme.textSecondary}
              numberOfLines={2}
            >
              {currentProfile.subPrompt}
            </AppText>
          </View>
        </TouchableOpacity>

        {/* Profile Carousel (Quick Mode Switching via Base AppChip) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.profileScroll}
        >
          {profiles.map(p => {
            const isSelected = p.id === activeProfile;
            const Icon = p.icon;
            return (
              <AppChip
                key={p.id}
                label={p.label}
                selected={isSelected}
                size="sm"
                icon={
                  <Icon
                    size={14}
                    color={isSelected ? theme.primary : theme.textSecondary}
                    strokeWidth={2}
                  />
                }
                onPress={() => {
                  haptics.selection();
                  setActiveProfile(p.id);
                }}
              />
            );
          })}
        </ScrollView>

        <AppDivider />

        {/* Multimodal Trigger Bar */}
        <View style={styles.triggerBar}>
          <AppButton
            title={t('evesense.captureScan', 'Chụp ảnh quét')}
            leftIcon={<Camera size={16} color="#FFFFFF" />}
            variant="primary"
            size="md"
            borderRadius={BorderRadius.pill}
            style={styles.triggerActionBtn}
            onPress={handleQuickCapture}
          />

          <View style={styles.orbTriggerContainer}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleVoiceToggle}
              style={[
                styles.orbTrigger,
                isRecording && styles.orbTriggerActive,
              ]}
            >
              <Mic
                size={20}
                color={isRecording ? '#EF4444' : theme.text}
                strokeWidth={2}
              />
            </TouchableOpacity>
          </View>

          <AppButton
            title={t('evesense.templatesTitle', 'Mẫu tác vụ')}
            testID="open-template-library"
            leftIcon={<Plus size={16} color={theme.primary} />}
            variant="tonal"
            size="md"
            borderRadius={BorderRadius.pill}
            style={styles.triggerActionBtn}
            onPress={() => navigation.navigate('TemplateLibrary')}
          />
        </View>
      </AppCard>

      {/* 3. SAVED QUICK TASKS OR STARTER PRESETS */}
      {hydration === 'loading' && (
        <ActivityIndicator
          accessibilityLabel={t('common.loading')}
          color={theme.primary}
        />
      )}

      {hydration === 'error' && (
        <AppCard surface="theme" variant="glass" gap="md">
          <AppText accessibilityRole="alert">{t('evesense.loadError')}</AppText>
          <AppButton
            title={t('evesense.retryLoad')}
            borderRadius={BorderRadius.pill}
            onPress={() => useAppStore.persist.rehydrate()}
          />
        </AppCard>
      )}

      {writeError && (
        <AppText accessibilityRole="alert" style={styles.errorText}>
          {t('evesense.storageError')}
        </AppText>
      )}

      {/* IF USER HAS SAVED QUICK TASKS */}
      {hydration === 'ready' && tasks.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Layers size={16} color={theme.primary} strokeWidth={2} />
              <AppText variant="h3">
                {t('evesense.quickTasksTitle', 'Tác vụ thường dùng')}
              </AppText>
            </View>
            <AppButton
              title={t(managing ? 'evesense.done' : 'evesense.organize')}
              variant={managing ? 'primary' : 'tonal'}
              size="sm"
              borderRadius={BorderRadius.pill}
              onPress={() => setManaging(!managing)}
              disabled={busy}
            />
          </View>

          {tasks.map((task, index) => {
            const Icon =
              task.templateId === 'expense'
                ? Receipt
                : task.templateId === 'inventory'
                ? Package
                : CalendarDays;
            const taskColor =
              task.templateId === 'expense'
                ? '#2563EB'
                : task.templateId === 'inventory'
                ? '#059669'
                : '#7C3AED';
            return (
              <AppCard
                key={task.id}
                surface="theme"
                variant="glass"
                style={styles.taskCard}
              >
                <View style={styles.taskRow}>
                  <TouchableOpacity
                    style={styles.taskLeft}
                    activeOpacity={0.7}
                    testID={`edit-task-${task.id}`}
                    onPress={() =>
                      navigation.navigate('QuickTaskEditor', {
                        templateId: task.templateId,
                        taskId: task.id,
                      })
                    }
                  >
                    <View
                      style={[
                        styles.flatIconBadge,
                        { backgroundColor: `${taskColor}14` },
                      ]}
                    >
                      <Icon size={20} color={taskColor} strokeWidth={2} />
                    </View>
                    <View style={styles.taskMeta}>
                      <AppText style={styles.taskTitle}>{task.name}</AppText>
                      <View style={styles.taskSubtitleRow}>
                        <AppText
                          style={styles.taskSubtitle}
                          color={theme.textSecondary}
                        >
                          {t(`evesense.templates.${task.templateId}.title`)}
                        </AppText>
                        {task.connectionId ? (
                          <AppBadge
                            label={
                              connections.find(c => c.id === task.connectionId)
                                ?.provider.toUpperCase() || 'WEBHOOK'
                            }
                            variant="info"
                            size="sm"
                            shape="pill"
                          />
                        ) : null}
                      </View>
                    </View>
                  </TouchableOpacity>

                  <AppButton
                    title={t('evesense.run', 'Chạy')}
                    size="sm"
                    variant="tonal"
                    borderRadius={BorderRadius.pill}
                    leftIcon={<Zap size={14} />}
                    onPress={() => handleRunTask(task)}
                  />
                </View>

                {managing && (
                  <View style={styles.taskActions}>
                    <AppButton
                      title={t(task.pinned ? 'evesense.unpin' : 'evesense.pin')}
                      size="sm"
                      variant="ghost"
                      borderRadius={BorderRadius.pill}
                      leftIcon={
                        task.pinned ? <PinOff size={14} /> : <Pin size={14} />
                      }
                      disabled={busy}
                      onPress={() =>
                        update(() =>
                          useAppStore
                            .getState()
                            .setQuickTaskPinned(task.id, !task.pinned),
                        )
                      }
                    />
                    <View style={styles.sectionTitleRow}>
                      <AppButton
                        leftIcon={<ArrowUp size={14} />}
                        size="sm"
                        variant="ghost"
                        borderRadius={BorderRadius.pill}
                        disabled={busy || index === 0}
                        onPress={() =>
                          update(() =>
                            useAppStore.getState().moveQuickTask(task.id, -1),
                          )
                        }
                      />
                      <AppButton
                        leftIcon={<ArrowDown size={14} />}
                        size="sm"
                        variant="ghost"
                        borderRadius={BorderRadius.pill}
                        disabled={busy || index === tasks.length - 1}
                        onPress={() =>
                          update(() =>
                            useAppStore.getState().moveQuickTask(task.id, 1),
                          )
                        }
                      />
                    </View>
                  </View>
                )}
              </AppCard>
            );
          })}
        </View>
      )}

      {/* IF NO SAVED TASKS: SHOW HIGH-VALUE PLUG-AND-PLAY PRESETS */}
      {hydration === 'ready' && tasks.length === 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <LayoutGrid size={16} color={theme.primary} strokeWidth={2} />
              <AppText variant="h3">
                {t('evesense.availableTemplates', 'Mẫu sẵn sàng sử dụng')}
              </AppText>
            </View>
            <AppButton
              title={t('evesense.exploreMore', 'Khám phá thêm')}
              variant="ghost"
              size="sm"
              borderRadius={BorderRadius.pill}
              onPress={() => navigation.navigate('TemplateLibrary')}
            />
          </View>

          <View style={styles.presetGrid}>
            {profiles.slice(0, 3).map(preset => {
              const Icon = preset.icon;
              return (
                <AppCard
                  key={preset.id}
                  surface="theme"
                  variant="glass"
                  style={styles.presetCard}
                  onPress={() => {
                    haptics.light();
                    setActiveProfile(preset.id);
                  }}
                >
                  <View style={styles.presetCardTop}>
                    <View style={styles.presetCardLeft}>
                      <View
                        style={[
                          styles.flatIconBadge,
                          { backgroundColor: `${preset.color}14` },
                        ]}
                      >
                        <Icon size={20} color={preset.color} strokeWidth={2} />
                      </View>
                      <View style={styles.taskMeta}>
                        <AppText style={styles.taskTitle}>
                          {preset.label}
                        </AppText>
                        <AppText
                          style={styles.taskSubtitle}
                          color={theme.textSecondary}
                        >
                          {preset.targetSystem}
                        </AppText>
                      </View>
                    </View>
                    <ChevronRight size={16} color={theme.textSecondary} />
                  </View>
                </AppCard>
              );
            })}
          </View>
        </View>
      )}

      {/* 4. DYNAMIC CONFIRMATION SHEET (Khung xác thực ngược khi có tín hiệu IO) */}
      <AppBottomSheet
        visible={confirmationVisible}
        onClose={() => {
          if (!isTransmitting) {
            setConfirmationVisible(false);
            setTransmissionFeedback({ type: 'idle', message: '' });
          }
        }}
        title={t('evesense.confirmationTitle', 'Xác nhận dữ liệu thu nhận')}
        subtitle={t('evesense.processingChannel', {
          channel: destinationLabel,
          defaultValue: `Kênh xử lý: ${destinationLabel}`,
        })}
      >
        <View style={styles.sheetContent}>
          <View style={styles.sheetPreviewBox}>
            <View style={styles.sheetRow}>
              <AppText style={styles.sheetLabel} color={theme.textSecondary}>
                {selectedTask
                  ? t('evesense.nameLabel', 'Tên tác vụ:')
                  : t('evesense.sensingMode', 'Chế độ cảm biến:')}
              </AppText>
              <AppBadge
                label={selectedTask ? selectedTask.name : currentProfile.label}
                variant="primary"
                size="sm"
              />
            </View>

            <View style={styles.sheetRow}>
              <AppText style={styles.sheetLabel} color={theme.textSecondary}>
                {t('evesense.connections.destination', 'Đích tự động hóa:')}
              </AppText>
              <AppBadge
                label={destinationLabel}
                variant={boundConnection ? 'info' : 'neutral'}
                size="sm"
              />
            </View>

            <View style={styles.sheetRow}>
              <AppText style={styles.sheetLabel} color={theme.textSecondary}>
                {t('evesense.extractedTarget', 'Mục tiêu trích xuất:')}
              </AppText>
              <AppText style={styles.sheetValue}>
                {selectedTask
                  ? selectedTask.name
                  : activeProfile === 'expense'
                  ? 'Hóa đơn 145,000 đ (Ăn trưa & Cà phê)'
                  : activeProfile === 'inventory'
                  ? 'Hợp đồng bảo hiểm → Tủ phòng khách'
                  : 'Họp kỹ thuật dự án → 14:00 Thứ Tư'}
              </AppText>
            </View>

            <View style={styles.sheetRow}>
              <AppText style={styles.sheetLabel} color={theme.textSecondary}>
                {t('evesense.recordedAt', 'Thời gian ghi nhận:')}
              </AppText>
              <AppText style={styles.sheetValue}>
                {t('evesense.justNowVerified', 'Vừa xong (Tất định 100%)')}
              </AppText>
            </View>
          </View>

          {transmissionFeedback.type !== 'idle' && (
            <AppBadge
              label={transmissionFeedback.message}
              variant={transmissionFeedback.type === 'success' ? 'success' : 'error'}
              size="md"
            />
          )}

          <View style={styles.sheetActions}>
            <AppButton
              title={t('common.cancel', 'Hủy bỏ')}
              variant="outline"
              size="md"
              borderRadius={BorderRadius.pill}
              style={styles.triggerActionBtn}
              disabled={isTransmitting}
              onPress={() => {
                setConfirmationVisible(false);
                setTransmissionFeedback({ type: 'idle', message: '' });
              }}
            />
            <AppButton
              title={
                isTransmitting
                  ? t('evesense.sending', 'Đang gửi...')
                  : t('evesense.confirmSend', 'Xác nhận gửi')
              }
              variant="primary"
              size="md"
              borderRadius={BorderRadius.pill}
              leftIcon={
                isTransmitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={15} color="#FFFFFF" />
                )
              }
              style={styles.triggerActionBtn}
              disabled={isTransmitting}
              onPress={handleConfirmTransmission}
            />
          </View>
        </View>
      </AppBottomSheet>
    </AppScreenLayout>
  );
};
