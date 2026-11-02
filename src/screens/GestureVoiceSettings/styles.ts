import { StyleSheet } from 'react-native';
import { Spacing, BorderRadius } from '@/constants/theme';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    contentContainer: {
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.md,
      paddingBottom: Spacing.xxxl,
      gap: Spacing.lg,
    },
    heroCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(99, 102, 241, 0.35)' : 'rgba(99, 102, 241, 0.2)',
      backgroundColor: isDark ? 'rgba(30, 27, 75, 0.65)' : 'rgba(238, 242, 255, 0.85)',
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
      fontSize: 18,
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
      height: 64,
      width: '100%',
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.9)',
      borderRadius: BorderRadius.md,
      paddingHorizontal: Spacing.base,
    },
    waveBar: {
      width: 6,
      height: 48,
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
      fontSize: 15,
      fontWeight: '700',
      letterSpacing: 0.3,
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
      borderRadius: BorderRadius.md,
      borderWidth: 1.5,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)',
      backgroundColor: isDark ? 'rgba(30, 41, 59, 0.7)' : 'rgba(255, 255, 255, 0.8)',
    },
    voiceCardSelected: {
      borderColor: theme.primary,
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.18)' : 'rgba(238, 242, 255, 0.95)',
    },
    voiceInfoLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
    },
    voiceIconCircle: {
      width: 40,
      height: 40,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: isDark ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.12)',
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
    },
    settingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.sm,
      gap: Spacing.md,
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
      borderRadius: BorderRadius.md,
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
  });
