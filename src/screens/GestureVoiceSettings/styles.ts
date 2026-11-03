import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius } from '@/constants/theme';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    contentContainer: {
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.sm,
      paddingBottom: Spacing.massive * 2,
      gap: Spacing.lg,
    },
    heroCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.15)',
      backgroundColor: isDark ? 'rgba(30, 27, 75, 0.35)' : 'rgba(238, 242, 255, 0.70)',
      alignItems: 'center',
      gap: Spacing.md,
    },
    heroBadgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      width: '100%',
    },
    heroTitle: {
      fontSize: 17,
      fontWeight: '700',
      textAlign: 'center',
      color: theme.text,
    },
    heroDescription: {
      fontSize: 13,
      textAlign: 'center',
      lineHeight: 18,
      color: theme.textSecondary,
    },
    waveformContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: Spacing.sm,
      height: 68,
      width: '100%',
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.25)' : 'rgba(255, 255, 255, 0.55)',
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(99, 102, 241, 0.12)',
      paddingHorizontal: Spacing.base,
    },
    waveBar: {
      width: 5,
      height: 44,
      borderRadius: BorderRadius.pill,
      backgroundColor: '#6366F1',
    },
    waveBarCyan: {
      backgroundColor: '#06B6D4',
    },
    waveBarPink: {
      backgroundColor: '#EC4899',
    },
    waveBarAmber: {
      backgroundColor: '#F59E0B',
    },
    heroActionRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
      width: '100%',
    },
    heroActionBtn: {
      flex: 1,
    },
    section: {
      gap: Spacing.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginBottom: Spacing.xxs,
    },
    sectionTitle: {
      fontSize: 14,
      fontWeight: '700',
      letterSpacing: 0.4,
      color: theme.text,
      textTransform: 'uppercase',
    },
    voiceGrid: {
      gap: Spacing.sm,
    },
    voiceCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: Spacing.md,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      backgroundColor: isDark ? 'rgba(30, 41, 59, 0.45)' : 'rgba(255, 255, 255, 0.70)',
    },
    voiceCardSelected: {
      borderWidth: 1.5,
      borderColor: theme.primary,
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.16)' : 'rgba(238, 242, 255, 0.90)',
    },
    voiceInfoLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
    },
    voiceIconCircle: {
      width: 42,
      height: 42,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
    },
    voiceTextGroup: {
      flex: 1,
      gap: 2,
    },
    voiceName: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.text,
    },
    voiceDesc: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 16,
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.sm,
      gap: Spacing.sm,
    },
    settingRowLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      flex: 1,
    },
    settingIconWrap: {
      width: 36,
      height: 36,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    iconWrapViolet: {
      backgroundColor: 'rgba(99, 102, 241, 0.12)',
    },
    iconWrapCyan: {
      backgroundColor: 'rgba(6, 182, 212, 0.12)',
    },
    iconWrapPink: {
      backgroundColor: 'rgba(236, 72, 153, 0.12)',
    },
    iconWrapAmber: {
      backgroundColor: 'rgba(245, 158, 11, 0.12)',
    },
    iconWrapEmerald: {
      backgroundColor: 'rgba(16, 185, 129, 0.12)',
    },
    iconWrapBlue: {
      backgroundColor: 'rgba(59, 130, 246, 0.12)',
    },
    settingTextGroup: {
      flex: 1,
      gap: 2,
    },
    settingTitle: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.text,
    },
    settingSubtitle: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 16,
    },
    statusToast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      padding: Spacing.md,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.2)' : 'rgba(209, 250, 229, 0.95)',
      borderWidth: 1,
      borderColor: '#10B981',
    },
    statusToastText: {
      fontSize: 13,
      fontWeight: '600',
      color: isDark ? '#34D399' : '#065F46',
      flex: 1,
    },
    actionMappingBox: {
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.025)',
      borderRadius: BorderRadius.md,
      padding: Spacing.sm,
      gap: Spacing.xs,
      marginTop: Spacing.xxs,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
    },
    actionMappingHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    actionMappingTitle: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.3,
      textTransform: 'uppercase',
      color: theme.textSecondary,
    },
    actionChipsWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: Spacing.xs,
    },
    actionChip: {
      paddingVertical: 5,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.85)',
    },
    actionChipActive: {
      borderColor: theme.primary,
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.22)' : 'rgba(99, 102, 241, 0.12)',
    },
    actionChipText: {
      fontSize: 11,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    actionChipTextActive: {
      fontSize: 11,
      fontWeight: '700',
      color: theme.primary,
    },
    sensitivityRow: {
      flexDirection: 'row',
      gap: Spacing.xs,
      marginTop: Spacing.xxs,
    },
    sensitivityBtn: {
      flex: 1,
      paddingVertical: 6,
      borderRadius: BorderRadius.pill,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.70)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sensitivityBtnActive: {
      borderColor: theme.primary,
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.22)' : 'rgba(99, 102, 241, 0.12)',
    },
    sensitivityText: {
      fontSize: 10,
      fontWeight: '500',
      color: theme.textSecondary,
    },
    sensitivityTextActive: {
      fontSize: 10,
      fontWeight: '700',
      color: theme.primary,
    },
  });
