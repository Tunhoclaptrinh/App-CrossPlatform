import React, { useMemo } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ChevronRight, Plus } from 'lucide-react-native';
import { AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { PressableScale } from '@/screens/EveSenseShared';
import type { AutomationConnection } from '@/types/evesense';
import { isGatewayWorkflowSignedOut } from '@/services/evesense/gatewayWorkflowAccess';
import { PROVIDERS, ProviderMark, webhookHost } from './ProviderMark';
import { createConnectionStyles } from './styles';

export { webhookHost };

export interface ConnectionOverviewProps {
  connections: AutomationConnection[];
  onOpen(): void;
}

/** Destinations drawn as connections (type, host, test state), not as menu rows. */
export const ConnectionOverview: React.FC<ConnectionOverviewProps> = ({
  connections,
  onOpen,
}) => {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const styles = useMemo(
    () => createConnectionStyles(theme, isDark),
    [theme, isDark],
  );

  return (
    <View style={styles.list}>
      {connections.map(connection => {
        const provider = PROVIDERS[connection.provider] ?? PROVIDERS.custom;
        const host = webhookHost(connection.webhookUrl);
        const signedOut = isGatewayWorkflowSignedOut(connection);
        const state = signedOut ? 'untested' : connection.revokedAt ? 'revoked' : connection.lastTestStatus ?? 'untested';
        const detail = [provider.name, host].filter(Boolean).join(' · ');
        const status = signedOut ? t('evesense.delivery.errors.gatewaySignedOut') : connection.revokedAt
          ? t('evesense.device.revokedShort')
          : t(`evesense.settings.connectionState.${state}`);
        return (
          <PressableScale
            key={connection.id}
            testID={`settings-connection-${connection.id}`}
            accessibilityLabel={`${connection.name}, ${detail}, ${status}`}
            onPress={onOpen}
            style={styles.card}
          >
            <ProviderMark provider={connection.provider} />
            <View style={styles.copy}>
              <AppText style={styles.name} numberOfLines={1}>
                {connection.name}
              </AppText>
              <AppText style={styles.detail} numberOfLines={1}>
                {detail}
              </AppText>
              <View style={styles.status}>
                <View style={[styles.dot, styles[state]]} />
                <AppText style={styles.detail}>{status}</AppText>
              </View>
            </View>
            <ChevronRight size={18} color={theme.textSecondary} />
          </PressableScale>
        );
      })}
      <PressableScale
        testID="settings-add-connection"
        accessibilityLabel={t('evesense.settings.addConnection')}
        onPress={onOpen}
        style={styles.add}
      >
        <Plus size={16} color={styles.addText.color} />
        <AppText style={styles.addText}>
          {t('evesense.settings.addConnection')}
        </AppText>
      </PressableScale>
    </View>
  );
};
