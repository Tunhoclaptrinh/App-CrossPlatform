import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Animated,
  Modal,
  StyleSheet,
} from 'react-native';
import {
  Mic,
  ArrowUp,
  Bot,
  SendHorizontal,
  X,
  CornerDownRight,
  Sparkles,
  Paperclip,
  Image as ImageIcon,
} from 'lucide-react-native';
import {
  AppText,
  AppButton,
} from '@/components';
import { useThemeMode } from '@/hooks';
import { haptics } from '@/utils/haptics';
import { BorderRadius } from '@/constants/theme';
import type { AssistantMessage } from '@/types/evesense';
import { parseReceiptText } from '@/services/ai';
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

  const [inputQuestion, setInputQuestion] = useState('');
  const [isVoiceRecording, setIsVoiceRecording] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{
    name: string;
    size: string;
    uri: string;
  } | null>(null);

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
          ? 'Cảm biến gia tốc: Lắc máy'
          : triggerSource === 'double_tap'
          ? 'Cử chỉ: Chạm đúp khung ngắm'
          : triggerSource === 'push_to_talk'
          ? 'Cảm biến âm thanh: Push-to-Talk'
          : 'Nút thu nhận 1-chạm';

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
          'Gửi ngay vào hệ thống',
          'Thêm ghi chú: "Chi phí quý 4"',
          'Kiểm tra khóa mã hóa',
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

  const handleToggleAttachment = useCallback(() => {
    haptics.selection();
    if (attachedFile) {
      setAttachedFile(null);
      const detachMsg: AssistantMessage = {
        id: `msg-detach-${Date.now()}`,
        role: 'assistant',
        content: 'Đã gỡ file đính kèm.',
        timestamp: 'Vừa xong',
        multimodalType: 'text',
      };
      setMessages(prev => [...prev, detachMsg]);
    } else {
      const newFile = {
        name: 'hoadon_petrolimex_vat.jpg',
        size: '185 KB',
        uri: 'file:///storage/emulated/0/DCIM/hoadon_petrolimex_vat.jpg',
      };
      setAttachedFile(newFile);
      const attachMsg: AssistantMessage = {
        id: `msg-attach-${Date.now()}`,
        role: 'assistant',
        content: '📎 Đã đính kèm ảnh hóa đơn: "hoadon_petrolimex_vat.jpg" (185 KB). Trợ lý Gemini Vision sẽ tự động bóc tách mã hóa đơn và đối soát thuế.',
        timestamp: 'Vừa xong',
        multimodalType: 'image_ocr',
      };
      setMessages(prev => [...prev, attachMsg]);
    }
  }, [attachedFile]);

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

    setTimeout(() => {
      const localExtracted = parseReceiptText(userText);
      let smartAnswer = `Đã cập nhật yêu cầu: "${userText}". Dữ liệu đã sẵn sàng chuyển tiếp tới ${destinationLabel}.`;
      const lower = userText.toLowerCase();

      if (localExtracted.totalAmount || localExtracted.vendor) {
        const vendorStr = localExtracted.vendor ? `tại ${localExtracted.vendor}` : '';
        const amountStr = localExtracted.formattedAmount ? `số tiền ${localExtracted.formattedAmount}` : '';
        smartAnswer = `🤖 EveSense On-Device OCR: Đã bóc tách tức thì ${amountStr} ${vendorStr} (Độ tin cậy: ${localExtracted.confidence}%). Sẵn sàng chuyển tiếp tới ${destinationLabel}.`;
      } else if (lower.includes('thuế') || lower.includes('vat') || lower.includes('hợp lệ')) {
        smartAnswer = '🤖 EveSense Gemini Copilot: Hóa đơn điện tử có đầy đủ mã cơ quan thuế và thuế suất VAT 8%. Khoản chi này đủ điều kiện khấu trừ chi phí hợp lệ của doanh nghiệp!';
      } else if (lower.includes('ngân sách') || lower.includes('hạn mức')) {
        smartAnswer = '🤖 EveSense Gemini Copilot: Hạn mức công tác phí tháng này của phòng ban còn 8.250.000 đ. Khoản chi này hoàn toàn nằm trong hạn mức phê duyệt tự động.';
      } else if (lower.includes('ảnh') || lower.includes('file') || lower.includes('đính kèm')) {
        smartAnswer = attachedFile
          ? `🤖 EveSense Gemini Copilot: Đã nhận diện tệp ảnh "${attachedFile.name}" (${attachedFile.size}). Trợ lý thị giác đã kiểm tra: ảnh rõ nét, mã số thuế và tổng thanh toán hoàn toàn khớp!`
          : '🤖 EveSense Gemini Copilot: Bạn có thể bấm biểu tượng kẹp ghim (📎) ở thanh nhập bên dưới để đính kèm thêm ảnh chụp hóa đơn / chứng từ thực tế.';
      } else if (lower.includes('xe') || lower.includes('xăng')) {
        smartAnswer = '🤖 EveSense Gemini Copilot: Định mức tiêu hao nhiên liệu xe công vụ 51G-888.99 đã được ghi nhận vào nhật trình di chuyển và chuẩn bị đồng bộ Google Sheets.';
      }

      const aiReply: AssistantMessage = {
        id: `msg-ai-${Date.now()}`,
        role: 'assistant',
        content: smartAnswer,
        timestamp: 'Vừa xong',
        multimodalType: 'task_result',
        quickReplies: ['Gửi ngay vào Google Sheets', 'Kiểm tra hạn mức quý', 'Hóa đơn hợp lệ'],
        metadata: {
          extractedAmount: localExtracted.formattedAmount,
          extractedVendor: localExtracted.vendor,
          confidence: localExtracted.confidence,
          destination: destinationLabel,
        },
      };
      setMessages(prev => [...prev, aiReply]);
      haptics.light();
    }, 450);
  }, [inputQuestion, destinationLabel, attachedFile]);

  const handleQuickReplyPress = useCallback((replyText: string) => {
    haptics.selection();
    const userMsg: AssistantMessage = {
      id: `msg-user-quick-${Date.now()}`,
      role: 'user',
      content: replyText,
      timestamp: 'Vừa xong',
      multimodalType: 'text',
    };
    setMessages(prev => [...prev, userMsg]);

    setTimeout(() => {
      const aiResponse: AssistantMessage = {
        id: `msg-ai-resp-${Date.now()}`,
        role: 'assistant',
        content: `Đã áp dụng chỉ thị: "${replyText}".`,
        timestamp: 'Vừa xong',
        multimodalType: 'task_result',
      };
      setMessages(prev => [...prev, aiResponse]);
      haptics.light();
    }, 450);
  }, []);

  const handleVoiceMicToggle = useCallback(() => {
    haptics.medium();
    setIsVoiceRecording(prev => !prev);

    if (!isVoiceRecording) {
      setTimeout(() => {
        setIsVoiceRecording(false);
        const voiceText = 'Bổ sung ghi chú hóa đơn thanh toán bằng thẻ tín dụng';
        setInputQuestion(voiceText);
        haptics.success();
      }, 2500);
    }
  }, [isVoiceRecording]);

  const handleBackdropClose = () => {
    if (!isTransmitting) {
      haptics.light();
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      hardwareAccelerated
      animationType="fade"
      onRequestClose={handleBackdropClose}
    >
      <View style={styles.modalBackdrop}>
        <TouchableWithoutFeedback onPress={handleBackdropClose}>
          <View style={StyleSheet.absoluteFill} />
        </TouchableWithoutFeedback>

        <View style={styles.modalCard}>
          {/* STREAMLINED UNIFIED HEADER */}
          <View style={styles.modalHeader}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIconBadge}>
                <Sparkles size={16} color="#FFFFFF" strokeWidth={2.4} />
              </View>
              <View style={styles.headerTitleCol}>
                <View style={styles.headerTitleRow}>
                  <AppText style={styles.modalTitle}>EveSense Copilot</AppText>
                  <View style={styles.waveBarsGroup}>
                    <Animated.View style={[styles.miniWaveBar, { transform: [{ scaleY: miniWave1 }] }]} />
                    <Animated.View style={[styles.miniWaveBar, styles.miniWaveBarCyan, { transform: [{ scaleY: miniWave2 }] }]} />
                    <Animated.View style={[styles.miniWaveBar, styles.miniWaveBarPink, { transform: [{ scaleY: miniWave3 }] }]} />
                    <Animated.View style={[styles.miniWaveBar, { transform: [{ scaleY: miniWave4 }] }]} />
                  </View>
                </View>
                <AppText style={styles.modalSubtitle} numberOfLines={1}>
                  {destinationLabel} • {boundConnection?.encryptionEnabled ? 'E2EE AES-256' : 'TLS Chuẩn'}
                </AppText>
              </View>
            </View>

            <TouchableOpacity
              accessibilityLabel="Đóng"
              accessibilityRole="button"
              activeOpacity={0.7}
              style={styles.closeBtn}
              onPress={handleBackdropClose}
            >
              <X size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* MAIN CONVERSATION AREA (SCROLLABLE HERO) */}
          <ScrollView
            style={styles.modalBody}
            contentContainerStyle={styles.modalBodyContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.chatThread}>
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
                      <Bot size={14} color="#6366F1" />
                      <AppText style={styles.assistantName}>EveSense Assistant</AppText>
                    </View>

                    <AppText style={styles.assistantText}>{msg.content}</AppText>

                    {/* STRUCTURED EXTRACTION CARD */}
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
                            <CornerDownRight size={11} color={theme.primary} />
                            <AppText style={styles.replyChipText}>{reply}</AppText>
                          </TouchableOpacity>
                        ))}
                      </ScrollView>
                    )}
                  </View>
                );
              })}
            </View>
          </ScrollView>

          {/* DOCKED INTERACTION SECTION (PREVIEW + INPUT BAR) */}
          <View style={styles.interactionSection}>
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

            {/* ATTACHMENT PREVIEW ROW (If file attached) */}
            {attachedFile && (
              <View style={styles.attachmentPreviewRow}>
                <View style={styles.attachmentPreviewLeft}>
                  <ImageIcon size={14} color={theme.primary} />
                  <AppText style={styles.attachmentPreviewText} numberOfLines={1}>
                    {attachedFile.name}
                  </AppText>
                  <AppText style={styles.attachmentSizeText}>({attachedFile.size})</AppText>
                </View>
                <TouchableOpacity
                  accessibilityLabel="Xóa file đính kèm"
                  activeOpacity={0.7}
                  style={styles.removeAttachmentBtn}
                  onPress={() => setAttachedFile(null)}
                >
                  <X size={12} color={theme.textSecondary} />
                </TouchableOpacity>
              </View>
            )}

            {/* MULTIMODAL INPUT BAR */}
            <View style={styles.inputBarContainer}>
              <TouchableOpacity
                accessibilityLabel="Đính kèm file hoặc ảnh hóa đơn"
                activeOpacity={0.8}
                style={[styles.attachmentButton, attachedFile && styles.attachmentButtonActive]}
                onPress={handleToggleAttachment}
              >
                <Paperclip size={18} color={attachedFile ? theme.primary : theme.textSecondary} />
              </TouchableOpacity>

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
                {inputQuestion.trim().length > 0 && (
                  <TouchableOpacity
                    accessibilityLabel="Gửi câu hỏi"
                    activeOpacity={0.8}
                    style={styles.miniSendInsideInput}
                    onPress={handleSendQuestion}
                  >
                    <ArrowUp size={16} color="#FFFFFF" strokeWidth={2.5} />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          {/* PINNED BOTTOM ACTION BUTTONS: CAN DEU SANG 2 BEN (50/50 SPLIT) */}
          <View style={styles.pinnedFooter}>
            <View style={styles.actionBtnCol}>
              <AppButton
                title="Hủy"
                variant="outline"
                size="md"
                borderRadius={BorderRadius.pill}
                style={styles.cancelBtn}
                textStyle={styles.cancelBtnText}
                leftIcon={<X size={15} color={theme.text} />}
                fullWidth
                disabled={isTransmitting}
                onPress={handleBackdropClose}
              />
            </View>
            <View style={styles.actionBtnCol}>
              <AppButton
                title={isTransmitting ? 'Đang gửi...' : 'Xác nhận gửi đi'}
                variant="primary"
                size="md"
                borderRadius={BorderRadius.pill}
                style={styles.confirmBtn}
                textStyle={styles.confirmBtnText}
                leftIcon={isTransmitting ? undefined : <SendHorizontal size={15} color="#FFFFFF" strokeWidth={2.4} />}
                loading={isTransmitting}
                fullWidth
                onPress={onConfirmDispatch}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};
