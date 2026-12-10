import { Spacing } from '@/constants';

/**
 * Side padding that lines content up with the edges of the floating header.
 * The gap under the header belongs to ScreenWrapper, which overrides paddingTop.
 */
export const screenRhythm = {
  paddingHorizontal: Spacing.md,
} as const;
