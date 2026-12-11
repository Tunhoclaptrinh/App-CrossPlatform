import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  Cloud,
  Smartphone,
} from 'lucide-react-native';
import { AppText } from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics, readableAccentColor } from '@/utils';
import { SectionLabel } from '@/screens/EveSenseShared/Disclosure';
import type { RoutingMode } from '@/types/evesense';
import type { RoutingOption } from './types';
import { createStyles } from './styles';

const options: RoutingOption[] = [
  { mode: 'hybrid_auto', icon: Sparkles },
  { mode: 'cloud_ai', icon: Cloud },
  { mode: 'edge_local', icon: Smartphone },
];

export const RoutingModePicker = () => {
  const { t } = useTranslation();
  const { theme, hapticsEnabled } = useThemeMode();
  const styles = createStyles(theme);
  const accentColor = readableAccentColor(theme);
  const mode = useAppStore(state => state.routingMode);
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const save = async (next: RoutingMode) => {
    if (saving || next === mode || hydration !== 'ready') return;
    setSaving(true);
    setError(false);
    try {
      await useAppStore.getState().setRoutingMode(next);
      if (hapticsEnabled) haptics.selection();
    } catch {
      setError(true);
    } finally {
      setSaving(false);
    }
  };
  return (
    <View style={styles.section}>
      <SectionLabel>{t('evesense.router.settingsTitle')}</SectionLabel>
      <View
        style={styles.list}
        accessibilityRole="radiogroup"
        accessibilityLabel={t('evesense.router.settingsTitle')}
      >
        {options.map(({ mode: value, icon: Icon }) => (
          <TouchableOpacity
            key={value}
            testID={`routing-mode-${value}`}
            accessibilityRole="radio"
            accessibilityLabel={t(`evesense.router.modes.${value}.title`)}
            accessibilityState={{ checked: value === mode, disabled: saving || hydration !== 'ready' }}
            disabled={saving || hydration !== 'ready'}
            activeOpacity={0.75}
            style={[styles.option, value === mode && styles.selected]}
            onPress={() => {
              save(value);
            }}
          >
            <Icon size={16} color={value === mode ? accentColor : theme.textSecondary} />
            <AppText style={[styles.optionText, value === mode && styles.optionTextSelected]} numberOfLines={1}>
              {t(`evesense.router.modes.${value}.short`)}
            </AppText>
          </TouchableOpacity>
        ))}
      </View>
      <View style={styles.descriptions}>
        {options.map(({ mode: value }) => (
          <AppText
            key={value}
            testID={`routing-mode-description-${value}`}
            style={[
              styles.description,
              value === mode && styles.descriptionSelected,
            ]}
          >
            <AppText
              style={[
                styles.description,
                styles.descriptionName,
                value === mode && styles.descriptionSelected,
              ]}
            >
              {t(`evesense.router.modes.${value}.short`)}
              {value === 'hybrid_auto'
                ? ` (${t('evesense.router.recommended')})`
                : ''}
              {': '}
            </AppText>
            {t(`evesense.router.modes.${value}.description`)}
          </AppText>
        ))}
      </View>
      {error && (
        <AppText accessibilityRole="alert" style={styles.error}>
          {t('evesense.storageError')}
        </AppText>
      )}
    </View>
  );
};
