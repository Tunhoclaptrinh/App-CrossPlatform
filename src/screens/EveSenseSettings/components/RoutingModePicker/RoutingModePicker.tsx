import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  Sparkles,
  Cloud,
  Smartphone,
  Check,
  Workflow,
} from 'lucide-react-native';
import { AppBadge, AppCard, AppText,
  CupertinoIconTile,
} from '@/components';
import { Palette } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import { haptics, readableAccentColor } from '@/utils';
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
  const { theme, isDark, hapticsEnabled } = useThemeMode();
  const styles = createStyles(theme, isDark);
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
      <View style={styles.heading}>
        <CupertinoIconTile icon={Workflow} baseColor={theme.primary} size="sm" />
        <AppText style={styles.headingText}>
          {t('evesense.router.settingsTitle')}
        </AppText>
      </View>
      <AppCard surface="theme" variant="glass" shadow="none" gap="md">
        <AppText style={styles.subtitle}>
          {t('evesense.router.settingsDescription')}
        </AppText>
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
              accessibilityState={{
                checked: value === mode,
                disabled: saving || hydration !== 'ready',
              }}
              disabled={saving || hydration !== 'ready'}
              activeOpacity={0.75}
              style={[styles.option, value === mode && styles.selected]}
              onPress={() => {
                save(value);
              }}
            >
              <View style={styles.icon}>
                <Icon size={21} color={accentColor} />
              </View>
              <View style={styles.content}>
                <View style={styles.titleRow}>
                  <AppText style={styles.title}>
                    {t(`evesense.router.modes.${value}.title`)}
                  </AppText>
                  {value === 'hybrid_auto' && (
                    <AppBadge
                      label={t('evesense.router.recommended')}
                      variant="info"
                      size="sm"
                    />
                  )}
                </View>
                <AppText style={styles.description}>
                  {t(`evesense.router.modes.${value}.description`)}
                </AppText>
              </View>
              <View
                style={[
                  styles.indicator,
                  value === mode && styles.indicatorSelected,
                ]}
              >
                {value === mode && <Check size={13} color={Palette.white} />}
              </View>
            </TouchableOpacity>
          ))}
        </View>
        {error && (
          <AppText accessibilityRole="alert" style={styles.error}>
            {t('evesense.storageError')}
          </AppText>
        )}
        <AppText style={styles.footer}>
          {t('evesense.router.settingsFooter')}
        </AppText>
      </AppCard>
    </View>
  );
};
