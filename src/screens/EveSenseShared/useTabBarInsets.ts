import { useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getNavHeight } from '@/components/common/AppBottomNav/styles';

/** Matches MainTabs: floating-pill AppBottomNav at the default `md` size. */
const TAB_BAR_SIZE = 'md' as const;
const MIN_BOTTOM_PADDING = 12;
const INDICATOR_GAP = 8;

/**
 * The floating bottom nav lives in an absolute layer, so React Navigation cannot
 * measure it. This mirrors AppBottomNav's own geometry (bar height + bottom safe
 * area padding) so tab screens can stop their scroll indicator above the nav.
 */
export function useTabBarIndicatorInsets() {
  const { bottom } = useSafeAreaInsets();
  return useMemo(() => {
    const footprint =
      getNavHeight(TAB_BAR_SIZE, true) + Math.max(bottom, MIN_BOTTOM_PADDING);
    return { top: INDICATOR_GAP, bottom: footprint + INDICATOR_GAP, right: 1.5 };
  }, [bottom]);
}
