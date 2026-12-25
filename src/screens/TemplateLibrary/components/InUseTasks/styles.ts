import { StyleSheet } from 'react-native';
import { BorderRadius, Spacing, Typography } from '@/constants';
import type { useThemeMode } from '@/hooks';
import type { TaskUsageState } from '@/services/evesense/taskUsage';

type Theme = ReturnType<typeof useThemeMode>['theme'];

export const createStyles = (theme: Theme) =>
  StyleSheet.create({
    section: { gap: Spacing.sm },
    list: { gap: Spacing.sm },
    /** The status badge sits on the template picture like a sticker. */
    stamp: { position: 'absolute', top: Spacing.sm, right: Spacing.sm },
    stampDot: { width: 6, height: 6, borderRadius: BorderRadius.circle },
    header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.xs },
    titleGroup: { flex: 1, minWidth: 0, gap: Spacing.xxs },
    name: { ...Typography.body, fontWeight: '800', letterSpacing: -0.2, color: theme.text },
    template: { ...Typography.caption, color: theme.textSecondary },
    route: { marginHorizontal: 0 },
    missingText: { color: theme.errorText },
    addTitle: { color: theme.primary, fontWeight: '700' },
  });

/** Dot colour inside the status badge: green ok, amber waiting, red error, grey untested. */
export const createDotStyles = (theme: Theme) =>
  StyleSheet.create<Record<TaskUsageState, { backgroundColor: string }>>({
    ok: { backgroundColor: theme.successText },
    queued: { backgroundColor: theme.warningText },
    error: { backgroundColor: theme.errorText },
    revoked: { backgroundColor: theme.errorText },
    missing: { backgroundColor: theme.errorText },
    untested: { backgroundColor: theme.textSecondary },
  });
