import React, { useEffect, useState } from 'react';
import { Alert, Linking, View } from 'react-native';
import { ExternalLink, Link2, Trash2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppCard, AppText } from '@/components';
import { ControlSize } from '@/constants/theme';
import { useAppStore } from '@/hooks/useAppStore';
import { useThemeMode } from '@/hooks/useThemeMode';
import { PairingSheet } from '@/screens/EveSenseSettings/components/PairingSheet';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { gatewayDashboardUrl, gatewayWorkflowPairing, listGatewayWorkflows, matchesGatewayWorkflow } from '@/services/evesense/gatewayAccount';
import type { GatewayAccount, GatewayWorkflow } from '@/services/evesense/gatewayAccount';
import { isGatewayWorkflowSignedOut } from '@/services/evesense/gatewayWorkflowAccess';
import type { PairingPayload } from '@/services/evesense/pairing';
import { deleteConnectionSecrets } from '@/services/security';
import type { createAuthStyles } from './styles';

export function GatewayWorkflows({ account, styles, showGateway, hideEmpty }: {
  account: GatewayAccount;
  styles: ReturnType<typeof createAuthStyles>;
  showGateway?: boolean;
  hideEmpty?: boolean;
}) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const connections = useAppStore(state => state.connections);
  const savedProfiles = useAppStore(state => state.accountConnectionProfiles);
  const syncAccountConnections = useAppStore(state => state.syncAccountConnections);
  const removeConnection = useAppStore(state => state.removeConnection);
  const [workflows, setWorkflows] = useState<GatewayWorkflow[]>();
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [openingDashboard, setOpeningDashboard] = useState(false);
  const [removingWorkflow, setRemovingWorkflow] = useState<string>();
  const [selected, setSelected] = useState<{ payload: PairingPayload; replacementId?: string }>();

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let mounted = true;
    setError(false);
    listGatewayWorkflows(account, controller.signal)
      .then(rows => { if (mounted) setWorkflows(rows); })
      .catch(() => { if (mounted) setError(true); })
      .finally(() => clearTimeout(timer));
    return () => {
      mounted = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [account, refresh]);

  async function openDashboard() {
    if (openingDashboard) return;
    setOpeningDashboard(true);
    const url = account.base + '/dashboard';
    try {
      const target = await gatewayDashboardUrl(url, account).catch(() => url);
      await Linking.openURL(target);
    } catch {
      Alert.alert(t('evesense.device.openFailed', { url }));
    } finally {
      setOpeningDashboard(false);
    }
  }

  function confirmRemoval(workflow: GatewayWorkflow, connectionId: string) {
    Alert.alert(t('evesense.connections.deleteConfirm'), workflow.name + '\n\n' + t('evesense.connections.deleteMessage'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('evesense.connections.deleteConnection'),
        style: 'destructive',
        onPress: async () => {
          setRemovingWorkflow(workflow.id);
          try {
            await removeConnection(connectionId);
            await deleteConnectionSecrets(connectionId).catch(() => undefined);
          } catch {
            Alert.alert(t('evesense.connections.deleteError'));
          } finally {
            setRemovingWorkflow(undefined);
          }
        },
      },
    ]);
  }

  if (hideEmpty && !error && !workflows?.length) return null;

  return <>
    <View style={styles.workflowWebLink}>
      <TextLinkButton title={t('evesense.gatewayWorkflows.manage')} trailingIcon={ExternalLink}
        testID="gateway-workflow-manage" loading={openingDashboard} disabled={openingDashboard} onPress={openDashboard} />
    </View>
    <AppCard style={styles.workflowCard}>
      <View style={styles.workflowHeader}>
        <AppText variant="subtitle" accessibilityRole="header">{t('evesense.gatewayWorkflows.title')}</AppText>
        <TextLinkButton title={t('evesense.gatewayWorkflows.refresh')} testID="gateway-workflow-refresh"
          onPress={() => { setRefresh(value => value + 1); syncAccountConnections(); }} />
      </View>
      {showGateway && <AppText variant="caption">{account.base.slice('https://'.length)}</AppText>}
      {error && <AppText accessibilityLiveRegion="polite">{t('evesense.gatewayWorkflows.loadError')}</AppText>}
      {workflows?.length === 0 && <AppText>{t('evesense.gatewayWorkflows.empty')}</AppText>}
      {!workflows && !error && <AppText>{t('evesense.gatewayWorkflows.loading')}</AppText>}
      {workflows?.map(workflow => {
        const matching = connections.filter(item => item.provider === 'gateway' && matchesGatewayWorkflow(workflow, item.webhookUrl) &&
          (item.accountOwner ? item.accountOwner.email === account.user.email.toLowerCase() :
            !item.gatewayAccountId || item.gatewayAccountId === account.user.id));
        const active = matching.find(item => item.deviceId && !item.revokedAt && !isGatewayWorkflowSignedOut(item));
        const existing = active ?? matching.find(item => item.deviceId);
        const removable = existing ?? matching[0];
        const savedProfile = savedProfiles.find(profile => profile.dispatchUrl && matchesGatewayWorkflow(workflow, profile.dispatchUrl));
        const status = active ? 'connected' : workflow.access === 'owner' ? undefined : workflow.access;
        const action = active ? 'connected' : workflow.access === 'pending' ? 'resume' : 'join';
        const removing = removingWorkflow === workflow.id;
        return <View key={workflow.id} style={styles.workflowRow} testID={`gateway-workflow-row-${workflow.id}`}>
          <View style={styles.workflowDetails}>
            <AppText variant="subtitle">{workflow.name}</AppText>
            {status && <AppText variant="caption">{t(`evesense.gatewayWorkflows.${status}`)}</AppText>}
          </View>
          <View style={styles.workflowActions}>
            <AppButton variant="ghost" size="md" testID={`gateway-workflow-connect-${workflow.id}`}
              accessibilityLabel={workflow.name + ' · ' + t(`evesense.gatewayWorkflows.${action}`)}
              disabled={Boolean(active) || removing}
              leftIcon={<Link2 size={ControlSize.md.iconSize} color={theme.primary} />}
              onPress={() => setSelected({ replacementId: removable?.id ?? savedProfile?.id,
                payload: gatewayWorkflowPairing(workflow) })} />
            <AppButton variant="ghost" size="md" testID={`gateway-workflow-remove-${workflow.id}`}
              accessibilityLabel={workflow.name + ' · ' + t('evesense.connections.deleteConnection')}
              disabled={!removable || removing} loading={removing}
              leftIcon={<Trash2 size={ControlSize.md.iconSize} color={theme.errorText} />}
              onPress={() => { if (removable) confirmRemoval(workflow, removable.id); }} />
          </View>
        </View>;
      })}
    </AppCard>
    {selected && <PairingSheet payload={selected.payload} replaceConnectionId={selected.replacementId}
      onClose={() => { setSelected(undefined); setRefresh(value => value + 1); }} />}
  </>;
}
