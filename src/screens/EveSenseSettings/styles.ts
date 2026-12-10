import { StyleSheet } from 'react-native';
import { Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants';
import { createEveSenseStyles } from '../eveSenseStyles';
import { screenRhythm } from '@/screens/EveSenseShared/screenRhythm';

export const createStyles = (theme: ThemeColors) => ({
  ...createEveSenseStyles(theme),
  ...StyleSheet.create({
    content: {
      ...screenRhythm,
      flexGrow: 1,
      paddingBottom: Spacing.massive * 2 + Spacing.base,
      gap: Spacing.lg,
    },
    section: { gap: Spacing.sm },
    // List groups carry their own bottom margin; the screen gap already spaces them.
    group: { marginBottom: Spacing.none },
    headerLeft: { minWidth: 0, marginRight: Spacing.sm },
    // Same type and inset as the AppListGroup headings above and below.
    groupTitle: {
      ...Typography.caption,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      color: theme.textSecondary,
      paddingHorizontal: Spacing.base,
    },
    groupHint: {
      ...Typography.caption,
      color: theme.textSecondary,
      paddingHorizontal: Spacing.base,
    },
  }),
});
