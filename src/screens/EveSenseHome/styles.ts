import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing } from '@/constants/theme';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors, isDark: boolean) =>
  StyleSheet.create({
    contentContainer: {
      paddingHorizontal: Spacing.base,
      paddingTop: Spacing.sm,
      paddingBottom: Spacing.massive * 2 + Spacing.lg,
      gap: Spacing.base,
    },
    // Header Row with Branding & Connection Indicator
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: Spacing.xxs,
    },
    headerTitleGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#10B981',
      marginRight: Spacing.xxs,
    },
    // Flat Icon Badge (like HomeScreen base demo)
    flatIconBadge: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    flatIconBadgeSm: {
      width: 36,
      height: 36,
      borderRadius: BorderRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerBrandBadge: {
      width: 34,
      height: 34,
      borderRadius: BorderRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    headerLeftContainer: {
      minWidth: 0,
      marginRight: Spacing.xs,
    },
    // Smart Multimodal Viewport (Apple Liquid Glass)
    viewportCard: {
      padding: Spacing.base,
      gap: Spacing.md,
    },
    viewportHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    viewportHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    nodeTag: {
      fontSize: 11,
      fontWeight: '600',
      letterSpacing: 0.6,
      color: theme.primary,
      textTransform: 'uppercase',
    },
    // Simulated Camera Viewfinder - Light, airy, translucent
    viewfinder: {
      height: 195,
      borderRadius: BorderRadius.md,
      backgroundColor: isDark ? 'rgba(0, 0, 0, 0.22)' : 'rgba(255, 255, 255, 0.45)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
      position: 'relative',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    // 4 Corner Laser Frame Accents - Thin, subtle, refined
    cornerTL: {
      position: 'absolute',
      top: 14,
      left: 14,
      width: 18,
      height: 18,
      borderTopWidth: 1.2,
      borderLeftWidth: 1.2,
      borderColor: theme.primary,
      borderTopLeftRadius: 6,
    },
    cornerTR: {
      position: 'absolute',
      top: 14,
      right: 14,
      width: 18,
      height: 18,
      borderTopWidth: 1.2,
      borderRightWidth: 1.2,
      borderColor: theme.primary,
      borderTopRightRadius: 6,
    },
    cornerBL: {
      position: 'absolute',
      bottom: 14,
      left: 14,
      width: 18,
      height: 18,
      borderBottomWidth: 1.2,
      borderLeftWidth: 1.2,
      borderColor: theme.primary,
      borderBottomLeftRadius: 6,
    },
    cornerBR: {
      position: 'absolute',
      bottom: 14,
      right: 14,
      width: 18,
      height: 18,
      borderBottomWidth: 1.2,
      borderRightWidth: 1.2,
      borderColor: theme.primary,
      borderBottomRightRadius: 6,
    },
    viewfinderCenter: {
      alignItems: 'center',
      gap: Spacing.xs,
      paddingHorizontal: Spacing.xl,
    },
    viewfinderIconCircle: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(37, 99, 235, 0.08)',
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.xxs,
    },
    viewfinderPrompt: {
      textAlign: 'center',
      fontWeight: '600',
      fontSize: 14,
    },
    viewfinderSubPrompt: {
      textAlign: 'center',
      fontSize: 12,
    },
    // Profile Selection Carousel - Gentle, elegant chips via AppChip
    profileScroll: {
      gap: Spacing.xs,
      paddingVertical: Spacing.xxs,
    },
    // Multimodal Trigger Bar - Clean, balanced, lightweight
    triggerBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    triggerActionBtn: {
      flex: 1,
    },
    triggerActionBtnText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    orbTriggerContainer: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    orbTrigger: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    orbTriggerActive: {
      backgroundColor: 'rgba(239, 68, 68, 0.12)',
      borderColor: '#EF4444',
    },
    // Sections & Cards
    section: {
      gap: Spacing.sm,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    taskCard: {
      padding: Spacing.md,
      gap: Spacing.sm,
    },
    taskRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    taskLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
    },
    taskMeta: {
      gap: 2,
      flex: 1,
    },
    taskTitle: {
      fontWeight: '600',
      fontSize: 14,
    },
    taskSubtitle: {
      fontSize: 12,
    },
    taskSubtitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      marginTop: 2,
    },
    taskActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingTop: Spacing.xs,
      gap: Spacing.sm,
    },
    // Preset Quick Starters
    presetGrid: {
      gap: Spacing.sm,
    },
    presetCard: {
      padding: Spacing.md,
      gap: Spacing.sm,
    },
    presetCardTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    presetCardLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
    },
    // Dynamic Confirmation Sheet
    sheetContent: {
      padding: Spacing.base,
      gap: Spacing.md,
    },
    sheetPreviewBox: {
      padding: Spacing.base,
      borderRadius: BorderRadius.md,
      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
      gap: Spacing.sm,
    },
    sheetRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sheetLabel: {
      fontSize: 13,
    },
    sheetValue: {
      fontSize: 13,
      fontWeight: '600',
    },
    sheetActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      marginTop: Spacing.xs,
    },
    errorText: {
      color: theme.error,
      fontSize: 13,
    },
    empty: {
      flex: 1,
    },
    sensorActionBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.xs,
      paddingVertical: Spacing.xxs,
    },
    sensorPillsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      flex: 1,
    },
    sensorPill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 3,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.03)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
    },
    sensorPillText: {
      fontSize: 10,
      fontWeight: '600',
      color: theme.textSecondary,
    },
    shakeTestBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 4,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(245, 158, 11, 0.15)' : 'rgba(245, 158, 11, 0.08)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(245, 158, 11, 0.35)' : 'rgba(245, 158, 11, 0.22)',
    },
    shakeTestText: {
      fontSize: 10,
      fontWeight: '700',
      color: isDark ? '#FBBF24' : '#B45309',
    },
    viewfinderSensorBadge: {
      position: 'absolute',
      bottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingVertical: 3,
      paddingHorizontal: Spacing.sm,
      borderRadius: BorderRadius.pill,
      backgroundColor: isDark ? 'rgba(15, 23, 42, 0.70)' : 'rgba(255, 255, 255, 0.85)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
    },
    viewfinderSensorText: {
      fontSize: 10,
      color: theme.textSecondary,
    },
  });
