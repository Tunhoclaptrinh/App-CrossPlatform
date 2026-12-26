import React, { useMemo } from 'react';
import { AppCard, AppSegmentedControl, AppText } from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import type { ThemePresetId } from '@/themes/types';
import { createStyles } from './styles';

export const ThemePresetPicker: React.FC = () => {
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const preset = useAppStore(state => state.themePreset);
  const apply = useAppStore(state => state.applyThemePreset);
  const language = useAppStore(state => state.language);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const vi = language === 'vi';
  return (
    <AppCard surface="theme" gap="md" padding="md">
      <AppText variant="subtitle">{vi ? 'Bộ giao diện' : 'Theme preset'}</AppText>
      <AppSegmentedControl<ThemePresetId>
        value={preset}
        onChange={apply}
        disabled={hydration !== 'ready'}
        fullWidth
        options={[
          { value: 'default', label: vi ? 'Base gốc' : 'Original base' },
          { value: 'evesense', label: 'EveSense' },
        ]}
      />
      <AppText variant="caption" style={styles.description}>
        {preset === 'default'
          ? vi ? 'Sáng, kính Apple Glass và nền Aurora.' : 'Light, Apple Glass and an Aurora background.'
          : vi ? 'Tối, bề mặt Liquid và nền tối giản.' : 'Dark, Liquid surfaces and a minimal background.'}
      </AppText>
    </AppCard>
  );
};
