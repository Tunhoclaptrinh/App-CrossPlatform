import { StyleSheet } from 'react-native';
import { Palette } from '@/constants/colors';
import { BorderRadius, ControlSize, Shadows, Spacing, Typography } from '@/constants/theme';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';
import { mix } from '@/screens/EveSenseShared/color';
import { readableAccentColor } from '@/utils/colorContrast';

export interface AuthSurfaceTokens {
  cardBackground: string;
  cardBorder: string;
  inputBackground: string;
  inputBorder: string;
}

export const getAuthSurfaceTokens = (
  themeColors: ThemeColors,
  isDark: boolean,
): AuthSurfaceTokens => {
  const cardBackground = isDark ? themeColors.card : Palette.white;
  const cardBorder = mix(
    themeColors.primary,
    isDark ? 0.24 : 0.14,
    isDark ? themeColors.borderStrong : themeColors.border,
  );
  const inputBackground = isDark
    ? mix(themeColors.primary, 0.08, themeColors.surface)
    : mix(themeColors.primary, 0.035, Palette.slate[50]);
  const inputBorder = mix(
    themeColors.primary,
    isDark ? 0.28 : 0.18,
    isDark ? themeColors.borderStrong : Palette.slate[300],
  );
  return {
    cardBackground,
    cardBorder,
    inputBackground,
    inputBorder,
  };
};

export const createAuthStyles = (
  themeColors: ThemeColors,
  radiusTokens: RadiusPresetConfig,
  isDark: boolean,
  isGlass: boolean
) => {
  const surface = getAuthSurfaceTokens(themeColors, isDark);
  const accentText = readableAccentColor(themeColors);

  return StyleSheet.create({
    container: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: Spacing.lg,
      paddingTop: Spacing.xs,
      paddingBottom: Spacing.xxxl,
      gap: Spacing.base,
    },
    gatewayBackButton: {
      alignSelf: 'flex-start',
      alignItems: 'center',
      justifyContent: 'center',
      width: ControlSize.md.height,
      height: ControlSize.md.height,
      borderRadius: BorderRadius.circle,
      borderWidth: 1,
      borderColor: surface.cardBorder,
      backgroundColor: surface.cardBackground,
      ...Shadows.sm,
    },
    headerRightBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingVertical: 6,
      paddingHorizontal: 10,
      borderRadius: radiusTokens.pill,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.10)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(16, 185, 129, 0.35)' : 'rgba(16, 185, 129, 0.25)',
    },
    headerRightText: {
      fontSize: 11.5,
      fontWeight: '700',
      color: '#10B981',
    },
    heroSection: {
      alignItems: 'center',
      paddingTop: Spacing.xs,
      paddingBottom: Spacing.xxs,
      gap: Spacing.xs,
    },
    authDivider: {
      textAlign: 'center',
      color: themeColors.textSecondary,
      fontWeight: '600',
      letterSpacing: 0.5,
      marginVertical: Spacing.xxs,
    },
    gatewayLogoFrame: {
      padding: Spacing.xxs,
      borderRadius: BorderRadius.lg,
      borderWidth: 1,
      borderColor: surface.cardBorder,
      backgroundColor: surface.cardBackground,
      marginBottom: Spacing.xs,
    },
    gatewayAuthLogo: {
      width: ControlSize.lg.height,
      height: ControlSize.lg.height,
      borderRadius: BorderRadius.md,
    },
    gatewayHeroSubtitle: {
      ...Typography.body2,
      color: themeColors.textSecondary,
      textAlign: 'center',
    },
    gatewayTabTrack: {
      flexDirection: 'row',
      backgroundColor: isDark
        ? mix(themeColors.primary, 0.08, themeColors.card)
        : mix(themeColors.primary, 0.04, Palette.slate[100]),
      borderRadius: BorderRadius.pill,
      padding: Spacing.xs,
      borderWidth: 1,
      borderColor: surface.cardBorder,
    },
    gatewayAuthTabActive: {
      backgroundColor: themeColors.primary,
    },
    gatewayAuthTabText: {
      alignSelf: 'stretch',
      textAlign: 'center',
    },
    gatewayAuthTabTextActive: {
      color: Palette.white,
      fontWeight: '700',
    },
    gatewayFormCard: {
      padding: Spacing.lg,
      borderRadius: BorderRadius.lg,
      gap: Spacing.md,
      backgroundColor: surface.cardBackground,
      borderWidth: 1,
      borderColor: surface.cardBorder,
    },
    gatewayAuthField: {
      marginBottom: Spacing.none,
    },
    gatewayAuthForgot: {
      paddingVertical: Spacing.xs,
      paddingLeft: Spacing.sm,
    },
    gatewayAuthMessage: {
      ...Typography.body2,
      color: themeColors.textSecondary,
      textAlign: 'center',
    },
    gatewayGoogleBtn: {
      borderColor: surface.inputBorder,
      backgroundColor: isDark ? themeColors.surface : Palette.white,
    },
    gatewayGoogleBtnText: {
      color: themeColors.text,
      fontWeight: '600',
    },
    workflowCard: {
      gap: Spacing.sm,
      backgroundColor: surface.cardBackground,
      borderWidth: 1,
      borderColor: surface.cardBorder,
      borderRadius: BorderRadius.lg,
    },
    workflowWebLink: {
      alignItems: 'flex-end',
    },
    workflowHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    workflowRow: {
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: themeColors.border,
      paddingTop: Spacing.sm,
      gap: Spacing.sm,
    },
    workflowDetails: {
      flex: 1,
      gap: Spacing.xs,
    },
    workflowActions: {
      flexDirection: 'row',
      gap: Spacing.xs,
    },
    heroBadgeBox: {
      width: 56,
      height: 56,
      borderRadius: 18,
      backgroundColor: isGlass
        ? isDark
          ? 'rgba(99, 102, 241, 0.25)'
          : 'rgba(99, 102, 241, 0.15)'
        : `${themeColors.primary}18`,
      borderWidth: 1.5,
      borderColor: isGlass
        ? isDark
          ? 'rgba(255, 255, 255, 0.25)'
          : 'rgba(99, 102, 241, 0.35)'
        : `${themeColors.primary}30`,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#6366F1',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.25,
      shadowRadius: 10,
      elevation: 6,
    },
    heroTitle: {
      fontSize: 22,
      fontWeight: '800',
      color: themeColors.text,
      letterSpacing: -0.4,
      textAlign: 'center',
    },
    heroSubtitle: {
      fontSize: 13,
      color: themeColors.textSecondary,
      textAlign: 'center',
      maxWidth: 320,
      lineHeight: 18,
    },
    tabPillWrapper: {
      flexDirection: 'row',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.05)',
      borderRadius: radiusTokens.pill,
      padding: 4,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 0, 0, 0.06)',
    },
    tabPillBtn: {
      flex: 1,
      paddingVertical: 9,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radiusTokens.pill,
    },
    tabPillBtnActive: {
      backgroundColor: isDark ? '#1E293B' : '#FFFFFF',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 3,
    },
    tabPillText: {
      fontSize: 13.5,
      fontWeight: '600',
      color: themeColors.textSecondary,
    },
    tabPillTextActive: {
      color: themeColors.primary,
      fontWeight: '700',
    },
    formCard: {
      padding: 20,
      borderRadius: radiusTokens.card * 1.1,
      gap: 14,
      backgroundColor: isGlass
        ? isDark
          ? 'rgba(15, 23, 42, 0.82)'
          : 'rgba(255, 255, 255, 0.88)'
        : undefined,
      borderWidth: isGlass ? 1 : undefined,
      borderColor: isGlass
        ? isDark
          ? 'rgba(255, 255, 255, 0.16)'
          : 'rgba(255, 255, 255, 0.65)'
        : undefined,
    },
    passwordToggleBtn: {
      padding: 8,
    },
    strengthSection: {
      gap: 6,
      marginTop: -4,
    },
    strengthBarRow: {
      flexDirection: 'row',
      gap: 4,
      height: 4,
      width: '100%',
    },
    strengthSegment: {
      flex: 1,
      height: '100%',
      borderRadius: 2,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.10)',
    },
    strengthLabelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    strengthLabel: {
      fontSize: 11,
      fontWeight: '600',
    },
    strengthTip: {
      fontSize: 10.5,
      color: themeColors.textSecondary,
    },
    rememberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: Spacing.xxs,
      gap: Spacing.sm,
    },
    rememberLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingVertical: Spacing.xs,
    },
    rememberText: {
      ...Typography.body2,
      color: themeColors.text,
      fontWeight: '500',
    },
    forgotText: {
      ...Typography.body2,
      color: accentText,
      fontWeight: '700',
    },
    checkboxBase: {
      width: 18,
      height: 18,
      borderRadius: BorderRadius.xs,
      borderWidth: 1.5,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checkboxActive: {
      borderColor: themeColors.primary,
      backgroundColor: themeColors.primary,
    },
    checkboxInactive: {
      borderColor: surface.inputBorder,
      backgroundColor: surface.inputBackground,
    },
    dividerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginVertical: 4,
    },
    dividerLine: {
      flex: 1,
      height: 1,
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(0, 0, 0, 0.08)',
    },
    dividerText: {
      fontSize: 11,
      color: themeColors.textSecondary,
      fontWeight: '600',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    biometricBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 12,
      borderRadius: radiusTokens.control,
      borderWidth: 1.5,
      borderColor: '#10B98140',
      backgroundColor: '#10B98112',
    },
    biometricLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      flex: 1,
    },
    biometricTitle: {
      fontSize: 13,
      fontWeight: '700',
      color: themeColors.text,
    },
    biometricSubtitle: {
      fontSize: 11,
      color: themeColors.textSecondary,
    },
    socialRow: {
      flexDirection: 'row',
      gap: 12,
    },
    socialBtn: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      paddingVertical: 11,
      borderRadius: radiusTokens.control,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.10)',
      backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : 'rgba(0, 0, 0, 0.02)',
    },
    socialBtnText: {
      fontSize: 12.5,
      fontWeight: '600',
      color: themeColors.text,
    },
    switchModeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      flexWrap: 'wrap',
      gap: Spacing.xs,
      paddingVertical: Spacing.xs,
    },
    switchModePrompt: {
      ...Typography.body2,
      color: themeColors.textSecondary,
    },
    switchModeAction: {
      ...Typography.body2,
      fontWeight: '700',
      color: accentText,
    },
    securityTrustCard: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: radiusTokens.control,
      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.06)' : 'rgba(16, 185, 129, 0.04)',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(16, 185, 129, 0.20)' : 'rgba(16, 185, 129, 0.15)',
    },
    securityTrustLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      flex: 1,
    },
    securityTrustText: {
      fontSize: 11.5,
      color: themeColors.textSecondary,
      fontWeight: '500',
    },
    securityTrustActionText: {
      fontSize: 11.5,
      fontWeight: '700',
      color: '#10B981',
    },
    securityTrustRight: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
  });
};
