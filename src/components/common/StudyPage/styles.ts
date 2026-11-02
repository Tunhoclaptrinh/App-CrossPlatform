import { StyleSheet } from 'react-native';
import { Spacing } from '@/constants';
import type { ThemeState } from '@/hooks/useThemeMode';
export const createStyles = (appearance: ThemeState, bottomInset: number) =>
  StyleSheet.create({
    body: { flex: 1 },
    remoteStatus: {
      marginBottom: Spacing.sm,
      gap: Spacing.sm,
    },
    syncRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
    syncText: { flex: 1, gap: Spacing.xs },
    remoteMargin: { marginHorizontal: Spacing.base },
    unavailable: { flex: 1, justifyContent: 'center', padding: Spacing.base },
    contentInsets: {
      paddingTop: Spacing.base,
      paddingBottom: bottomInset + Spacing.xxl,
    },
    content: {
      paddingHorizontal: Spacing.base,
      gap: Spacing.base,
    },
    headerTitle: {
      color:
        appearance.headerTitleColor === 'ACCENT'
          ? appearance.theme.primary
          : appearance.headerTitleColor ?? appearance.theme.text,
    },
    headerSubtitle: {
      color:
        appearance.headerSubtitleColor === 'ACCENT'
          ? appearance.theme.primary
          : appearance.headerSubtitleColor ?? appearance.theme.textSecondary,
    },
  });
