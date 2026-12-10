import { StyleSheet } from 'react-native';
import { BorderRadius, Colors, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';
import { withAlpha } from '@/screens/EveSenseShared';
import { readableAccentColor } from '@/utils/colorContrast';

const ROUND = 40;

export const createChatStyles = (
  theme: ThemeColors,
  isDark: boolean,
  radius: RadiusPresetConfig,
  insets: { top: number; bottom: number },
) => {
  const surface = isDark ? Colors.dark : Colors.light;
  const solid = isDark ? Palette.slate[900] : Palette.white;
  const page = isDark ? '#0B1018' : '#F8F6F8';
  const accent = readableAccentColor(theme);
  const soft = withAlpha(theme.primary, isDark ? 0.24 : 0.12);
  const line = withAlpha(theme.primary, isDark ? 0.3 : 0.16);
  const card = Math.min(radius.card * 1.8, 28);
  const pill = Math.min(radius.control * 2, 26);
  const shadow = {
    shadowColor: Palette.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.35 : 0.08,
    shadowRadius: 10,
    elevation: 3,
  };

  return {
    ...StyleSheet.create({
      flex: { flex: 1 },
      screen: { flex: 1, backgroundColor: page, paddingTop: insets.top },
      hidden: { display: 'none' },
      header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        margin: Spacing.md,
        marginBottom: Spacing.xs,
        padding: Spacing.xs,
        borderRadius: Math.min(radius.control * 2.5, 30),
        backgroundColor: solid,
        ...shadow,
      },
      headerTitle: { flex: 1, minWidth: 0 },
      titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xxs },
      title: { ...Typography.body, fontWeight: '800', color: theme.text, flexShrink: 1 },
      subtitle: { ...Typography.caption, color: theme.textSecondary },
      iconButton: { width: ROUND, height: ROUND, borderRadius: ROUND / 2, alignItems: 'center', justifyContent: 'center' },
      iconSoft: { backgroundColor: soft },
      iconSolid: { backgroundColor: theme.primary },
      disabled: { opacity: 0.4 },
      body: { flex: 1 },
      bodyContent: { flexGrow: 1, justifyContent: 'flex-end', padding: Spacing.md, gap: Spacing.sm },
      /** Nothing written yet: the welcome sits in the middle instead of at the bottom. */
      bodyEmpty: { justifyContent: 'center' },

      // Empty state
      hero: { gap: Spacing.sm },
      tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
      tile: {
        width: '48.5%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        padding: Spacing.sm,
        borderRadius: pill,
        backgroundColor: solid,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: line,
      },
      tileText: { flex: 1 },
      strong: { ...Typography.body2, fontWeight: '700', color: theme.text },
      muted: { ...Typography.caption, color: theme.textSecondary },
      centerText: { ...Typography.caption, color: theme.textSecondary, textAlign: 'center' },
      sectionLabel: { ...Typography.caption, fontWeight: '700', color: theme.textSecondary, textTransform: 'uppercase' },
      resume: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.sm,
        padding: Spacing.sm,
        borderRadius: pill,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: theme.primary,
        backgroundColor: solid,
      },
      link: { ...Typography.body2, fontWeight: '700', color: accent },

      // Chips
      chipRail: { flexGrow: 0, flexShrink: 0 },
      chipRow: { flexDirection: 'row', gap: Spacing.xs, paddingHorizontal: Spacing.md, paddingVertical: Spacing.xxs },
      wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs },
      chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        minHeight: 34,
        paddingHorizontal: Spacing.md,
        borderRadius: pill,
        backgroundColor: solid,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: line,
      },
      chipOn: { backgroundColor: theme.primary, borderColor: theme.primary },
      chipText: { ...Typography.caption, fontWeight: '700', color: theme.text },
      chipTextOn: { color: Palette.white },

      // Thread
      mine: {
        alignSelf: 'flex-end',
        maxWidth: '82%',
        paddingHorizontal: Spacing.md,
        paddingVertical: Spacing.sm,
        borderRadius: pill,
        borderBottomRightRadius: Spacing.xs,
        backgroundColor: theme.primary,
      },
      mineSelected: { opacity: 0.75 },
      mineText: { ...Typography.body2, color: Palette.white },
      messageRow: { gap: Spacing.xxs },
      messageFooter: { flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', gap: Spacing.xs },
      menu: { alignSelf: 'flex-end', width: 260, borderRadius: card, backgroundColor: solid, paddingVertical: Spacing.xs, ...shadow },
      menuItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.base, minHeight: 42 },
      menuText: { ...Typography.body2, fontWeight: '600', color: theme.text },
      dangerText: { color: theme.errorText },
      buttonRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: Spacing.sm, padding: Spacing.sm },
      photoCard: { alignSelf: 'flex-end', width: '72%', padding: Spacing.xs, gap: Spacing.xs, borderRadius: card, backgroundColor: solid, ...shadow },
      photo: { width: '100%', height: 150, borderRadius: card - Spacing.xs },
      fileRow: {
        alignSelf: 'flex-end',
        maxWidth: '90%',
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        paddingLeft: Spacing.sm,
        borderRadius: pill,
        backgroundColor: solid,
        ...shadow,
      },
      fileName: { flexShrink: 1, paddingVertical: Spacing.xs },
      draftCard: { padding: Spacing.md, borderRadius: card, borderWidth: 1.5, borderColor: theme.primary, backgroundColor: solid },
      draftTitle: { ...Typography.caption, fontWeight: '800', color: accent, letterSpacing: 0.4 },
      between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
      fieldRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm, minHeight: 34 },
      fieldValue: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xxs, flexShrink: 1 },
      reply: { alignSelf: 'flex-start', maxWidth: '88%', padding: Spacing.md, borderRadius: pill, borderBottomLeftRadius: Spacing.xs, backgroundColor: solid, ...shadow },
      replyText: { ...Typography.body2, color: theme.text },
      replyError: { borderWidth: 1, borderColor: theme.errorText },
      notice: { ...Typography.caption, color: theme.textSecondary, textAlign: 'center' },
      error: { ...Typography.caption, color: theme.errorText, textAlign: 'center' },

      // Docks
      dock: { paddingBottom: Math.max(insets.bottom, Spacing.sm), gap: Spacing.xs },
      sendBar: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs, paddingHorizontal: Spacing.md },
      destination: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: Spacing.xs,
        maxWidth: '42%',
        minHeight: ROUND + 4,
        paddingHorizontal: Spacing.md,
        borderRadius: pill,
        backgroundColor: solid,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: line,
      },
      sendButton: { flex: 1 },
      composer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: Spacing.xxs,
        marginHorizontal: Spacing.md,
        padding: Spacing.xs,
        borderRadius: Math.min(radius.control * 2.5, 30),
        backgroundColor: solid,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: line,
        ...shadow,
      },
      input: { flex: 1, maxHeight: 110, minHeight: ROUND, paddingHorizontal: Spacing.xs, ...Typography.body2, color: theme.text },
      recordBar: { backgroundColor: isDark ? '#2A1620' : '#FDEBF0', borderColor: theme.primary, alignItems: 'center' },
      recordDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: theme.errorText, marginLeft: Spacing.sm },
      recordText: { ...Typography.body2, fontWeight: '700', color: theme.text },

      wave: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 28 },
      waveBar: { width: 3, borderRadius: 2, backgroundColor: theme.primary },
      recordWave: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: ROUND },

      // Panels
      overlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, justifyContent: 'flex-end' },
      veil: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(15, 23, 42, 0.45)' },
      panel: { maxHeight: '86%', borderTopLeftRadius: card, borderTopRightRadius: card, backgroundColor: page, paddingBottom: Math.max(insets.bottom, Spacing.md) },
      panelFull: { flex: 1, backgroundColor: page, paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, Spacing.md) },
      panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: Spacing.base },
      panelTitle: { ...Typography.h3, fontWeight: '800', color: theme.text },
      panelContent: { paddingHorizontal: Spacing.base, paddingBottom: Spacing.base, gap: Spacing.sm },
      group: { borderRadius: card, backgroundColor: solid, overflow: 'hidden' },
      row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, minHeight: 54, paddingHorizontal: Spacing.md },
      rowDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: line },
      rowText: { flex: 1 },
      actions: { flexDirection: 'row', flexWrap: 'wrap', rowGap: Spacing.md },
      action: { width: '25%', alignItems: 'center', gap: Spacing.xxs },
      actionIcon: { width: 54, height: 54, borderRadius: BorderRadius.circle, alignItems: 'center', justifyContent: 'center', backgroundColor: soft },
      textField: {
        minHeight: 46,
        paddingHorizontal: Spacing.base,
        borderRadius: pill,
        backgroundColor: solid,
        borderWidth: StyleSheet.hairlineWidth,
        borderColor: line,
        color: theme.text,
        ...Typography.body2,
      },
      multiline: { minHeight: 80, paddingVertical: Spacing.sm, textAlignVertical: 'top' },
      amount: { ...Typography.h1, fontWeight: '800', color: theme.text, textAlign: 'center' },
      keypad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: Spacing.xs },
      key: { width: '32%', height: 46, borderRadius: pill, alignItems: 'center', justifyContent: 'center', backgroundColor: solid },
      keyText: { ...Typography.h3, color: theme.text },

      // Photo editor
      photoStage: { height: 380, alignItems: 'center', justifyContent: 'center' },
      stageOverlay: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
      stageImage: { width: '100%', height: '100%' },
      cover: { position: 'absolute', backgroundColor: Palette.black },
      cropBox: { position: 'absolute', borderWidth: 2, borderColor: theme.primary, borderStyle: 'dashed' },
      toolBar: { flexDirection: 'row', justifyContent: 'space-around', paddingBottom: Spacing.sm },
      tool: { alignItems: 'center', gap: Spacing.xxs },
    }),
    accent,
    icon: theme.textSecondary,
    white: Palette.white,
    danger: theme.errorText,
    placeholder: surface === Colors.dark ? Palette.slate[400] : Palette.slate[500],
    penColor: '#D92D4B',
  };
};

export type ChatStyles = ReturnType<typeof createChatStyles>;
