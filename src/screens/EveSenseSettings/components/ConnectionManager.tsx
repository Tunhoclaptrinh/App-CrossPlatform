import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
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
  AppDivider,
  AppBottomSheet,
  ConfirmDialog,
  AppSegmentedControl,
  AppSwitch,
  CupertinoIconTile,
} from '@/components/common';
import { BorderRadius, Spacing } from '@/constants/theme';
import { Palette } from '@/constants';
import type {
  AutomationConnection,
  AutomationProvider,
  SaveConnectionInput,
} from '@/types/evesense';
import { testConnectionPing } from '@/services/evesense';

const PROVIDER_COLORS: Record<AutomationProvider, { bg: string; text: string; label: string }> = {
  make: { bg: 'rgba(124, 58, 237, 0.12)', text: '#7C3AED', label: 'Make.com' },
  n8n: { bg: 'rgba(239, 68, 68, 0.12)', text: '#EF4444', label: 'n8n' },
  gateway: { bg: 'rgba(13, 148, 136, 0.12)', text: '#0D9488', label: 'Gateway' },
  zapier: { bg: 'rgba(249, 115, 22, 0.12)', text: '#F97316', label: 'Zapier' },
  custom: { bg: 'rgba(37, 99, 235, 0.12)', text: '#2563EB', label: 'Custom' },
  device: { bg: 'rgba(16, 185, 129, 0.12)', text: '#10B981', label: 'Device' },
};

export const ConnectionManager: React.FC = () => {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const connections = useAppStore(state => state.connections);
  const saveConnection = useAppStore(state => state.saveConnection);
  const removeConnection = useAppStore(state => state.removeConnection);
  const testConnection = useAppStore(state => state.testConnection);

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [provider, setProvider] = useState<AutomationProvider>('make');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [authHeaderKey, setAuthHeaderKey] = useState('');
  const [authHeaderValue, setAuthHeaderValue] = useState('');
  const [encryptionEnabled, setEncryptionEnabled] = useState(false);
  const [encryptionKey, setEncryptionKey] = useState('');

  const [isTesting, setIsTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ id: string; success: boolean; message: string } | null>(null);

  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const openAddModal = (presetProvider?: AutomationProvider) => {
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
    setAuthHeaderValue(presetProvider === 'gateway' ? 'evesense_gateway_secret_2026' : '');
    setEncryptionEnabled(presetProvider === 'gateway');
    setEncryptionKey(presetProvider === 'gateway' ? 'rn_base_default_key' : '');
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
        if (!authHeaderValue) setAuthHeaderValue('evesense_gateway_secret_2026');
        setEncryptionEnabled(true);
        if (!encryptionKey) setEncryptionKey('rn_base_default_key');
      }
    }
  };

  const openEditModal = (conn: AutomationConnection) => {
    setEditingId(conn.id);
    setName(conn.name);
    setProvider(conn.provider);
    setWebhookUrl(conn.webhookUrl);
    setAuthHeaderKey(conn.authHeaderKey || '');
    setAuthHeaderValue(conn.authHeaderValue || '');
    setEncryptionEnabled(conn.encryptionEnabled || false);
    setEncryptionKey(conn.encryptionKey || '');
    setFormError(null);
    setTestResult(null);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setFormError(t('evesense.connections.name', 'Vui lòng nhập tên kết nối'));
      return;
    }
    if (provider !== 'device' && (!webhookUrl.trim() || !webhookUrl.startsWith('http'))) {
      setFormError(t('evesense.connections.webhookUrlPlaceholder', 'URL cần bắt đầu bằng http:// hoặc https://'));
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const input: SaveConnectionInput = {
        id: editingId || undefined,
        name: name.trim(),
        provider,
        webhookUrl: webhookUrl.trim(),
        authHeaderKey: authHeaderKey.trim() || undefined,
        authHeaderValue: authHeaderValue.trim() || undefined,
        encryptionEnabled,
        encryptionKey: encryptionKey.trim() || undefined,
      };
      await saveConnection(input);
      setModalVisible(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Lỗi khi lưu kết nối';
      setFormError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleTestInModal = async () => {
    if (!webhookUrl.trim() || !webhookUrl.startsWith('http')) {
      setFormError('URL không hợp lệ để gửi thử');
      return;
    }
    setIsTesting('modal');
    try {
      const res = await testConnectionPing({
        provider,
        webhookUrl: webhookUrl.trim(),
        authHeaderKey: authHeaderKey.trim() || undefined,
        authHeaderValue: authHeaderValue.trim() || undefined,
      });
      setTestResult({ id: 'modal', success: res.success, message: res.message });
    } catch {
      setTestResult({ id: 'modal', success: false, message: 'Lỗi kiểm tra kết nối' });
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
      setTestResult({ id: conn.id, success: false, message: 'Lỗi kiểm tra kết nối' });
    } finally {
      setIsTesting(null);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!deleteConfirmId) return;
    try {
      await removeConnection(deleteConfirmId);
      setDeleteConfirmId(null);
      if (modalVisible && editingId === deleteConfirmId) {
        setModalVisible(false);
      }
    } catch {
      // rollback handled by store
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <CupertinoIconTile icon={Link2} baseColor={Palette.violet[600]} size="sm" />
        <View style={styles.titleColumn}>
          <AppText variant="subtitle" color={theme.text} style={styles.sectionTitle}>
            {t('evesense.connections.title', 'Kết nối & Tự động hóa')}
          </AppText>
          <AppText variant="caption" color={theme.textSecondary}>
            {t('evesense.connections.subtitle', 'Make.com, n8n, Zapier hoặc Webhook riêng')}
          </AppText>
        </View>
        <AppButton
          title={t('common.add', 'Thêm')}
          variant="tonal"
          size="sm"
          borderRadius={BorderRadius.pill}
          leftIcon={<Plus size={14} color={theme.primary} />}
          onPress={() => openAddModal()}
        />
      </View>

      {/* List of connections */}
      {connections.length === 0 ? (
        <AppCard surface="theme" variant="glass" shadow="sm" gap="md" style={styles.emptyCard}>
          <View style={styles.emptyContent}>
            <View style={[styles.emptyIconCircle, { backgroundColor: `${theme.primary}12` }]}>
              <Globe size={24} color={theme.primary} />
            </View>
            <AppText variant="body" style={styles.emptyTitle}>
              {t('evesense.connections.noConnections', 'Chưa có kết nối nào')}
            </AppText>
            <AppText variant="caption" color={theme.textSecondary} style={styles.emptyText}>
              {t(
                'evesense.connections.noConnectionsDesc',
                'Thêm Webhook của Make.com, n8n hoặc Zapier để kích hoạt tự động hóa tác vụ.',
              )}
            </AppText>
            <View style={styles.presetButtonsRow}>
              <AppButton
                title="Make.com"
                variant="outline"
                size="sm"
                borderRadius={BorderRadius.pill}
                style={styles.presetBtnMake}
                textStyle={styles.presetTextMake}
                leftIcon={<Plus size={13} color="#7C3AED" strokeWidth={2.5} />}
                onPress={() => openAddModal('make')}
              />
              <AppButton
                title="n8n"
                variant="outline"
                size="sm"
                borderRadius={BorderRadius.pill}
                style={styles.presetBtnN8n}
                textStyle={styles.presetTextN8n}
                leftIcon={<Plus size={13} color="#EF4444" strokeWidth={2.5} />}
                onPress={() => openAddModal('n8n')}
              />
              <AppButton
                title="Gateway (Docker)"
                variant="outline"
                size="sm"
                borderRadius={BorderRadius.pill}
                style={styles.presetBtnGateway}
                textStyle={styles.presetTextGateway}
                leftIcon={<Plus size={13} color="#0D9488" strokeWidth={2.5} />}
                onPress={() => openAddModal('gateway')}
              />
              <AppButton
                title="Zapier"
                variant="outline"
                size="sm"
                borderRadius={BorderRadius.pill}
                style={styles.presetBtnZapier}
                textStyle={styles.presetTextZapier}
                leftIcon={<Plus size={13} color="#F97316" strokeWidth={2.5} />}
                onPress={() => openAddModal('zapier')}
              />
            </View>
          </View>
        </AppCard>
      ) : (
        <View style={styles.cardsList}>
          {connections.map(conn => {
            const providerInfo = PROVIDER_COLORS[conn.provider] || PROVIDER_COLORS.custom;
            const isConnTesting = isTesting === conn.id;
            const isSuccess = conn.lastTestStatus === 'success';

            return (
              <AppCard key={conn.id} surface="theme" variant="glass" shadow="sm" gap="sm" style={styles.connCard}>
                <View style={styles.connTopRow}>
                  <View style={styles.connTitleGroup}>
                    <View style={[styles.providerBadge, { backgroundColor: providerInfo.bg }]}>
                      <AppText style={[styles.providerText, { color: providerInfo.text }]}>
                        {providerInfo.label}
                      </AppText>
                    </View>
                    {conn.encryptionEnabled && (
                      <View style={[styles.providerBadge, styles.e2eeBadge]}>
                        <ShieldCheck size={11} color="#0D9488" />
                        <AppText style={[styles.providerText, styles.e2eeText]}>
                          E2EE
                        </AppText>
                      </View>
                    )}
                    <AppText variant="subtitle" style={styles.connName}>
                      {conn.name}
                    </AppText>
                  </View>
                  <TouchableOpacity
                    testID={`edit-connection-${conn.id}`}
                    accessibilityLabel={`${t('evesense.connections.editConnection')} ${conn.name}`}
                    onPress={() => openEditModal(conn)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={styles.editBtn}
                  >
                    <Edit3 size={16} color={theme.textSecondary} />
                  </TouchableOpacity>
                </View>

                <AppText variant="caption" color={theme.textSecondary} numberOfLines={1} style={styles.urlText}>
                  {conn.webhookUrl || t('evesense.connections.defaultDestination')}
                </AppText>

                <AppDivider />

                <View style={styles.connBottomRow}>
                  <View style={styles.statusIndicator}>
                    {conn.lastTestStatus ? (
                      isSuccess ? (
                        <CheckCircle2 size={13} color="#10B981" />
                      ) : (
                        <AlertCircle size={13} color="#EF4444" />
                      )
                    ) : null}
                    <AppText
                      variant="caption"
                      color={
                        conn.lastTestStatus
                          ? isSuccess
                            ? '#10B981'
                            : '#EF4444'
                          : theme.textSecondary
                      }
                    >
                      {conn.lastTestStatus
                        ? conn.lastTestMessage || (isSuccess ? 'HTTP 200 OK' : 'Lỗi kết nối')
                        : t('evesense.connections.statusUntested', 'Chưa kiểm tra')}
                    </AppText>
                  </View>

                  <AppButton
                    title={isConnTesting ? t('evesense.connections.testing', 'Đang thử...') : t('evesense.connections.testPing', 'Gửi thử')}
                    variant="tonal"
                    size="sm"
                    borderRadius={BorderRadius.pill}
                    disabled={isConnTesting}
                    leftIcon={
                      isConnTesting ? (
                        <ActivityIndicator size="small" color={theme.primary} />
                      ) : (
                        <Send size={12} color={theme.primary} />
                      )
                    }
                    onPress={() => handleTestCard(conn)}
                  />
                </View>
              </AppCard>
            );
          })}
          <View style={styles.addMoreRow}>
            <AppButton
              title={t('evesense.connections.addConnection', 'Thêm kết nối mới')}
              variant="tonal"
              size="sm"
              borderRadius={BorderRadius.pill}
              leftIcon={<Plus size={14} color={theme.primary} />}
              onPress={() => openAddModal()}
            />
          </View>
        </View>
      )}

      {/* Add / Edit Connection Bottom Sheet */}
      <AppBottomSheet
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        title={editingId ? t('evesense.connections.editConnection') : t('evesense.connections.addConnection')}
        subtitle={t('evesense.connections.subtitle')}
      >
        <View style={styles.modalContent}>
          <AppText variant="caption" color={theme.textSecondary}>
            {t('evesense.connections.provider', 'Nền tảng đích')}
          </AppText>
          <AppSegmentedControl<AutomationProvider>
            value={provider}
            onChange={handleProviderChange}
            variant="standard"
            fullWidth
            options={[
              { value: 'make', label: 'Make' },
              { value: 'n8n', label: 'n8n' },
              { value: 'gateway', label: 'Gateway' },
              { value: 'zapier', label: 'Zapier' },
              { value: 'custom', label: 'Custom' },
            ]}
          />

          <AppInput
            label={t('evesense.connections.name', 'Tên kết nối')}
            placeholder={t('evesense.connections.namePlaceholder', 'Ví dụ: Make.com Hóa đơn')}
            value={name}
            onChangeText={setName}
          />

          <AppInput
            label={t('evesense.connections.webhookUrl', 'Webhook URL')}
            placeholder={t('evesense.connections.webhookUrlPlaceholder', 'https://hook.make.com/...')}
            value={webhookUrl}
            onChangeText={setWebhookUrl}
            autoCapitalize="none"
            autoCorrect={false}
          />

          <View style={styles.authRow}>
            <View style={styles.authInputCol}>
              <AppInput
                label={t('evesense.connections.authHeaderKey', 'Header Key (tùy chọn)')}
                placeholder="x-api-key / Authorization"
                value={authHeaderKey}
                onChangeText={setAuthHeaderKey}
                autoCapitalize="none"
              />
            </View>
            <View style={styles.authInputCol}>
              <AppInput
                label={t('evesense.connections.authHeaderValue', 'Token / Secret (tùy chọn)')}
                placeholder="Token bí mật..."
                value={authHeaderValue}
                onChangeText={setAuthHeaderValue}
                secureTextEntry
                autoCapitalize="none"
              />
            </View>
          </View>

          {provider === 'gateway' && (
            <View style={styles.e2eeBox}>
              <AppSwitch
                label="Mã hóa đầu cuối E2EE (AES-256)"
                sublabel="Mã hóa ảnh & văn bản bảo mật trước khi gửi tới Docker Gateway"
                value={encryptionEnabled}
                onValueChange={setEncryptionEnabled}
              />
              {encryptionEnabled && (
                <AppInput
                  label="Khóa bí mật E2EE (tùy chọn)"
                  placeholder="Mặc định: rn_base_default_key"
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
              <AlertCircle size={14} color="#EF4444" />
              <AppText variant="caption" color="#EF4444">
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
                <CheckCircle2 size={14} color="#10B981" />
              ) : (
                <AlertCircle size={14} color="#EF4444" />
              )}
              <AppText variant="caption" color={testResult.success ? '#10B981' : '#EF4444'}>
                {testResult.message}
              </AppText>
            </View>
          )}

          {/* Actions */}
          <View style={styles.modalActions}>
            <AppButton
              title={
                isTesting === 'modal'
                  ? t('evesense.connections.testing', 'Đang thử...')
                  : t('evesense.connections.testPing', 'Gửi thử Webhook')
              }
              variant="tonal"
              borderRadius={BorderRadius.pill}
              disabled={isTesting === 'modal' || saving}
              leftIcon={<ExternalLink size={14} color={theme.primary} />}
              onPress={handleTestInModal}
              fullWidth
            />

            <View style={styles.modalPrimaryRow}>
              {editingId ? (
                <View style={styles.modalBtnCol}>
                  <AppButton
                    title={t('common.delete', 'Xóa')}
                    variant="danger"
                    borderRadius={BorderRadius.pill}
                    leftIcon={<Trash2 size={14} color="#EF4444" />}
                    onPress={() => setDeleteConfirmId(editingId)}
                    fullWidth
                  />
                </View>
              ) : (
                <View style={styles.modalBtnCol}>
                  <AppButton
                    title={t('common.cancel', 'Hủy')}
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
                  title={t('common.save', 'Lưu kết nối')}
                  variant="primary"
                  borderRadius={BorderRadius.pill}
                  loading={saving}
                  onPress={handleSave}
                  fullWidth
                />
              </View>
            </View>
          </View>
        </View>
      </AppBottomSheet>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        visible={Boolean(deleteConfirmId)}
        title={t('evesense.connections.deleteConfirm', 'Xóa kết nối này?')}
        message={t('evesense.connections.deleteMessage', 'Các tác vụ liên kết sẽ trở về chế độ mặc định trên thiết bị.')}
        confirmText={t('common.delete', 'Xóa')}
        cancelText={t('common.cancel', 'Hủy')}
        destructive
        onConfirm={handleDeleteConfirmed}
        onCancel={() => setDeleteConfirmId(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    marginBottom: Spacing.xxs,
  },
  sectionTitle: { fontWeight: '700' },
  titleColumn: {
    gap: 2,
    flex: 1,
  },
  emptyCard: {
    padding: Spacing.base,
    alignItems: 'center',
  },
  emptyContent: {
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  emptyTitle: {
    fontWeight: '600',
    fontSize: 14,
  },
  emptyText: {
    textAlign: 'center',
    maxWidth: 320,
    fontSize: 12,
  },
  presetButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  presetBtnMake: {
    backgroundColor: 'rgba(124, 58, 237, 0.08)',
    borderColor: 'rgba(124, 58, 237, 0.3)',
  },
  presetTextMake: {
    color: '#7C3AED',
    fontWeight: '600',
  },
  presetBtnN8n: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  presetTextN8n: {
    color: '#EF4444',
    fontWeight: '600',
  },
  presetBtnGateway: {
    backgroundColor: 'rgba(13, 148, 136, 0.08)',
    borderColor: 'rgba(13, 148, 136, 0.3)',
  },
  presetTextGateway: {
    color: '#0D9488',
    fontWeight: '600',
  },
  presetBtnZapier: {
    backgroundColor: 'rgba(249, 115, 22, 0.08)',
    borderColor: 'rgba(249, 115, 22, 0.3)',
  },
  presetTextZapier: {
    color: '#F97316',
    fontWeight: '600',
  },
  cancelBtn: {
    borderColor: 'rgba(148, 163, 184, 0.35)',
  },
  cancelBtnText: {
    fontWeight: '600',
  },
  cardsList: {
    gap: Spacing.sm,
  },
  addMoreRow: {
    alignItems: 'flex-start',
    marginTop: Spacing.xs,
  },
  connCard: {
    padding: Spacing.md,
  },
  connTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  connTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    flex: 1,
  },
  providerBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  e2eeBadge: {
    backgroundColor: 'rgba(13, 148, 136, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  e2eeText: {
    color: '#0D9488',
    marginLeft: 2,
  },
  e2eeBox: {
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(13, 148, 136, 0.06)',
    gap: Spacing.xs,
  },
  providerText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  connName: {
    fontWeight: '600',
    fontSize: 14,
  },
  editBtn: {
    padding: 4,
  },
  urlText: {
    fontSize: 12,
  },
  connBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Spacing.xxs,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  modalContent: {
    gap: Spacing.sm,
    paddingBottom: Spacing.xxl,
  },
  authRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  authInputCol: {
    flex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  resultBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    padding: Spacing.sm,
    borderRadius: BorderRadius.md,
  },
  resultBoxSuccess: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
  },
  resultBoxError: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
  },
  modalActions: {
    gap: Spacing.sm,
    marginTop: Spacing.xs,
  },
  modalPrimaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  modalBtnCol: {
    flex: 1,
  },
  saveBtn: {
    flex: 1,
  },
});
