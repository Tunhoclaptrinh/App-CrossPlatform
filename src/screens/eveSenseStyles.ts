import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing } from '@/constants';
import type { ThemeColors } from '@/constants';

/** Only product content arrangement; shared chrome and surfaces belong to the base. */
export const createEveSenseStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    section: { gap: Spacing.md },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: Spacing.md,
    },
    spread: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.md,
    },
    taskActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: Spacing.sm,
      gap: Spacing.sm,
    },
    empty: { flex: 1 },
    error: { color: theme.error },
    contentBottomInset: {
      paddingBottom: 180,
    },
    librarySubtitleCol: {
      gap: Spacing.xs,
      marginTop: Spacing.xxs,
    },
    badgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      marginTop: 2,
    },
    templateCardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    templateCardContent: {
      flex: 1,
      gap: 3,
    },
    templateCardTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.text,
      letterSpacing: -0.2,
    },
    templateCardSummary: {
      fontSize: 12.5,
      lineHeight: 17,
    },
    libraryCardItem: {
      paddingHorizontal: 14,
      paddingVertical: 14,
    },
    flatIconBadge: {
      width: 42,
      height: 42,
      borderRadius: BorderRadius.md,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    flatIconBadgeExpense: {
      backgroundColor: 'rgba(37, 99, 235, 0.10)',
      borderColor: 'rgba(37, 99, 235, 0.22)',
    },
    flatIconBadgeInventory: {
      backgroundColor: 'rgba(5, 150, 105, 0.10)',
      borderColor: 'rgba(5, 150, 105, 0.22)',
    },
    flatIconBadgeCalendar: {
      backgroundColor: 'rgba(124, 58, 237, 0.10)',
      borderColor: 'rgba(124, 58, 237, 0.22)',
    },
    gestureRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      paddingVertical: Spacing.xs,
    },
    gestureIconWrap: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(99, 102, 241, 0.12)',
    },
    gestureTextWrap: {
      flex: 1,
      gap: Spacing.xxs,
    },
    gestureTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    gestureTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.text,
    },
    gestureSubtitle: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 16,
    },
    accentGrid: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.xs,
    },
    accentCircle: {
      width: 42,
      height: 42,
      borderRadius: BorderRadius.full,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: 2.5,
      borderColor: theme.border,
    },
    accentCircleActive: {
      borderColor: theme.text,
      transform: [{ scale: 1.08 }],
    },
    studioBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.xs,
    },
    studioBannerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      flex: 1,
    },
    studioIconWrap: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(99, 102, 241, 0.12)',
    },
    studioTextWrap: {
      flex: 1,
      gap: 2,
    },
    studioTitle: {
      fontSize: 15,
      fontWeight: '600',
      color: theme.text,
    },
    studioSubtitle: {
      fontSize: 12,
      color: theme.textSecondary,
    },
    blueprintSection: {
      marginTop: Spacing.lg,
      gap: Spacing.sm,
    },
    blueprintHeaderRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.xs,
      gap: Spacing.xs,
    },
    blueprintHeaderTitle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      flex: 1,
    },
    blueprintTitleText: {
      flex: 1,
    },
    blueprintCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.xs,
    },
    blueprintCardRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    blueprintBadgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: Spacing.xs,
      marginTop: 4,
    },
    blueprintFilenameText: {
      fontSize: 11,
      color: theme.textSecondary,
      marginTop: 2,
    },
    inputItemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingVertical: 4,
    },
    inputItemIconWrap: {
      width: 28,
      height: 28,
      borderRadius: BorderRadius.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(99, 102, 241, 0.08)',
    },
    inputItemText: {
      flex: 1,
      fontSize: 14,
    },
    installTemplateBtnText: {
      color: '#FFFFFF',
      fontWeight: '700',
    },
    categoryChipsScroll: {
      flexDirection: 'row',
      gap: Spacing.xs,
      paddingVertical: Spacing.xs,
      marginBottom: Spacing.xs,
    },
    extensionSectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: Spacing.xs,
    },
    extensionItemRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
      paddingVertical: Spacing.xs,
    },
    extensionIconWrap: {
      width: 40,
      height: 40,
      borderRadius: BorderRadius.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    extensionTextCol: {
      flex: 1,
      gap: 2,
    },
    extensionTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.xs,
    },
    extensionTitle: {
      fontSize: 14.5,
      fontWeight: '600',
      color: theme.text,
      flex: 1,
    },
    extensionDesc: {
      fontSize: 12,
      color: theme.textSecondary,
      lineHeight: 16,
    },
    extensionMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      marginTop: 2,
    },
    headerStudioChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: BorderRadius.pill,
      backgroundColor: `${theme.primary}14`,
      borderWidth: 1,
      borderColor: `${theme.primary}25`,
      marginRight: Spacing.xs,
    },
    headerStudioChipText: {
      fontSize: 12,
      fontWeight: '600',
      color: theme.primary,
    },
    templateHeroCard: {
      gap: Spacing.sm,
      paddingVertical: Spacing.xs,
      marginBottom: Spacing.xs,
    },
    templateHeroTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.md,
    },
    templateHeroIcon: {
      width: 48,
      height: 48,
      borderRadius: BorderRadius.lg,
    },
    templateHeroTextCol: {
      flex: 1,
      gap: 3,
    },
    templateHeroTitle: {
      fontSize: 19,
      fontWeight: '700',
      color: theme.text,
      letterSpacing: -0.3,
    },
    templateHeroBadges: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      flexWrap: 'wrap',
    },
    templateHeroSummary: {
      fontSize: 13,
      lineHeight: 18,
      color: theme.textSecondary,
    },
  });
