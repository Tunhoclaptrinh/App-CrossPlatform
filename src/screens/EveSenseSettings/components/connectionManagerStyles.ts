import { StyleSheet } from 'react-native';
import { Palette } from '@/constants';
import type { ThemeColors } from '@/constants';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants/theme';
import { withAlpha } from '@/screens/EveSenseShared/color';

export const createStyles = (theme: ThemeColors) =>
  StyleSheet.create({
    container: {
      gap: Spacing.sm,
    },
    usageRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.xs },
    usageLabel: { ...Typography.caption, color: theme.textSecondary },
    usageChip: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.pill,
      backgroundColor: withAlpha(theme.primary, 0.1),
      maxWidth: '70%',
    },
    usageChipText: { ...Typography.caption, fontWeight: '600', color: theme.primary },
    unusedPill: {
      paddingHorizontal: Spacing.sm,
      paddingVertical: Spacing.xxs,
      borderRadius: BorderRadius.pill,
      backgroundColor: theme.warningLight,
    },
    unusedText: { ...Typography.caption, fontWeight: '600', color: theme.warningText },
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
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      alignItems: 'center',
      columnGap: Spacing.lg,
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
    connActions: {
      flexDirection: 'row',
      gap: Spacing.sm,
    },
    workflowRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.border,
      paddingTop: Spacing.xs,
    },
    workflowName: {
      flex: 1,
    },
    connIconButton: {
      width: ControlSize.iconBtnSm,
      height: ControlSize.iconBtnSm,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: withAlpha(theme.text, 0.05),
    },
    connBottomRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: Spacing.sm,
    },
    statusIndicator: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: Spacing.xs,
      flex: 1,
      minWidth: 0,
    },
    // Lines the dot up with the first line of text, which may now wrap.
    healthDot: { width: 8, height: 8, borderRadius: BorderRadius.circle, marginTop: 6 },
    healthTextGroup: { flex: 1, minWidth: 0, gap: 2 },
    healthText: { flexShrink: 1 },
    healthHint: { flexShrink: 1, opacity: 0.85 },
    // The test action keeps its full label; the status text wraps instead.
    testAction: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    revokedText: { color: theme.errorText, fontWeight: '600' },
    connBottomRowStacked: { flexDirection: 'column', alignItems: 'stretch', gap: Spacing.xs },
    testActionStacked: { alignSelf: 'flex-end' },
    modalContent: {
      gap: Spacing.sm,
      paddingBottom: Spacing.xxl,
    },
    // Stacked: side by side, both placeholders were cut off on phone widths.
    authRow: {
      gap: Spacing.sm,
    },
    authInputCol: {
      width: '100%',
    },
    errorBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: Spacing.xs,
      padding: Spacing.sm,
      borderRadius: BorderRadius.md,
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
    // Delete is outlined in the error colour so it never looks like the filled Save next to it.
    deleteBtn: {
      backgroundColor: 'transparent',
      borderColor: theme.errorText,
      borderWidth: 1.5,
    },
    deleteBtnText: {
      color: theme.errorText,
    },
  });

/** FR-PAI-03 colours: green ok, amber waiting, red error, grey untested. */
export const healthStyles = StyleSheet.create({
  ok: { backgroundColor: Palette.emerald[500] },
  queued: { backgroundColor: Palette.amber[500] },
  error: { backgroundColor: Palette.rose[500] },
  untested: { backgroundColor: Palette.slate[400] },
  revoked: { backgroundColor: Palette.rose[700] },
});
