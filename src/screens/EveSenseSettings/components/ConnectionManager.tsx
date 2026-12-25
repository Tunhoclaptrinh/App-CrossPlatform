import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import {
  Globe,
  Plus,
  Trash2,
  Eye,
  Settings,
  AlertCircle,
  ShieldCheck,
  ScanQrCode,
  Link2,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { useThemeMode } from '@/hooks/useThemeMode';
import { useAppStore } from '@/hooks/useAppStore';
import {
  AppCard,
  AppButton,
  AppInput,
  AppText,
  AppBottomSheet,
  ConfirmDialog,
  AppSegmentedControl,
  AppSwitch,
} from '@/components/common';
import { useToast } from '@/components/common/AppToast';
import { SectionLabel, TextLinkButton, usePairingState } from '@/screens/EveSenseShared';
import { scanQrCode } from '@/services/device';
import { PairingSheet } from './PairingSheet';
import { BorderRadius } from '@/constants/theme';
import type {
  AutomationConnection,
  AutomationProvider,
  SaveConnectionInput,
} from '@/types/evesense';
import {
  connectionHealth,
  connectionTestText,
  offlineQueue,
  onOutboxChanged,
} from '@/services/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import type { PairingPayload } from '@/services/evesense/pairing';
import type { AccountConnectionProfile } from '@/services/evesense/accountConnections';
import { accountForGateway, gatewayWorkflowPairing, matchesGatewayWorkflow } from '@/services/evesense/gatewayAccount';
import type { GatewayWorkflow } from '@/services/evesense/gatewayAccount';
import { gatewayAdminBase } from '@/services/evesense/gatewayAdmin';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
import { tasksUsing } from '@/services/evesense/taskUsage';
import type { DispatchHistoryEntry } from '@/services/evesense/dispatchHistory';
import {
  classifyEndpoint,
  deleteConnectionSecrets,
  generateSecret,
  resolveConnection,
  saveConnectionSecrets,
} from '@/services/security';
import { generateId } from '@/utils/id';
import { useSegmentedLook } from '@/screens/EveSenseShared/segmented';

import { PROVIDERS, ProviderMark, webhookHost } from './ConnectionOverview/ProviderMark';
import { DeviceInfo } from './ConnectionOverview/DeviceInfo';
import { GatewayDeviceAdmin } from './ConnectionOverview/GatewayDeviceAdmin';
import { groupGatewayConnections } from './ConnectionOverview/gatewayConnectionGroups';
import type { useAccountGatewayWorkflows } from './ConnectionOverview/useAccountGatewayWorkflows';
import { matchesSettings } from '../settingsSearch';
import { createStyles, healthStyles } from './connectionManagerStyles';
import { isGatewayWorkflowSignedOut } from '@/services/evesense/gatewayWorkflowAccess';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';

const CONNECTION_PRESETS: Array<{ provider: AutomationProvider; title: string }> = [
  { provider: 'make', title: 'Make.com' },
  { provider: 'n8n', title: 'n8n' },
  { provider: 'gateway', title: 'Gateway (Docker)' },
  { provider: 'zapier', title: 'Zapier' },
];

export const matchesConnection = (query: string, conn: AutomationConnection) =>
  matchesSettings(query, conn.name, PROVIDERS[conn.provider]?.name ?? '', webhookHost(conn.webhookUrl));

const emptyGatewayCatalog = { groups: [], loading: false, error: false, reload: () => undefined };

export const ConnectionManager: React.FC<{
  query?: string;
  gatewayCatalog?: ReturnType<typeof useAccountGatewayWorkflows>;
}> = ({ query = '', gatewayCatalog = emptyGatewayCatalog }) => {
  const { t } = useTranslation();
  const toast = useToast();
  const solid = useSolidSheetStyle();
  const segmentedLook = useSegmentedLook();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const connections = useAppStore(state => state.connections);
  const hiddenGatewayWorkflows = useAppStore(state => state.hiddenGatewayWorkflows);
  const hideGatewayWorkflow = useAppStore(state => state.hideGatewayWorkflow);
  const account = useAppStore(state => state.gatewayAccount);
  const parkedConnections = useAppStore(state => state.parkedConnections);
  const profiles = useAppStore(state => state.accountConnectionProfiles);
  const saveConnection = useAppStore(state => state.saveConnection);
  const removeConnection = useAppStore(state => state.removeConnection);
  const testConnection = useAppStore(state => state.testConnection);
  const tasks = useAppStore(state => state.quickTasks);
  const [queue, setQueue] = useState<QueuedOfflineEvent[]>([]);
  const [history, setHistory] = useState<DispatchHistoryEntry[]>([]);
  const [lanConfirmVisible, setLanConfirmVisible] = useState(false);
  const pairing = usePairingState();
  const [scanMessage, setScanMessage] = useState<string | null>(null);
  /** A refused Gateway connection being paired again from its card. */
  const [replaceId, setReplaceId] = useState<string | null>(null);
  const [profilePairing, setProfilePairing] = useState<{ token: string; payload: PairingPayload }>();
  const [pasteVisible, setPasteVisible] = useState(false);
  const [pasteLink, setPasteLink] = useState('');
  const openPaste = () => {
    setPasteLink('');
    setPasteVisible(true);
  };
  const scanPairing = async (repairId: string | null = null) => {
    setScanMessage(null);
    setReplaceId(repairId);
    try {
      const raw = await scanQrCode();
      if (raw === 'unavailable') setScanMessage(t('evesense.pairing.scanUnavailable'));
      else if (raw) pairing.open(raw);
    } catch {
      setScanMessage(t('evesense.pairing.scanUnavailable'));
    }
  };
  const reloadSignals = useCallback(async () => {
    setQueue(await offlineQueue.getQueue().catch(() => []));
    setHistory(await dispatchHistory.read().catch(() => []));
  }, []);
  useEffect(() => {
    reloadSignals();
    return onOutboxChanged(reloadSignals);
  }, [reloadSignals]);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailsOnly, setDetailsOnly] = useState(false);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState<AutomationProvider>('make');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [authHeaderKey, setAuthHeaderKey] = useState('');
  const [authHeaderValue, setAuthHeaderValue] = useState('');
  const [encryptionEnabled, setEncryptionEnabled] = useState(false);
  const [encryptionKey, setEncryptionKey] = useState('');
  const [signingSecret, setSigningSecret] = useState('');
  const [multipart, setMultipart] = useState(false);


  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  /** Fresh random secrets for a new connection (never a shared built-in default). */
  const freshSecret = async () => {
    try {
      return await generateSecret();
    } catch {
      return '';
    }
  };

  const openAddModal = async (presetProvider?: AutomationProvider, gatewayBase?: string) => {
    setEditingId(null);
    setDetailsOnly(false);
    setProvider(presetProvider || 'make');
    setName(
      gatewayBase ? PROVIDERS.gateway.name
        : presetProvider === 'make'
        ? 'Make.com Webhook'
        : presetProvider === 'n8n'
        ? 'n8n Workflow'
        : presetProvider === 'gateway'
        ? 'EveSense Gateway (Docker)'
        : presetProvider === 'zapier'
        ? 'Zapier Catch Hook'
        : ''
    );
    setWebhookUrl(
      gatewayBase ? gatewayBase + '/v1/tasks/dispatch'
        : presetProvider === 'make'
        ? 'https://hook.eu1.make.com/'
        : presetProvider === 'n8n'
        ? 'https://n8n.example.com/webhook/'
        : presetProvider === 'gateway'
        ? 'http://10.0.2.2:4000/v1/tasks/dispatch'
        : presetProvider === 'zapier'
        ? 'https://hooks.zapier.com/hooks/catch/'
        : ''
    );
    setAuthHeaderKey(presetProvider === 'gateway' ? 'x-evesense-token' : '');
    setAuthHeaderValue('');
    setEncryptionEnabled(presetProvider === 'gateway');
    setEncryptionKey(presetProvider === 'gateway' ? await freshSecret() : '');
    setSigningSecret(await freshSecret());
    setMultipart(false);
    setFormError(null);
    setModalVisible(true);
  };

  const handleProviderChange = (p: AutomationProvider) => {
    setProvider(p);
    if (!editingId) {
      if (
        !name ||
        name === 'Make.com Webhook' ||
        name === 'n8n Workflow' ||
        name === 'EveSense Gateway (Docker)' ||
        name === 'Zapier Catch Hook' ||
        name === 'Custom Webhook'
      ) {
        setName(
          p === 'make'
            ? 'Make.com Webhook'
            : p === 'n8n'
            ? 'n8n Workflow'
            : p === 'gateway'
            ? 'EveSense Gateway (Docker)'
            : p === 'zapier'
            ? 'Zapier Catch Hook'
            : 'Custom Webhook',
        );
      }
      if (
        !webhookUrl ||
        webhookUrl.startsWith('https://hook.eu1.make.com/') ||
        webhookUrl.startsWith('https://n8n.example.com/') ||
        webhookUrl.startsWith('http://10.0.2.2:4000') ||
        webhookUrl.startsWith('https://hooks.zapier.com/') ||
        webhookUrl === 'https://' ||
        webhookUrl === 'http://'
      ) {
        setWebhookUrl(
          p === 'make'
            ? 'https://hook.eu1.make.com/'
            : p === 'n8n'
            ? 'https://n8n.example.com/webhook/'
            : p === 'gateway'
            ? 'http://10.0.2.2:4000/v1/tasks/dispatch'
            : p === 'zapier'
            ? 'https://hooks.zapier.com/hooks/catch/'
            : 'https://',
        );
      }
      if (p === 'gateway') {
        if (!authHeaderKey) setAuthHeaderKey('x-evesense-token');
        setEncryptionEnabled(true);
        if (!encryptionKey) freshSecret().then(setEncryptionKey);
      }
    }
  };

  const openDetails = (stored: AutomationConnection) => {
    setEditingId(stored.id);
    setDetailsOnly(true);
    setModalVisible(true);
  };

  const openEditModal = async (stored: AutomationConnection) => {
    if (isGatewayWorkflowSignedOut(stored)) {
      openDetails(stored);
      return;
    }
    // Secrets live in the Keystore vault; read them back only for the edit form.
    const conn = await resolveConnection(stored);
    if (isGatewayWorkflowSignedOut(stored)) return;
    setEditingId(conn.id);
    setDetailsOnly(false);
    setName(conn.name);
    setProvider(conn.provider);
    setWebhookUrl(conn.webhookUrl);
    setAuthHeaderKey(conn.authHeaderKey || '');
    setAuthHeaderValue(conn.authHeaderValue || '');
    setEncryptionEnabled(conn.encryptionEnabled || false);
    setEncryptionKey(conn.encryptionKey || '');
    setSigningSecret(conn.signingSecret || (await freshSecret()));
    setMultipart(conn.payloadFormat === 'multipart');
    setFormError(null);
    setModalVisible(true);
  };

  const handleSave = async (lanConfirmed = false) => {
    if (!name.trim()) {
      setFormError(t('evesense.connections.nameRequired'));
      return;
    }
    if (provider !== 'device' && (!webhookUrl.trim() || !webhookUrl.startsWith('http'))) {
      setFormError(t('evesense.connections.urlInvalid'));
      return;
    }
    if (provider !== 'device') {
      // SRS FR-PRV-03: HTTPS for public hosts; plain HTTP only on a private network, confirmed.
      const kind = classifyEndpoint(webhookUrl);
      if (kind === 'invalid') {
        setFormError(t('evesense.connections.urlInvalid'));
        return;
      }
      if (kind === 'public-http') {
        setFormError(t('evesense.connections.httpsRequired'));
        return;
      }
      if (kind === 'lan-http' && !lanConfirmed) {
        setLanConfirmVisible(true);
        return;
      }
    }

    setSaving(true);
    setFormError(null);
    try {
      const id = editingId || generateId('conn');
      // Raw secrets go to the Keystore vault; the store keeps only a marker.
      const stored = await saveConnectionSecrets(id, {
        authHeaderValue,
        encryptionKey,
        signingSecret: provider === 'device' ? '' : signingSecret,
      });
      const input: SaveConnectionInput = {
        id,
        name: name.trim(),
        provider,
        webhookUrl: webhookUrl.trim(),
        authHeaderKey: authHeaderKey.trim() || undefined,
        authHeaderValue: stored.authHeaderValue,
        encryptionEnabled,
        encryptionKey: stored.encryptionKey,
        signingSecret: stored.signingSecret,
        payloadFormat: multipart ? 'multipart' : 'json',
      };
      await saveConnection(input);
      setModalVisible(false);
      // SRS FR-PAI-02: verify the new destination right away with a signed ping.
      if (provider !== 'device') {
        testConnection(id)
          .then(res => { if (!res.success) toast.error(res.message); })
          .catch(() => toast.error(t('evesense.connections.testError')))
          .finally(reloadSignals);
      }
    } catch {
      // Store and vault errors are technical English; say what to do instead.
      setFormError(t('evesense.connections.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const editingConnection = editingId ? connections.find(c => c.id === editingId) : undefined;
  const editingProfile = editingId ? profiles.find(profile => profile.id === editingId) : undefined;
  const readOnlyWorkflow = editingConnection && (detailsOnly || isGatewayWorkflowSignedOut(editingConnection));
  useEffect(() => {
    if (editingId && !editingConnection && !editingProfile) {
      setModalVisible(false);
      setAuthHeaderValue('');
      setSigningSecret('');
      setEncryptionKey('');
    }
  }, [editingId, editingConnection, editingProfile]);
  const groups = useMemo(
    () => groupGatewayConnections(connections, gatewayCatalog.groups, hiddenGatewayWorkflows),
    [connections, gatewayCatalog.groups, hiddenGatewayWorkflows],
  );
  const listedWorkflows = new Set(gatewayCatalog.groups.flatMap(group => group.workflows.map(workflow => workflow.dispatchUrl)));
  const savedProfiles = profiles.filter(profile =>
    matchesSettings(query, profile.name, PROVIDERS[profile.provider]?.name ?? '') &&
    !(profile.dispatchUrl && listedWorkflows.has(profile.dispatchUrl)) &&
    !connections.some(item => item.id === profile.id || (profile.dispatchUrl && profile.dispatchUrl === item.webhookUrl)) &&
    !parkedConnections.some(item => item.id === profile.id));

  async function openSavedProfile(profile: AccountConnectionProfile) {
    if (profile.provider === 'gateway' && profile.dispatchUrl) {
      if (!account) return;
      setReplaceId(profile.id);
      setProfilePairing({ token: account.token, payload: gatewayWorkflowPairing({ name: profile.name, dispatchUrl: profile.dispatchUrl }) });
      return;
    }
    await openAddModal(profile.provider);
    setEditingId(profile.id);
    setName(profile.name);
    setWebhookUrl('');
  }

  function openAvailableWorkflow(workflow: GatewayWorkflow) {
    if (!account) return;
    const local = connections.find(connection => connection.provider === 'gateway' && matchesGatewayWorkflow(workflow, connection.webhookUrl));
    const saved = profiles.find(profile => profile.dispatchUrl && matchesGatewayWorkflow(workflow, profile.dispatchUrl) &&
      !parkedConnections.some(connection => connection.id === profile.id));
    setReplaceId(local?.id ?? saved?.id ?? null);
    setProfilePairing({ token: account.token, payload: gatewayWorkflowPairing(workflow) });
  }
  const deletingConnection = deleteConfirmId ? connections.find(c => c.id === deleteConfirmId) : undefined;
  // No device API on this side: removing here does not take the phone off the Gateway list.
  const deletingPaired = deletingConnection?.provider === 'gateway' && Boolean(deletingConnection.deviceId);

  const handleDeleteConfirmed = async () => {
    if (!deleteConfirmId) return;
    const target = connections.find(c => c.id === deleteConfirmId);
    const urlsToHide = target?.provider === 'gateway'
      ? [
          target.webhookUrl,
          ...gatewayCatalog.groups.flatMap(group =>
            group.workflows
              .filter(workflow => matchesGatewayWorkflow(workflow, target.webhookUrl))
              .flatMap(workflow => [workflow.dispatchUrl, ...(workflow.alternateDispatchUrls ?? [])])),
        ]
      : [];
    try {
      await removeConnection(deleteConfirmId);
      if (urlsToHide.length) await hideGatewayWorkflow(urlsToHide);
      await deleteConnectionSecrets(deleteConfirmId).catch(() => undefined);
      setDeleteConfirmId(null);
      if (modalVisible && editingId === deleteConfirmId) {
        setModalVisible(false);
      }
    } catch {
      // The store already rolled back; tell the user nothing was removed.
      setDeleteConfirmId(null);
      if (modalVisible) setFormError(t('evesense.connections.deleteError'));
      else setScanMessage(t('evesense.connections.deleteError'));
    }
  };

  function renderDeleteConnection(conn: AutomationConnection) {
    return <TouchableOpacity
      testID={`delete-connection-${conn.id}`}
      accessibilityRole="button"
      accessibilityLabel={`${t('evesense.connections.deleteConnection')} ${conn.name}`}
      onPress={() => setDeleteConfirmId(conn.id)}
      hitSlop={6}
      style={styles.connIconButton}
    >
      <Trash2 size={16} color={theme.errorText} />
    </TouchableOpacity>;
  }

  function renderConnectionActions(conn: AutomationConnection, workflow = false) {
    return <View style={styles.connActions}>
      {workflow && conn.revokedAt && !isGatewayWorkflowSignedOut(conn) && <TouchableOpacity
        testID={`repair-connection-${conn.id}`}
        accessibilityRole="button"
        accessibilityLabel={t('evesense.device.repair')}
        onPress={() => scanPairing(conn.id)}
        hitSlop={6}
        style={styles.connIconButton}
      >
        <ScanQrCode size={16} color={theme.textSecondary} />
      </TouchableOpacity>}
      <TouchableOpacity
        testID={`${workflow ? 'details' : 'edit'}-connection-${conn.id}`}
        accessibilityRole="button"
        accessibilityLabel={`${t(workflow ? 'evesense.connections.viewDetails' : 'evesense.connections.connectionSettings')} ${conn.name}`}
        onPress={() => workflow ? openDetails(conn) : openEditModal(conn)}
        hitSlop={6}
        style={styles.connIconButton}
      >
        {workflow ? <Eye size={16} color={theme.textSecondary} /> : <Settings size={16} color={theme.textSecondary} />}
      </TouchableOpacity>
      {workflow && renderDeleteConnection(conn)}
    </View>;
  }

  function renderConnectionUsage(conn: AutomationConnection) {
    const users = tasksUsing(conn.id, tasks);
    if (users.length === 0) {
      return <View style={styles.usageRow} testID={`connection-usage-${conn.id}`}>
        <View style={styles.unusedPill}>
          <AppText style={styles.unusedText}>{t('evesense.inUse.unused')}</AppText>
        </View>
      </View>;
    }
    return <View style={styles.usageRow} testID={`connection-usage-${conn.id}`}>
      <AppText style={styles.usageLabel}>{t('evesense.inUse.usedBy')}</AppText>
      {users.map(task => <View key={task.id} style={styles.usageChip}>
        <AppText style={styles.usageChipText} numberOfLines={1}>{task.name}</AppText>
      </View>)}
    </View>;
  }

  function renderConnectionStatus(conn: AutomationConnection, location: 'card' | 'editor' = 'card') {
    const health = connectionHealth(conn, { connections, tasks, queue, history });
    const testText = conn.lastTestStatus === 'success' ? connectionTestText(conn, t) : undefined;
    const revoked = health.health === 'revoked';
    const signedOut = isGatewayWorkflowSignedOut(conn);
    const hideError = health.health === 'error' && !signedOut;
    const stacked = hideError || revoked || signedOut;
    if (hideError) return null;
    return <View style={[styles.connBottomRow, stacked && styles.connBottomRowStacked]}>
      <View style={styles.statusIndicator} testID={`connection-health-${conn.id}`}>
        <View style={[styles.healthDot, healthStyles[signedOut ? 'untested' : health.health]]} />
        <View style={styles.healthTextGroup}>
          <AppText variant="caption" color={theme.textSecondary} numberOfLines={stacked ? 3 : 1}
            style={[styles.healthText, revoked && styles.revokedText]} testID={`connection-status-${conn.id}`}>
            {signedOut ? t('evesense.delivery.errors.gatewaySignedOut') : revoked
              ? t('evesense.device.revoked')
              : health.health === 'queued'
              ? t('evesense.connections.health.queued', { count: health.waiting })
              : health.health === 'untested'
              ? t('evesense.connections.statusUntested')
              : testText && health.health === 'ok'
              ? testText
              : t(`evesense.connections.health.${health.health}`)}
          </AppText>
          {revoked && <AppText variant="caption" color={theme.textSecondary}
            style={styles.healthHint} testID={`connection-hint-${conn.id}`}>
            {t('evesense.device.revokedHint')}
          </AppText>}
        </View>
      </View>
      {revoked && !signedOut && <View style={[styles.testAction, styles.testActionStacked]}>
        <TextLinkButton
          testID={`repair-connection-${conn.id}`}
          title={t('evesense.device.repair')}
          icon={ScanQrCode}
          onPress={() => {
            if (location !== 'card') setModalVisible(false);
            scanPairing(conn.id);
          }}
        />
      </View>}
    </View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleColumn}>
          <SectionLabel>{t('evesense.connections.title')}</SectionLabel>
        </View>
        <TextLinkButton
          testID="scan-pairing-qr"
          title={t('evesense.pairing.scan')}
          icon={ScanQrCode}
          onPress={() => scanPairing()}
        />
      </View>
      {scanMessage && (
        <AppText variant="caption" color={theme.textSecondary} accessibilityLiveRegion="polite">
          {scanMessage}
        </AppText>
      )}

      {/* List of connections */}
      {groups.length === 0 && savedProfiles.length === 0 && !gatewayCatalog.loading ? (
        <AppCard surface="theme" variant="glass" shadow="sm" gap="md" style={styles.emptyCard}>
          <View style={styles.emptyContent}>
            <View style={[styles.emptyIconCircle, { backgroundColor: `${theme.primary}12` }]}>
              <Globe size={24} color={theme.primary} />
            </View>
            <AppText variant="body" style={styles.emptyTitle}>
              {t('evesense.connections.noConnections')}
            </AppText>
            <AppText variant="caption" color={theme.textSecondary} style={styles.emptyText}>
              {t('evesense.connections.noConnectionsDesc')}
            </AppText>
            <View style={styles.presetButtonsRow}>
              {/* One tone for every provider: brand colours made the row look noisy. */}
              {CONNECTION_PRESETS.map(preset => (
                <AppButton
                  key={preset.provider}
                  title={preset.title}
                  variant="tonal"
                  size="sm"
                  borderRadius={BorderRadius.pill}
                  leftIcon={<Plus size={13} color={theme.primary} strokeWidth={2.5} />}
                  onPress={() => openAddModal(preset.provider)}
                />
              ))}
            </View>
          </View>
        </AppCard>
      ) : (
        <View style={styles.cardsList}>
          {groups.map(({ gatewayBase, parent, workflows, available = [] }) => {
            const parentMatches = parent && matchesConnection(query, parent);
            const visibleWorkflows = parentMatches ? workflows : workflows.filter(item => matchesConnection(query, item));
            const availableWorkflows = parentMatches ? available : available.filter(item =>
              matchesSettings(query, item.name, gatewayBase ?? ''));
            if (!parentMatches && visibleWorkflows.length === 0 && availableWorkflows.length === 0) return null;
            const representative = parent ?? workflows[0];
            const cardProvider = representative?.provider ?? 'gateway';
            const providerInfo = PROVIDERS[cardProvider] ?? PROVIDERS.custom;
            const address = representative?.webhookUrl || gatewayBase;
            const savedGateway = workflows.find(workflow => workflow.webhookUrl === gatewayBase + '/v1/tasks/dispatch');

            return (
              <AppCard key={gatewayBase ?? representative?.id} surface="theme" variant="glass" shadow="sm" gap="sm" style={styles.connCard}>
                <View style={styles.connTopRow}>
                  <ProviderMark provider={cardProvider} />
                  <View style={styles.connTitleGroup}>
                    <View style={styles.nameRow}>
                      <AppText variant="subtitle" style={styles.connName} numberOfLines={1}>
                        {parent?.name ?? providerInfo.name}
                      </AppText>
                      {parent?.encryptionEnabled && (
                        <View style={[styles.providerBadge, styles.e2eeBadge]}>
                          <ShieldCheck size={11} color={theme.successText} />
                          <AppText style={[styles.providerText, styles.e2eeText]}>E2EE</AppText>
                        </View>
                      )}
                    </View>
                    <AppText variant="caption" color={theme.textSecondary} numberOfLines={1}>
                      {address
                        ? `${providerInfo.name} · ${webhookHost(address)}`
                        : t('evesense.connections.defaultDestination')}
                    </AppText>
                  </View>
                  {parent && renderConnectionActions(parent)}
                  {!parent && gatewayBase && <TouchableOpacity
                    testID={`gateway-connection-settings-${gatewayBase}`}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('evesense.connections.connectionSettings')} ${providerInfo.name}`}
                    onPress={() => savedGateway ? openEditModal(savedGateway) : openAddModal('gateway', gatewayBase)}
                    hitSlop={6}
                    style={styles.connIconButton}
                  >
                    <Settings size={16} color={theme.textSecondary} />
                  </TouchableOpacity>}
                </View>

                {representative ? <GatewayDeviceAdmin connection={representative} />
                  : gatewayBase && <GatewayDeviceAdmin gatewayBase={gatewayBase} />}
                {visibleWorkflows.map(workflow => <View key={workflow.id} style={styles.workflowRow}
                  testID={`gateway-connection-workflow-${workflow.id}`}>
                  <View style={styles.workflowName}>
                    <AppText variant="subtitle">{workflow.name}</AppText>
                    {renderConnectionUsage(workflow)}
                  </View>
                  {renderConnectionActions(workflow, true)}
                </View>)}
                {availableWorkflows.map(workflow => {
                  const local = connections.find(item => item.provider === 'gateway' &&
                    matchesGatewayWorkflow(workflow, item.webhookUrl) && item.id !== parent?.id);
                  return <View key={workflow.dispatchUrl} style={styles.workflowRow}
                    testID={`available-gateway-workflow-${workflow.dispatchUrl}`}>
                    <TouchableOpacity style={styles.workflowName} disabled={!local} accessibilityRole={local ? 'button' : undefined}
                      onPress={() => { if (local) openDetails(local); }}>
                      <AppText variant="subtitle">{workflow.name}</AppText>
                      <AppText variant="caption" color={theme.textSecondary}>
                        {t(workflow.access === 'pending' ? 'evesense.gatewayWorkflows.pending' : 'evesense.gatewayWorkflows.notConnected')}
                      </AppText>
                    </TouchableOpacity>
                    <View style={styles.connActions}>
                      <TouchableOpacity
                        accessibilityRole="button"
                        accessibilityLabel={workflow.name + ' · ' + t(workflow.access === 'pending'
                          ? 'evesense.gatewayWorkflows.resume' : 'evesense.gatewayWorkflows.join')}
                        testID={`join-available-workflow-${workflow.dispatchUrl}`}
                        hitSlop={6}
                        style={styles.connIconButton}
                        onPress={() => openAvailableWorkflow(workflow)}
                      >
                        <Link2 size={16} color={theme.primary} />
                      </TouchableOpacity>
                      {local && renderDeleteConnection(local)}
                    </View>
                  </View>;
                })}
                {parent && renderConnectionUsage(parent)}
                {parent && renderConnectionStatus(parent)}
              </AppCard>
            );
          })}
        </View>
      )}
      {gatewayCatalog.loading && <AppText variant="caption">{t('evesense.gatewayWorkflows.loading')}</AppText>}
      {gatewayCatalog.error && <View style={styles.addMoreRow}>
        <AppText variant="caption" style={styles.workflowName}>{t('evesense.gatewayWorkflows.loadError')}</AppText>
        <TextLinkButton title={t('evesense.gatewayWorkflows.refresh')} onPress={gatewayCatalog.reload} />
      </View>}
      {savedProfiles.length > 0 && <AppCard surface="theme" variant="glass" shadow="sm" gap="sm" style={styles.connCard}>
        <AppText variant="subtitle">{t('evesense.connections.accountSaved')}</AppText>
        {savedProfiles.map(profile => <View key={profile.id} style={styles.workflowRow}>
          <AppText variant="subtitle" style={styles.workflowName}>{profile.name}</AppText>
          <TextLinkButton
            title={t(profile.dispatchUrl ? 'evesense.gatewayWorkflows.join' : 'evesense.connections.setupOnDevice')}
            disabled={Boolean(profile.dispatchUrl && !accountForGateway(account, gatewayAdminBase(profile.dispatchUrl)))}
            onPress={() => openSavedProfile(profile)}
          />
        </View>)}
      </AppCard>}
      <View style={styles.addMoreRow}>
        <TextLinkButton testID="paste-pairing-link" title={t('evesense.pairing.pasteLink')} onPress={openPaste} />
        {!query && <TextLinkButton
          testID="add-connection"
          title={t('evesense.connections.addConnection')}
          icon={Plus}
          onPress={() => openAddModal()}
        />}
      </View>

      {/* Add / Edit Connection Bottom Sheet */}
      <AppBottomSheet style={solid}
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={readOnlyWorkflow ? t('evesense.connections.viewDetails') : editingId
          ? t('evesense.connections.editConnection') : t('evesense.connections.addConnection')}
        subtitle={readOnlyWorkflow ? editingConnection.name : t('evesense.connections.subtitle')}
      >
        {readOnlyWorkflow ? <View style={styles.modalContent}>
          <DeviceInfo connection={editingConnection} testID="connection-form-device" />
        </View> : <View style={styles.modalContent}>
          <AppText variant="caption" color={theme.textSecondary}>
            {t('evesense.connections.provider')}
          </AppText>
          <AppSegmentedControl<AutomationProvider>
            value={provider}
            onChange={handleProviderChange}
            {...segmentedLook}
            fullWidth
            options={[
              { value: 'make', label: 'Make' },
              { value: 'n8n', label: 'n8n' },
              { value: 'gateway', label: 'Gateway' },
              { value: 'zapier', label: 'Zapier' },
              { value: 'custom', label: t('evesense.connections.custom') },
            ]}
          />

          <AppInput
            label={t('evesense.connections.name')}
            placeholder={t('evesense.connections.namePlaceholder')}
            value={name}
            onChangeText={setName}
          />

          <AppInput
            label={t('evesense.connections.webhookUrl')}
            placeholder={t('evesense.connections.webhookUrlPlaceholder')}
            value={webhookUrl}
            onChangeText={setWebhookUrl}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.authRow}>
            <View style={styles.authInputCol}>
              <AppInput
                label={t('evesense.connections.authHeaderKey')}
                placeholder="x-api-key / Authorization"
                value={authHeaderKey}
                onChangeText={setAuthHeaderKey}
                autoCapitalize="none"
              />
            </View>
            <View style={styles.authInputCol}>
              <AppInput
                label={t('evesense.connections.authHeaderValue')}
                placeholder={t('evesense.connections.authHeaderValuePlaceholder')}
                value={authHeaderValue}
                onChangeText={setAuthHeaderValue}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>
          </View>

          {provider !== 'device' && (
            <View>
              <AppInput
                testID="connection-signing-secret"
                label={t('evesense.connections.signingSecret')}
                value={signingSecret}
                onChangeText={setSigningSecret}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <AppText variant="caption" color={theme.textSecondary}>
                {t('evesense.connections.signingSecretHint')}
              </AppText>
            </View>
          )}

          {provider !== 'device' && !(provider === 'gateway' && encryptionEnabled) && (
            <AppSwitch
              testID="connection-multipart"
              label={t('evesense.connections.multipart')}
              sublabel={t('evesense.connections.multipartHint')}
              value={multipart}
              onValueChange={setMultipart}
            />
          )}

          {editingConnection && provider === 'gateway' && (
            <>
              <DeviceInfo connection={editingConnection} testID="connection-form-device" />
              {renderConnectionStatus(editingConnection, 'editor')}
            </>
          )}

          {provider === 'gateway' && (
            <View style={styles.e2eeBox}>
              <AppSwitch
                label={t('evesense.connections.e2eeLabel')}
                sublabel={t('evesense.connections.e2eeHint')}
                value={encryptionEnabled}
                onValueChange={setEncryptionEnabled}
              />
              {encryptionEnabled && (
                <AppInput
                  label={t('evesense.connections.e2eeKey')}
                  placeholder={t('evesense.connections.e2eeKeyPlaceholder')}
                  value={encryptionKey}
                  onChangeText={setEncryptionKey}
                  secureTextEntry
                  autoCapitalize="none"
                />
              )}
            </View>
          )}

          {/* Form Error */}
          {formError && (
            <View style={styles.errorBox}>
              <AlertCircle size={14} color={theme.errorText} />
              <AppText variant="caption" color={theme.errorText}>
                {formError}
              </AppText>
            </View>
          )}

          {/* Actions */}
          <View style={styles.modalActions}>
            <View style={styles.modalPrimaryRow}>
              {editingId ? (
                <View style={styles.modalBtnCol}>
                  <AppButton
                    testID="connection-delete"
                    title={t('common.delete')}
                    variant="outline"
                    borderRadius={BorderRadius.pill}
                    style={styles.deleteBtn}
                    textStyle={styles.deleteBtnText}
                    leftIcon={<Trash2 size={16} color={theme.errorText} strokeWidth={2.4} />}
                    onPress={() => setDeleteConfirmId(editingId)}
                    fullWidth
                  />
                </View>
              ) : (
                <View style={styles.modalBtnCol}>
                  <AppButton
                    title={t('common.cancel')}
                    variant="outline"
                    borderRadius={BorderRadius.pill}
                    style={styles.cancelBtn}
                    textStyle={styles.cancelBtnText}
                    onPress={() => setModalVisible(false)}
                    fullWidth
                  />
                </View>
              )}
              <View style={styles.modalBtnCol}>
                <AppButton
                  testID="connection-save"
                  title={t('common.save')}
                  variant="primary"
                  borderRadius={BorderRadius.pill}
                  loading={saving}
                  onPress={() => handleSave()}
                  fullWidth
                />
              </View>
            </View>
          </View>
        </View>}
      </AppBottomSheet>

      {pasteVisible && <AppBottomSheet visible style={solid} title={t('evesense.pairing.pasteLink')}
        onClose={() => { setPasteVisible(false); setPasteLink(''); }}>
        <View style={styles.modalContent}>
          <AppInput accessibilityLabel={t('evesense.pairing.pasteLink')} placeholder="evesense://pair"
            autoCapitalize="none" autoCorrect={false} value={pasteLink} onChangeText={setPasteLink} />
          <AppButton title={t('evesense.pairing.reviewLink')} disabled={!pasteLink.trim()} onPress={() => {
            setReplaceId(null);
            pairing.open(pasteLink);
            setPasteVisible(false);
            setPasteLink('');
          }} />
        </View>
      </AppBottomSheet>}
      <PairingSheet
        payload={profilePairing && profilePairing.token === account?.token ? profilePairing.payload : pairing.payload}
        error={pairing.error}
        replaceConnectionId={replaceId}
        onClose={() => {
          pairing.close();
          setProfilePairing(undefined);
          setReplaceId(null);
          reloadSignals();
        }}
      />
      <ConfirmDialog
        visible={lanConfirmVisible}
        title={t('evesense.connections.lanHttpTitle')}
        message={t('evesense.connections.lanHttpMessage')}
        confirmText={t('evesense.connections.lanHttpConfirm')}
        cancelText={t('common.cancel')}
        onConfirm={() => {
          setLanConfirmVisible(false);
          handleSave(true);
        }}
        onCancel={() => setLanConfirmVisible(false)}
      />
      <ConfirmDialog
        visible={Boolean(deleteConfirmId)}
        title={t('evesense.connections.deleteConfirm')}
        message={
          deletingPaired
            ? `${t('evesense.connections.deleteMessage')} ${t('evesense.device.unpairNote')}`
            : t('evesense.connections.deleteMessage')
        }
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        destructive
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteConfirmId(null)}
      />
    </View>
  );
};
