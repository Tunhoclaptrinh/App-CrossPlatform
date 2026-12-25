import { StyleSheet } from 'react-native';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';

export const createDeviceInfoStyles = (theme: ThemeColors, isDark = false) =>
  StyleSheet.create({
    adminPanel: { gap: Spacing.sm },
    inviteForm: {
      gap: Spacing.sm,
      padding: Spacing.sm,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.surfaceSubtle,
    },
    inviteQr: {
      alignSelf: 'center',
      width: Spacing.massive * 3,
      height: Spacing.massive * 3,
      maxWidth: '100%',
      borderRadius: BorderRadius.md,
      backgroundColor: Palette.white,
    },
    qrPanel: { gap: Spacing.md },
    qrHint: { textAlign: 'center', color: theme.textSecondary },
    qrLink: {
      alignSelf: 'flex-start',
      justifyContent: 'center',
      minHeight: Spacing.huge,
    },
    qrLinkText: {
      color: isDark ? Palette.primary[300] : Palette.primary[700],
      fontWeight: '600',
      textDecorationLine: 'underline',
    },
    destructiveText: { color: theme.errorText },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      paddingVertical: Spacing.xs,
      paddingLeft: Spacing.md,
      paddingRight: Spacing.xs,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    memberEmail: { flex: 1, minWidth: 0, color: theme.text },
    deviceCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: Spacing.sm,
      padding: Spacing.sm,
      borderRadius: BorderRadius.lg,
      backgroundColor: theme.surfaceSubtle,
    },
    deviceDetails: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    deviceIcon: {
      width: 38,
      height: 38,
      borderRadius: BorderRadius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.card,
    },
    revokeIcon: {
      width: 44,
      height: 44,
      borderRadius: BorderRadius.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.card,
    },
    faded: { opacity: 0.45 },
    box: {
      gap: Spacing.xxs,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: BorderRadius.md,
      backgroundColor: theme.surfaceSubtle,
    },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
    title: { ...Typography.caption, fontWeight: '700', color: theme.textSecondary },
    name: { ...Typography.body2, fontWeight: '600', color: theme.text },
    meta: { ...Typography.caption, color: theme.textSecondary },
    id: { ...Typography.caption, fontWeight: '700', color: theme.text },
  });
