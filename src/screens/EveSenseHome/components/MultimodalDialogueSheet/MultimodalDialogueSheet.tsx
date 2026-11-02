import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Animated,
} from 'react-native';
import {
  Mic,
  ArrowUp,
  ShieldCheck,
  Bot,
  SendHorizontal,
  X,
  CornerDownRight,
} from 'lucide-react-native';
import {
  AppBottomSheet,
  AppText,
  AppBadge,
  AppButton,
} from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import { BorderRadius } from '@/constants/theme';
import type { AssistantMessage } from '@/types/evesense';
import { createStyles } from './styles';
import type { MultimodalDialogueSheetProps } from './types';

export const MultimodalDialogueSheet: React.FC<MultimodalDialogueSheetProps> = ({
  visible,
  onClose,
  selectedTask,
  activeProfileLabel,
  activeProfileColor: _activeProfileColor,
  boundConnection,
  destinationLabel,
  triggerSource = 'manual_fab',
  onConfirmDispatch,
  isTransmitting,
  transmissionFeedback,
}) => {
  const { theme, isDark } = useThemeMode();
  const styles = createStyles(theme, isDark);
  const voiceSettings = useAppStore(state => state.voiceSettings);

  const [inputQuestion, setInputQuestion] = useState('');
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);

  // Initial conversational messages
  const [messages, setMessages] = useState<AssistantMessage[]>([]);

  // Mini Waveform loop animation (Native Driver for 60fps performance)
  const miniWave1 = useRef(new Animated.Value(0.5)).current;
  const miniWave2 = useRef(new Animated.Value(1.0)).current;
  const miniWave3 = useRef(new Animated.Value(0.7)).current;
  const miniWave4 = useRef(new Animated.Value(1.2)).current;

  // Initialize dialogue thread when opening
  useEffect(() => {
    if (visible) {
      const taskTitle = selectedTask ? selectedTask.name : activeProfileLabel;
      const triggerBadgeText =
        triggerSource === 'shake_gesture'
          ? '⚡ Cảm biến gia tốc: Lắc máy'
          : triggerSource === 'double_tap'
          ? '👆 Cử chỉ: Chạm đúp khung ngắm'
          : triggerSource === 'push_to_talk'
          ? '🎙️ Cảm biến âm thanh: Push-to-Talk'
          : '📸 Nút thu nhận 1-chạm';

      const initialUserMsg: AssistantMessage = {
        id: `msg-user-init-${Date.now()}`,
        role: 'user',
        content: `Kích hoạt Action Node: "${taskTitle}" (${triggerBadgeText})`,
        timestamp: 'Vừa xong',
        multimodalType: 'image_ocr',
      };

      const initialAssistantMsg: AssistantMessage = {
        id: `msg-ai-init-${Date.now()}`,
        role: 'assistant',
        content: `EveSense đã sẵn sàng kích hoạt Action Node. Dữ liệu cảm biến & ngữ cảnh đã được đóng gói bảo mật và chuẩn bị chuyển tiếp tới ${destinationLabel}.`,
        timestamp: 'Vừa xong',
        multimodalType: 'task_result',
        quickReplies: [
          '⚡ Gửi ngay vào hệ thống',
          '📝 Thêm ghi chú: "Chi phí quý 4"',
          '🔒 Kiểm tra khóa mã hóa',
        ],
        metadata: {
          taskName: taskTitle,
          extractedAmount: taskTitle.toLowerCase().includes('hóa đơn') ? '185,000 đ' : undefined,
          extractedVendor: taskTitle.toLowerCase().includes('hóa đơn') ? 'Highlands Coffee' : undefined,
          destination: destinationLabel,
        },
      };

      setMessages([initialUserMsg, initialAssistantMsg]);
    }
  }, [visible, selectedTask, activeProfileLabel, destinationLabel, triggerSource]);

  // Waveform animation
  useEffect(() => {
    let loop: Animated.CompositeAnimation | null = null;
    if (visible || isVoiceRecording) {
      const createBar = (anim: Animated.Value, min: number, max: number, duration: number) =>
        Animated.loop(
          Animated.sequence([
            Animated.timing(anim, { toValue: max, duration, useNativeDriver: true }),
            Animated.timing(anim, { toValue: min, duration, useNativeDriver: true }),
          ]),
        );
      loop = Animated.parallel([
        createBar(miniWave1, 0.45, 1.15, 380),
        createBar(miniWave2, 0.55, 1.25, 430),
        createBar(miniWave3, 0.40, 1.10, 320),
        createBar(miniWave4, 0.50, 1.20, 390),
      ]);
      loop.start();
    }
    return () => loop?.stop();
  }, [visible, isVoiceRecording, miniWave1, miniWave2, miniWave3, miniWave4]);

  const handleSendQuestion = useCallback(() => {
    if (!inputQuestion.trim()) return;
    haptics.selection();

    const userText = inputQuestion.trim();
    setInputQuestion('');

    const newMsg: AssistantMessage = {
      id: `msg-user-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: 'Vừa xong',
      multimodalType: 'text',
    };

    setMessages(prev => [...prev, newMsg]);

    // Simulated Smart AI Assistant Reply
    setTimeout(() => {
      haptics.success();
      let aiReply = `Đã ghi nhận yêu cầu "${userText}". Tôi đã cập nhật ngữ cảnh tác vụ cho bạn.`;
      if (userText.toLowerCase().includes('ghi chú')) {
        aiReply = `Đã bổ sung ghi chú "${userText}" vào payload E2EE. Sẵn sàng phát tín hiệu!`;
      } else if (userText.toLowerCase().includes('mã hóa') || userText.toLowerCase().includes('e2ee')) {
        aiReply = `Trạng thái mã hóa: AES-256-GCM + Anti-Replay Nonce. Không ai ngoài bạn và Gateway có thể đọc được nội dung này.`;
      }

      const aiResponse: AssistantMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        content: aiReply,
        timestamp: 'Vừa xong',
        multimodalType: 'text',
        quickReplies: ['⚡ Xác nhận gửi ngay'],
      };

      setMessages(prev => [...prev, aiResponse]);
    }, 600);
  }, [inputQuestion]);

  const handleQuickReplyPress = useCallback(
    (reply: string) => {
      haptics.selection();
      if (reply.startsWith('⚡')) {
        onConfirmDispatch();
      } else {
        setInputQuestion(reply.replace(/^[^\w\s]+/, '').trim());
      }
    },
    [onConfirmDispatch],
  );

  const handleVoiceMicToggle = useCallback(() => {
    haptics.heavy();
    if (!isVoiceRecording) {
      setIsVoiceRecording(true);
      setTimeout(() => {
        setIsVoiceRecording(false);
        haptics.success();
        setInputQuestion('Ghi chú thêm: Tiếp đối tác dự án');
      }, 2500);
    } else {
      setIsVoiceRecording(false);
    }
  }, [isVoiceRecording]);

  return (
    <AppBottomSheet
      visible={visible}
      onClose={() => {
        if (!isTransmitting) {
          onClose();
        }
      }}
      title="Trợ Lý Thu Nhận & Hỏi Đáp AI"
      subtitle={`Kênh liên kết: ${destinationLabel}`}
    >
      <View style={styles.container}>
        {/* WAVEFORM AI STATUS HEADER */}
        <View style={styles.waveformHeader}>
          <View style={styles.waveformLeft}>
            <View style={styles.waveBarsGroup}>
              <Animated.View style={[styles.miniWaveBar, { transform: [{ scaleY: miniWave1 }] }]} />
              <Animated.View style={[styles.miniWaveBar, styles.miniWaveBarCyan, { transform: [{ scaleY: miniWave2 }] }]} />
              <Animated.View style={[styles.miniWaveBar, styles.miniWaveBarPink, { transform: [{ scaleY: miniWave3 }] }]} />
              <Animated.View style={[styles.miniWaveBar, { transform: [{ scaleY: miniWave4 }] }]} />
            </View>
            <AppText style={styles.aiPersonaLabel}>
              {voiceSettings.aiVoice === 'female_warm'
                ? 'Eve AI • Giọng Nữ Neural'
                : voiceSettings.aiVoice === 'male_deep'
                ? 'Eve AI • Giọng Nam Studio'
                : 'Eve AI • Synth Edge 2026'}
            </AppText>
          </View>

          <AppBadge
            label={boundConnection?.encryptionEnabled ? 'E2EE AES-256' : 'TLS Chuẩn'}
            variant="success"
            size="sm"
            shape="pill"
            icon={<ShieldCheck size={12} color="#10B981" />}
          />
        </View>

        {/* INTERACTIVE CONVERSATION THREAD */}
        <ScrollView
          style={styles.chatThread}
          contentContainerStyle={styles.chatThreadContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map(msg => {
            if (msg.role === 'user') {
              return (
                <View key={msg.id} style={styles.userBubble}>
                  <AppText style={styles.userBubbleText}>{msg.content}</AppText>
                  <AppText style={styles.userBubbleMeta}>{msg.timestamp}</AppText>
                </View>
              );
            }

            return (
              <View key={msg.id} style={styles.assistantBubble}>
                <View style={styles.assistantHeader}>
                  <Bot size={15} color="#6366F1" />
                  <AppText style={styles.assistantName}>EveSense Assistant</AppText>
                </View>

                <AppText style={styles.assistantText}>{msg.content}</AppText>

                {/* STRUCTURED EXTRACTION CARD (If available) */}
                {msg.metadata?.extractedAmount && (
                  <View style={styles.structuredCard}>
                    <View style={styles.dataRow}>
                      <AppText style={styles.dataLabel}>Số tiền bóc tách:</AppText>
                      <AppText style={styles.dataValueAmount}>{msg.metadata.extractedAmount}</AppText>
                    </View>
                    {msg.metadata.extractedVendor && (
                      <View style={styles.dataRow}>
                        <AppText style={styles.dataLabel}>Địa điểm:</AppText>
                        <AppText style={styles.dataValue}>{msg.metadata.extractedVendor}</AppText>
                      </View>
                    )}
                    <View style={styles.dataRow}>
                      <AppText style={styles.dataLabel}>Kênh đích:</AppText>
                      <AppText style={styles.dataValueTarget}>{msg.metadata.destination}</AppText>
                    </View>
                  </View>
                )}

                {/* QUICK ACTION REPLIES */}
                {msg.quickReplies && msg.quickReplies.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.quickRepliesScroll}
                    contentContainerStyle={styles.quickRepliesContent}
                  >
                    {msg.quickReplies.map((reply, rIdx) => (
                      <TouchableOpacity
                        key={rIdx}
                        activeOpacity={0.7}
                        style={styles.replyChip}
                        onPress={() => handleQuickReplyPress(reply)}
                      >
                        <CornerDownRight size={12} color={theme.primary} />
                        <AppText style={styles.replyChipText}>{reply}</AppText>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                )}
              </View>
            );
          })}
        </ScrollView>

        {/* FEEDBACK BANNER (If transmitting or done) */}
        {transmissionFeedback.type !== 'idle' && (
          <View
            style={[
              styles.feedbackAlert,
              transmissionFeedback.type === 'success'
                ? styles.feedbackSuccess
                : styles.feedbackError,
            ]}
          >
            <AppText
              style={[
                styles.feedbackText,
                {
                  color:
                    transmissionFeedback.type === 'success'
                      ? isDark
                        ? '#34D399'
                        : '#065F46'
                      : isDark
                      ? '#F87171'
                      : '#991B1B',
                },
              ]}
            >
              {transmissionFeedback.message}
            </AppText>
          </View>
        )}

        {/* MULTIMODAL INPUT BAR */}
        <View style={styles.inputBarContainer}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[styles.micButton, isVoiceRecording && styles.micButtonRecording]}
            onPress={handleVoiceMicToggle}
          >
            <Mic size={18} color={isVoiceRecording ? '#FFFFFF' : theme.primary} />
          </TouchableOpacity>

          <View style={styles.textInputWrapper}>
            <TextInput
              style={styles.textInput}
              value={inputQuestion}
              onChangeText={setInputQuestion}
              placeholder={isVoiceRecording ? 'Đang lắng nghe...' : 'Hỏi tiếp hoặc chỉnh sửa ghi chú...'}
              placeholderTextColor={theme.textSecondary}
              onSubmitEditing={handleSendQuestion}
              returnKeyType="send"
            />
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.sendButton}
            onPress={handleSendQuestion}
          >
            <ArrowUp size={20} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {/* ACTION BUTTONS ROW */}
        <View style={styles.actionButtonsRow}>
          <AppButton
            title="Hủy"
            variant="tonal"
            size="md"
            borderRadius={BorderRadius.pill}
            leftIcon={<X size={16} color={theme.textSecondary} />}
            style={styles.cancelBtn}
            disabled={isTransmitting}
            onPress={onClose}
          />
          <AppButton
            title={isTransmitting ? 'Đang gửi...' : 'Xác nhận gửi đi'}
            variant="primary"
            size="md"
            borderRadius={BorderRadius.pill}
            leftIcon={isTransmitting ? undefined : <SendHorizontal size={16} color="#FFFFFF" />}
            loading={isTransmitting}
            style={styles.confirmBtn}
            onPress={onConfirmDispatch}
          />
        </View>
      </View>
    </AppBottomSheet>
  );
};
