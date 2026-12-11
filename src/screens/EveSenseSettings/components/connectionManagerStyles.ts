import { StyleSheet } from 'react-native';
import { Palette } from '@/constants';
import type { ThemeColors } from '@/constants';
import { BorderRadius, Spacing } from '@/constants/theme';
import { withAlpha } from '@/screens/EveSenseShared/color';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    container: {
      gap: Spacing.sm,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    titleColumn: {
      flex: 1,
      // SectionLabel pulls the next block up; the row already handles the gap.
      paddingBottom: Spacing.xs,
    },
    emptyCard: {
      padding: Spacing.base,
      alignItems: 'center',
    },
    emptyContent: {
      alignItems: 'center',
      gap: Spacing.xs,
      paddingVertical: Spacing.sm,
    },
    emptyIconCircle: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: Spacing.xs,
    },
    emptyTitle: {
      fontWeight: '600',
      fontSize: 14,
    },
    emptyText: {
      textAlign: 'center',
      maxWidth: 320,
      fontSize: 12,
    },
    presetButtonsRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      marginTop: Spacing.sm,
      flexWrap: 'wrap',
      justifyContent: 'center',
    },
    cancelBtn: {
      borderColor: theme.border,
    },
    cancelBtnText: {
      fontWeight: '600',
    },
    cardsList: {
      gap: Spacing.sm,
    },
    addMoreRow: {
      alignItems: 'center',
      borderRadius: BorderRadius.xl,
      borderWidth: 1,
      borderStyle: 'dashed',
      borderColor: theme.border,
    },
    connCard: {
      padding: Spacing.md,
      paddingBottom: Spacing.xs,
    },
    connTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
    },
    connTitleGroup: {
      gap: Spacing.xxs,
      flex: 1,
    },
    nameRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
    },
    providerBadge: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.pill,
    },
    e2eeBadge: {
      backgroundColor: withAlpha(theme.success, 0.14),
      flexDirection: 'row',
      alignItems: 'center',
    },
    e2eeText: {
      color: theme.successText,
      marginLeft: 2,
    },
    e2eeBox: {
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
      backgroundColor: withAlpha(theme.success, 0.08),
      gap: Spacing.xs,
    },
    providerText: {
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    connName: {
      flexShrink: 1,
      fontWeight: '600',
      fontSize: 14,
    },
    editBtn: {
      width: 32,
      height: 32,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
    },
    connBottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statusIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      flex: 1,
    },
    healthDot: { width: 8, height: 8, borderRadius: BorderRadius.circle },
    healthText: { flexShrink: 1 },
    modalContent: {
      gap: Spacing.sm,
      paddingBottom: Spacing.xxl,
    },
    authRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
    },
    authInputCol: {
      flex: 1,
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
      backgroundColor: withAlpha(theme.error, 0.1),
    },
    resultBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
    },
    resultBoxSuccess: {
      backgroundColor: withAlpha(theme.success, 0.1),
    },
    resultBoxError: {
      backgroundColor: withAlpha(theme.error, 0.1),
    },
    modalActions: {
      gap: Spacing.sm,
      marginTop: Spacing.xs,
    },
    modalPrimaryRow: {
      flexDirection: 'row',
      gap: Spacing.sm,
    },
    modalBtnCol: {
      flex: 1,
    },
    saveBtn: {
      flex: 1,
    },
  });

/** FR-PAI-03 colours: green ok, amber waiting, red error, grey untested. */
export const healthStyles = StyleSheet.create({
  ok: { backgroundColor: Palette.emerald[500] },
  queued: { backgroundColor: Palette.amber[500] },
  error: { backgroundColor: Palette.rose[500] },
  untested: { backgroundColor: Palette.slate[400] },
});
