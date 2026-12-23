import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import {
  Globe,
  Plus,
  Send,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  ScanQrCode,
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
  testConnectionPing,
} from '@/services/evesense';
import type { QueuedOfflineEvent } from '@/services/evesense';
import { dispatchHistory } from '@/services/evesense/dispatchHistory';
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
import { matchesSettings } from '../settingsSearch';
import { createStyles, healthStyles } from './connectionManagerStyles';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';

const CONNECTION_PRESETS: Array<{ provider: AutomationProvider; title: string }> = [
  { provider: 'make', title: 'Make.com' },
  { provider: 'n8n', title: 'n8n' },
  { provider: 'gateway', title: 'Gateway (Docker)' },
  { provider: 'zapier', title: 'Zapier' },
];

export const matchesConnection = (query: string, conn: AutomationConnection) =>
  matchesSettings(query, conn.name, PROVIDERS[conn.provider]?.name ?? '', webhookHost(conn.webhookUrl));

export const ConnectionManager: React.FC<{ query?: string }> = ({ query = '' }: { query?: string }) => {
  const { t } = useTranslation();
  const solid = useSolidSheetStyle();
  const segmentedLook = useSegmentedLook();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createStyles(theme), [theme]);
  const connections = useAppStore(state => state.connections);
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
  const [pasteTarget, setPasteTarget] = useState<string | null>(null);
  const [pasteLink, setPasteLink] = useState('');
  const openPaste = (target = '') => {
    setPasteLink('');
    setPasteTarget(target);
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
  const [name, setName] = useState('');
  const [provider, setProvider] = useState<AutomationProvider>('make');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [authHeaderKey, setAuthHeaderKey] = useState('');
  const [authHeaderValue, setAuthHeaderValue] = useState('');
  const [encryptionEnabled, setEncryptionEnabled] = useState(false);
  const [encryptionKey, setEncryptionKey] = useState('');
  const [signingSecret, setSigningSecret] = useState('');
  const [multipart, setMultipart] = useState(false);

  const [isTesting, setIsTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ id: string; success: boolean; message: string } | null>(null);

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

  const openAddModal = async (presetProvider?: AutomationProvider) => {
    setEditingId(null);
    setProvider(presetProvider || 'make');
    setName(
      presetProvider === 'make'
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
      presetProvider === 'make'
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
    setTestResult(null);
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

  const openEditModal = async (stored: AutomationConnection) => {
    // Secrets live in the Keystore vault; read them back only for the edit form.
    const conn = await resolveConnection(stored);
    setEditingId(conn.id);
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
    setTestResult(null);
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
        setIsTesting(id);
        testConnection(id)
          .then(res => setTestResult({ id, success: res.success, message: res.message }))
          .catch(() => setTestResult({ id, success: false, message: t('evesense.connections.testError') }))
          .finally(() => {
            setIsTesting(null);
            reloadSignals();
          });
      }
    } catch {
      // Store and vault errors are technical English; say what to do instead.
      setFormError(t('evesense.connections.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleTestInModal = async () => {
    if (!webhookUrl.trim() || !webhookUrl.startsWith('http')) {
      setFormError(t('evesense.connections.urlInvalid'));
      return;
    }
    setIsTesting('modal');
    try {
      const res = await testConnectionPing({
        provider,
        webhookUrl: webhookUrl.trim(),
        authHeaderKey: authHeaderKey.trim() || undefined,
        authHeaderValue: authHeaderValue.trim() || undefined,
        signingSecret: signingSecret.trim() || undefined,
      });
      setTestResult({ id: 'modal', success: res.success, message: res.message });
    } catch {
      setTestResult({ id: 'modal', success: false, message: t('evesense.connections.testError') });
    } finally {
      setIsTesting(null);
    }
  };

  const handleTestCard = async (conn: AutomationConnection) => {
    setIsTesting(conn.id);
    try {
      const res = await testConnection(conn.id);
      setTestResult({ id: conn.id, success: res.success, message: res.message });
    } catch {
      setTestResult({ id: conn.id, success: false, message: t('evesense.connections.testError') });
    } finally {
      setIsTesting(null);
    }
  };

  const editingConnection = editingId ? connections.find(c => c.id === editingId) : undefined;
  const deletingConnection = deleteConfirmId ? connections.find(c => c.id === deleteConfirmId) : undefined;
  // No device API on this side: removing here does not take the phone off the Gateway list.
  const deletingPaired = deletingConnection?.provider === 'gateway' && Boolean(deletingConnection.deviceId);

  const handleDeleteConfirmed = async () => {
    if (!deleteConfirmId) return;
    try {
      await removeConnection(deleteConfirmId);
      await deleteConnectionSecrets(deleteConfirmId).catch(() => undefined);
      setDeleteConfirmId(null);
      if (modalVisible && editingId === deleteConfirmId) {
        setModalVisible(false);
      }
    } catch {
      // The store already rolled back; tell the user nothing was removed.
      setDeleteConfirmId(null);
      setScanMessage(t('evesense.connections.deleteError'));
    }
  };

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
      <TextLinkButton title={t('evesense.pairing.pasteLink')} onPress={() => openPaste()} />
      {scanMessage && (
        <AppText variant="caption" color={theme.textSecondary} accessibilityLiveRegion="polite">
          {scanMessage}
        </AppText>
      )}

      {/* List of connections */}
      {connections.length === 0 ? (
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
          {connections.filter(conn => matchesConnection(query, conn)).map(conn => {
            const providerInfo = PROVIDERS[conn.provider] ?? PROVIDERS.custom;
            const isConnTesting = isTesting === conn.id;
            const isSuccess = conn.lastTestStatus === 'success';
            const health = connectionHealth(conn, { connections, tasks, queue, history });
            const testText = connectionTestText(conn, t);
            const revoked = health.health === 'revoked';
            const stacked = health.health === 'error' || revoked;

            return (
              <AppCard key={conn.id} surface="theme" variant="glass" shadow="sm" gap="sm" style={styles.connCard}>
                <View style={styles.connTopRow}>
                  <ProviderMark provider={conn.provider} />
                  <View style={styles.connTitleGroup}>
                    <View style={styles.nameRow}>
                      <AppText variant="subtitle" style={styles.connName} numberOfLines={1}>
                        {conn.name}
                      </AppText>
                      {conn.encryptionEnabled && (
                        <View style={[styles.providerBadge, styles.e2eeBadge]}>
                          <ShieldCheck size={11} color={theme.successText} />
                          <AppText style={[styles.providerText, styles.e2eeText]}>E2EE</AppText>
                        </View>
                      )}
                    </View>
                    <AppText variant="caption" color={theme.textSecondary} numberOfLines={1}>
                      {conn.webhookUrl
                        ? `${providerInfo.name} · ${webhookHost(conn.webhookUrl)}`
                        : t('evesense.connections.defaultDestination')}
                    </AppText>
                  </View>
                  <TouchableOpacity
                    testID={`edit-connection-${conn.id}`}
                    accessibilityLabel={`${t('evesense.connections.editConnection')} ${conn.name}`}
                    onPress={() => openEditModal(conn)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={[styles.editBtn, { backgroundColor: `${theme.text}0D` }]}
                  >
                    <Edit3 size={16} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <DeviceInfo connection={conn} testID={`connection-device-${conn.id}`} />
                <GatewayDeviceAdmin connection={conn} />
                {conn.provider === 'gateway' && (!conn.deviceId || revoked) && (
                  <TextLinkButton title={t('evesense.pairing.pasteLink')} onPress={() => openPaste(conn.id)} />
                )}

                {/* A failed connection stacks its message above the action so neither gets squeezed. */}
                <View style={[styles.connBottomRow, stacked && styles.connBottomRowStacked]}>
                  <View style={styles.statusIndicator} testID={`connection-health-${conn.id}`}>
                    <View style={[styles.healthDot, healthStyles[health.health]]} />
                    <View style={styles.healthTextGroup}>
                      {/* Errors get room for the whole message: a cut-off reason is no help. */}
                      <AppText
                        variant="caption"
                        color={theme.textSecondary}
                        numberOfLines={stacked ? 3 : 1}
                        style={[styles.healthText, revoked && styles.revokedText]}
                        testID={`connection-status-${conn.id}`}
                      >
                        {revoked
                          ? t('evesense.device.revoked')
                          : health.health === 'queued'
                          ? t('evesense.connections.health.queued', { count: health.waiting })
                          : health.health === 'untested'
                          ? t('evesense.connections.statusUntested')
                          : testText && health.health === (isSuccess ? 'ok' : 'error')
                          ? testText
                          : t(`evesense.connections.health.${health.health}`)}
                      </AppText>
                      {revoked && (
                        <AppText
                          variant="caption"
                          color={theme.textSecondary}
                          style={styles.healthHint}
                          testID={`connection-hint-${conn.id}`}
                        >
                          {t('evesense.device.revokedHint')}
                        </AppText>
                      )}
                      {health.health === 'error' && (
                        <AppText
                          variant="caption"
                          color={theme.textSecondary}
                          style={styles.healthHint}
                          testID={`connection-hint-${conn.id}`}
                        >
                          {t('evesense.connections.health.errorHint')}
                        </AppText>
                      )}
                    </View>
                  </View>

                  <View style={[styles.testAction, stacked && styles.testActionStacked]}>
                    {revoked && (
                      <TextLinkButton
                        testID={`repair-connection-${conn.id}`}
                        title={t('evesense.device.repair')}
                        icon={ScanQrCode}
                        onPress={() => scanPairing(conn.id)}
                      />
                    )}
                    <TextLinkButton
                      testID={`test-connection-${conn.id}`}
                      title={isConnTesting ? t('evesense.connections.testing') : t('evesense.connections.testPing')}
                      icon={Send}
                      loading={isConnTesting}
                      disabled={isConnTesting}
                      onPress={() => handleTestCard(conn)}
                    />
                  </View>
                </View>
              </AppCard>
            );
          })}
          {!query && (
            <View style={styles.addMoreRow}>
              <TextLinkButton
                title={t('evesense.connections.addConnection')}
                icon={Plus}
                onPress={() => openAddModal()}
              />
            </View>
          )}
        </View>
      )}

      {/* Add / Edit Connection Bottom Sheet */}
      <AppBottomSheet style={solid}
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingId ? t('evesense.connections.editConnection') : t('evesense.connections.addConnection')}
        subtitle={t('evesense.connections.subtitle')}
      >
        <View style={styles.modalContent}>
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
            <DeviceInfo connection={editingConnection} testID="connection-form-device" />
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

          {/* Form Error or Test Result Banner */}
          {formError && (
            <View style={styles.errorBox}>
              <AlertCircle size={14} color={theme.errorText} />
              <AppText variant="caption" color={theme.errorText}>
                {formError}
              </AppText>
            </View>
          )}

          {testResult && testResult.id === 'modal' && (
            <View
              style={[
                styles.resultBox,
                testResult.success
                  ? styles.resultBoxSuccess
                  : styles.resultBoxError,
              ]}
            >
              {testResult.success ? (
                <CheckCircle2 size={14} color={theme.successText} />
              ) : (
                <AlertCircle size={14} color={theme.errorText} />
              )}
              <AppText variant="caption" color={testResult.success ? theme.successText : theme.errorText}>
                {testResult.message}
              </AppText>
            </View>
          )}

          {/* Actions */}
          <View style={styles.modalActions}>
            <AppButton
              title={
                isTesting === 'modal'
                  ? t('evesense.connections.testing')
                  : t('evesense.connections.testPing')
              }
              variant="tonal"
              borderRadius={BorderRadius.pill}
              disabled={isTesting === 'modal' || saving}
              leftIcon={<ExternalLink size={16} color={theme.primary} strokeWidth={2.4} />}
              onPress={handleTestInModal}
              fullWidth
            />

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
        </View>
      </AppBottomSheet>

      {/* Delete Confirmation Dialog */}
      {pasteTarget !== null && <AppBottomSheet visible style={solid} title={t('evesense.pairing.pasteLink')}
        onClose={() => { setPasteTarget(null); setPasteLink(''); }}>
        <View style={styles.modalContent}>
          <AppInput accessibilityLabel={t('evesense.pairing.pasteLink')} placeholder="evesense://pair"
            autoCapitalize="none" autoCorrect={false} value={pasteLink} onChangeText={setPasteLink} />
          <AppButton title={t('evesense.pairing.reviewLink')} disabled={!pasteLink.trim()} onPress={() => {
            setReplaceId(pasteTarget || null);
            pairing.open(pasteLink);
            setPasteTarget(null);
            setPasteLink('');
          }} />
        </View>
      </AppBottomSheet>}
      <PairingSheet
        payload={pairing.payload}
        error={pairing.error}
        replaceConnectionId={replaceId}
        onClose={() => {
          pairing.close();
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
