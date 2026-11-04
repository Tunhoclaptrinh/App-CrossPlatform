import { StyleSheet } from 'react-native';
import { BorderRadius, ControlSize, Spacing, Typography } from '@/constants';
import type { ThemeColors } from '@/constants/colors';

export const createStyles = (theme: ThemeColors) => StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  heading: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  headingText: { flex: 1, gap: Spacing.xs },
  iconTile: { width: ControlSize.md.height, height: ControlSize.md.height, borderRadius: BorderRadius.md, backgroundColor: theme.primaryLight, alignItems: 'center', justifyContent: 'center' },
  iconButton: { minWidth: ControlSize.md.height, minHeight: ControlSize.md.height },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  filter: { minHeight: ControlSize.md.height, maxWidth: '100%' },
  inactiveFilterText: { color: theme.textSecondary },
  empty: { gap: Spacing.md, paddingVertical: Spacing.md },
  entry: { gap: Spacing.xs, borderTopWidth: 1, borderTopColor: theme.borderStrong, paddingTop: Spacing.md },
  taskName: { fontWeight: Typography.title.fontWeight },
  metadata: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  statusBadge: { maxWidth: '100%', flexShrink: 1, height: 'auto', minHeight: ControlSize.badgeHeightSm, paddingVertical: Spacing.xs },
  detailButton: { alignSelf: 'flex-start', minHeight: ControlSize.md.height, maxWidth: '100%' },
  details: { gap: Spacing.sm, padding: Spacing.md, borderRadius: BorderRadius.md, backgroundColor: theme.background },
});
