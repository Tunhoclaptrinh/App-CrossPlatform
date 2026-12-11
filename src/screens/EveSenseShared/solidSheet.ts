import { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import { Colors } from '@/constants';
import { useThemeMode } from '@/hooks';

/**
 * Opaque surface for AppBottomSheet. The glass theme makes cards translucent,
 * so the list behind a sheet showed through its text.
 */
export function useSolidSheetStyle() {
  const { isDark } = useThemeMode();
  return useMemo(
    () =>
      StyleSheet.create({
        sheet: { backgroundColor: Colors[isDark ? 'dark' : 'light'].card },
      }).sheet,
    [isDark],
  );
}
