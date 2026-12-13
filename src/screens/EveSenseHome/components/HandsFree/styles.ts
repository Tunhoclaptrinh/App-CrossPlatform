import { Animated, StyleSheet } from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { BorderRadius, Palette, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';
import type { RadiusPresetConfig } from '@/constants/theme';

const ORB = Spacing.massive * 2 + Spacing.xxl;
const STAGE = 240;

export const createHandsFreeStyles = (theme: ThemeColors, radius: RadiusPresetConfig, insets: EdgeInsets, isDark: boolean) =>
  StyleSheet.create({
    root: {
      flex: 1,
      gap: Spacing.base,
      paddingHorizontal: Spacing.base,
      paddingTop: insets.top + Spacing.md,
      paddingBottom: insets.bottom + Spacing.base,
      // Opaque even on the glass surface: this covers the whole screen.
      backgroundColor: isDark ? Palette.slate[900] : Palette.white,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
    headerCopy: { flex: 1 },
    title: { ...Typography.h3, fontWeight: '800', color: theme.text },
    status: { ...Typography.caption, color: theme.textSecondary },
    close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
    stage: {
      height: STAGE,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: Math.min(radius.card * 1.8, 32),
    },
    ring: {
      position: 'absolute',
      width: ORB,
      height: ORB,
      borderRadius: BorderRadius.circle,
      borderWidth: 3,
      borderColor: theme.primary,
    },
    orb: {
      width: ORB,
      height: ORB,
      borderRadius: BorderRadius.circle,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255, 255, 255, 0.14)',
    },
    transcriptBox: { flex: 1 },
    transcriptContent: { flexGrow: 1, justifyContent: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.md },
    label: { ...Typography.caption, textAlign: 'center', color: theme.textSecondary },
    replyBox: { gap: Spacing.xs, marginBottom: Spacing.base },
    reply: { ...Typography.body2, textAlign: 'center', color: theme.text },
    transcript: { ...Typography.h3, fontWeight: '700', textAlign: 'center', color: theme.text },
    placeholder: { ...Typography.body2, textAlign: 'center', color: theme.textSecondary },
    footnote: { ...Typography.caption, textAlign: 'center', color: theme.textSecondary },
    error: { ...Typography.caption, textAlign: 'center', color: theme.errorText },
    links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: Spacing.base },
  });

export const createPulseStyle = (pulse: Animated.Value) => ({
  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.5] }) }],
});
