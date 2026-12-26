import React, { useMemo } from 'react';
import { View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useThemeMode } from '@/hooks';
import { readableAccentColor } from '@/utils';
import { createSoftIconStyles } from './softIconStyles';

export interface SoftIconProps {
  icon: LucideIcon;
}

/** One quiet accent circle, used for row, tile and header icons on every tab. */
export const SoftIcon: React.FC<SoftIconProps> = ({ icon: Icon }) => {
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(
    () => createSoftIconStyles(theme.primary, isDark),
    [theme.primary, isDark],
  );
  return (
    <View style={styles.circle}>
      <Icon size={18} color={readableAccentColor(theme)} />
    </View>
  );
};
