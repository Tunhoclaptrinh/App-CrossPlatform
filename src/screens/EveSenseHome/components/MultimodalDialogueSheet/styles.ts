import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius } from '@/constants/theme';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    container: {
      gap: Spacing.md,
      paddingBottom: Spacing.xl,
    },
    waveformHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderRadius: BorderRadius.lg,
      backgroundColor: isDark ? 'rgba(30, 27, 75, 0.55)' : 'rgba(238, 242, 255, 0.90)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(99, 102, 241, 0.3)' : 'rgba(99, 102, 241, 0.18)',
    },
    waveformLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flex: 1,
    },
    waveBarsGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      width: 26,
      height: 18,
      maxHeight: 18,
      overflow: 'hidden',
    },
    miniWaveBar: {
      width: 3,
      height: 10,
      maxHeight: 10,
      borderRadius: BorderRadius.pill,
      backgroundColor: '#6366F1',
      alignSelf: 'center',
    },
    miniWaveBarCyan: {
      backgroundColor: '#06B6D4',
    },
    miniWaveBarPink: {
      backgroundColor: '#EC4899',
    },
    aiPersonaLabel: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.text,
      flexShrink: 1,
    },
    chatThread: {
      maxHeight: 280,
    },
    chatThreadContent: {
      gap: Spacing.sm,
      paddingVertical: Spacing.xs,
    },
    userBubble: {
      alignSelf: 'flex-end',
      maxWidth: '85%',
      paddingHorizontal: Spacing.md,
      paddingVertical: Spacing.sm,
      borderRadius: BorderRadius.lg,
      borderBottomRightRadius: BorderRadius.xs,
      backgroundColor: theme.primary,
      gap: Spacing.xxs,
    },
    userBubbleText: {
      fontSize: 13,
      color: '#FFFFFF',
      lineHeight: 18,
    },
    userBubbleMeta: {
      fontSize: 10,
      color: 'rgba(255, 255, 255, 0.75)',
      alignSelf: 'flex-end',
    },
    assistantBubble: {
      alignSelf: 'flex-start',
      maxWidth: '94%',
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      borderBottomLeftRadius: BorderRadius.xs,
      backgroundColor: isDark ? 'rgba(30, 41, 59, 0.85)' : 'rgba(241, 245, 249, 0.95)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      gap: Spacing.sm,
    },
    assistantHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    assistantName: {
      fontSize: 12,
      fontWeight: '700',
      color: '#6366F1',
    },
    assistantText: {
      fontSize: 13,
      color: theme.text,
      lineHeight: 19,
    },
    structuredCard: {
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.65)' : 'rgba(255, 255, 255, 0.85)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      gap: Spacing.xs,
    },
    dataRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    dataLabel: {
      fontSize: 11,
      color: theme.textSecondary,
    },
    dataValue: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.text,
    },
    dataValueAmount: {
      fontSize: 12,
      fontWeight: '700',
      color: '#10B981',
    },
    dataValueTarget: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
    },
    quickRepliesScroll: {
      flexGrow: 0,
      marginTop: Spacing.xxs,
    },
    quickRepliesContent: {
      flexDirection: 'row',
      gap: Spacing.xs,
      paddingVertical: Spacing.xxs,
      paddingRight: Spacing.sm,
    },
    replyChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: Spacing.sm,
      paddingVertical: 6,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.18)' : 'rgba(238, 242, 255, 0.9)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(99, 102, 241, 0.25)',
    },
    replyChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
    },
    inputBarContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingTop: Spacing.xs,
    },
    textInputWrapper: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      height: 44,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(241, 245, 249, 0.9)',
      paddingHorizontal: Spacing.md,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.08)',
    },
    textInput: {
      flex: 1,
      fontSize: 13,
      color: theme.text,
      paddingVertical: 0,
    },
    micButton: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : 'rgba(99, 102, 241, 0.12)',
    },
    micButtonRecording: {
      backgroundColor: '#EF4444',
    },
    sendButton: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.primary,
    },
    actionButtonsRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      marginTop: Spacing.xs,
    },
    cancelBtn: {
      flex: 1,
    },
    confirmBtn: {
      flex: 2,
    },
    feedbackAlert: {
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
    },
    feedbackSuccess: {
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : '#D1FAE5',
    },
    feedbackError: {
      backgroundColor: isDark ? 'rgba(239, 68, 68, 0.2)' : '#FEE2E2',
    },
    feedbackText: {
      fontSize: 13,
      fontWeight: '600',
    },
  });
