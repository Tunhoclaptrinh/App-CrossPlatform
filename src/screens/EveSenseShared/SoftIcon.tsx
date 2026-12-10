import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { BorderRadius, ControlSize } from '@/constants';
import { useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils';
import { withAlpha } from './color';

export interface SoftIconProps {
  icon: LucideIcon;
}

/** One quiet accent circle, used for row, tile and header icons on every tab. */
export const SoftIcon: React.FC<SoftIconProps> = ({ icon: Icon }) => {
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        circle: {
          width: ControlSize.sm.height,
          height: ControlSize.sm.height,
          borderRadius: BorderRadius.circle,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: withAlpha(theme.primary, isDark ? 0.24 : 0.12),
        },
      }),
    [theme.primary, isDark],
  );
  return (
    <View style={styles.circle}>
      <Icon size={18} color={readableAccentColor(theme)} />
    </View>
  );
};
