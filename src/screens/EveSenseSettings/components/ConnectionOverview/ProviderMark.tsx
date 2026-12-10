import React, { useMemo } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import type { AutomationProvider } from '@/types/evesense';
import { createConnectionStyles } from './styles';

export const PROVIDERS: Record<AutomationProvider, { name: string; mark: string }> = {
  make: { name: 'Make.com', mark: 'M' },
  n8n: { name: 'n8n', mark: 'n8' },
  zapier: { name: 'Zapier', mark: 'Z' },
  gateway: { name: 'Gateway', mark: 'GW' },
  custom: { name: 'Webhook', mark: '{ }' },
  device: { name: 'Device', mark: '•' },
};

/** Host only: the path of a webhook is its secret and is never shown. */
export const webhookHost = (url: string) =>
  /^[a-z]+:\/\/(?:[^/?#@]*@)?([^/?#]+)/i.exec(url.trim())?.[1] ?? '';

/** Square monogram of the platform, shared by every connection card. */
export const ProviderMark: React.FC<{ provider: AutomationProvider }> = ({ provider }) => {
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(() => createConnectionStyles(theme, isDark), [theme, isDark]);
  return (
    <View style={styles.mark}>
      <AppText style={styles.markText}>{(PROVIDERS[provider] ?? PROVIDERS.custom).mark}</AppText>
    </View>
  );
};
