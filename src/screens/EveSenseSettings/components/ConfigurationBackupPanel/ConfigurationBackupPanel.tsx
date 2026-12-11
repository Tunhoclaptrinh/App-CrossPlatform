import React, { useCallback, useRef, useState } from 'react';
import { Share, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppButton, AppInput, AppSwitch, AppText, ConfirmDialog } from '@/components';
import { ShieldAlert } from 'lucide-react-native';
import { useAppStore, useThemeMode } from '@/hooks';
import { createConfigurationBackup, MAX_BACKUP_LENGTH, parseConfigurationBackup } from '@/services/evesense/configurationBackup';
import type { ConfigurationBackup } from '@/services/evesense/configurationBackup';
import {
  decryptBackup,
  encryptBackup,
  isEncryptedBackup,
  migrateConnectionSecrets,
  MIN_BACKUP_PASSWORD_LENGTH,
  resolveConnection,
} from '@/services/security';
import { BorderRadius } from '@/constants';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';
import { createStyles } from './styles';

export interface ConfigurationBackupPanelProps {
  visible: boolean;
  onClose(): void;
}

/** Backup and restore, opened from its settings row so the long form stays off the list. */
export function ConfigurationBackupPanel({ visible, onClose }: ConfigurationBackupPanelProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = createStyles(theme);
  const solid = useSolidSheetStyle();
  const hydration = useAppStore(state => state.storeHydrationStatus);
  const restore = useAppStore(state => state.restoreConfiguration);
  const [sensitiveConsent, setSensitiveConsent] = useState(false);
  const [importVisible, setImportVisible] = useState(false);
  const [text, setText] = useState('');
  const [password, setPassword] = useState('');
  const [importPassword, setImportPassword] = useState('');
  const [plainBackup, setPlainBackup] = useState('');
  const [preview, setPreview] = useState<ConfigurationBackup>();
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const operation = useRef(false);
  const disabled = busy || hydration !== 'ready';
  // Passwords and pasted backups never outlive the sheet or the screen.
  const forget = useCallback(() => {
    setText(''); setPreview(undefined); setConfirmVisible(false); setSensitiveConsent(false);
    setPassword(''); setImportPassword(''); setPlainBackup(''); setImportVisible(false); setMessage('');
  }, []);
  useFocusEffect(useCallback(() => forget, [forget]));
  const close = () => { if (!busy) { forget(); onClose(); } };
  const encryptedImport = isEncryptedBackup(text);
  const passwordReady = password.length >= MIN_BACKUP_PASSWORD_LENGTH;

  const report = (key: string, failed = false) => { setMessage(t(key)); setError(failed); };
  const exportBackup = async () => {
    if (disabled || !sensitiveConsent || !passwordReady || operation.current) return;
    operation.current = true;
    setBusy(true);
    try {
      // Secrets are read from the Keystore only for this encrypted file.
      const state = useAppStore.getState();
      const connections = await Promise.all(state.connections.map(item => resolveConnection(item)));
      const backup = await encryptBackup(createConfigurationBackup({ ...state, connections }), password);
      const result = await Share.share({ title: t('evesense.backup.title'), message: backup });
      report(result.action === Share.dismissedAction ? 'evesense.backup.shareCancelled' : 'evesense.backup.shared');
    } catch { report('evesense.backup.exportError', true); }
    finally { operation.current = false; setBusy(false); }
  };
  const inspectBackup = async () => {
    try {
      const plain = encryptedImport ? await decryptBackup(text, importPassword) : text;
      setPreview(parseConfigurationBackup(plain)); setPlainBackup(plain); setMessage(''); setError(false);
    } catch (failure) {
      setPreview(undefined); setPlainBackup('');
      report(failure instanceof Error && failure.message === 'wrongPassword' ? 'evesense.backup.wrongPassword' : 'evesense.backup.invalid', true);
    }
  };
  const restoreBackup = async () => {
    if (disabled || !preview || operation.current) return;
    operation.current = true;
    setBusy(true);
    try {
      // Parse again in the store action; preview is never trusted as validation.
      await restore(plainBackup);
      // Restored secrets go straight into the Keystore vault.
      const migrated = await migrateConnectionSecrets(useAppStore.getState().connections);
      if (migrated.changed) useAppStore.setState({ connections: migrated.connections });
      setText(''); setPlainBackup(''); setImportPassword(''); setPreview(undefined); setImportVisible(false); setConfirmVisible(false);
      report('evesense.backup.restored');
    } catch { report('evesense.backup.restoreError', true); setConfirmVisible(false); }
    finally { operation.current = false; setBusy(false); }
  };

  return (
    <AppBottomSheet visible={visible} onClose={close} title={t('evesense.backup.title')} snapPoint="full" style={solid}>
      <View style={styles.body} testID="configuration-backup-panel">
      <AppText color={theme.textSecondary}>{t('evesense.backup.description')}</AppText>
      <View style={styles.notice}>
        <ShieldAlert size={16} color={theme.textSecondary} />
        <AppText variant="caption" color={theme.textSecondary} style={styles.noticeText}>{t('evesense.backup.sensitiveNotice')}</AppText>
      </View>
      <AppSwitch
        testID="backup-sensitive-consent"
        label={t('evesense.backup.consent')}
        value={sensitiveConsent}
        onValueChange={setSensitiveConsent}
        disabled={disabled}
      />
      <View style={styles.field}>
      <AppInput
        testID="backup-password" variant="filled" contrast="high"
        label={t('evesense.backup.passwordLabel')}
        value={password} secureTextEntry autoCapitalize="none" autoCorrect={false}
        disabled={disabled} onChangeText={setPassword}
      />
      <AppText variant="caption" color={theme.textSecondary}>{t('evesense.backup.passwordHint')}</AppText>
      </View>
      <AppButton testID="export-configuration" title={t('evesense.backup.export')} borderRadius={BorderRadius.pill} onPress={exportBackup} disabled={disabled || !sensitiveConsent || !passwordReady} />
      <AppButton
        testID="open-configuration-import"
        title={t(importVisible ? 'evesense.backup.closeImport' : 'evesense.backup.import')}
        variant="tonal" borderRadius={BorderRadius.pill} disabled={disabled}
        onPress={() => { setImportVisible(value => !value); setText(''); setPreview(undefined); setMessage(''); }}
      />
      {importVisible && (
        <View style={styles.importSection}>
          <AppInput
            testID="configuration-import-input" variant="filled" contrast="high"
            label={t('evesense.backup.pasteLabel')}
            value={text} multiline autoCapitalize="none" autoCorrect={false}
            maxLength={MAX_BACKUP_LENGTH + 1} disabled={disabled} style={styles.input}
            onChangeText={value => { setText(value); setPreview(undefined); setPlainBackup(''); setMessage(''); }}
          />
          {encryptedImport && (
            <AppInput
              testID="backup-import-password" variant="filled" contrast="high"
              label={t('evesense.backup.importPasswordLabel')}
              value={importPassword} secureTextEntry autoCapitalize="none" autoCorrect={false}
              disabled={disabled} onChangeText={value => { setImportPassword(value); setPreview(undefined); }}
            />
          )}
          <AppButton testID="inspect-configuration" title={t('evesense.backup.inspect')} variant="tonal" disabled={disabled || !text.trim() || (encryptedImport && !importPassword)} onPress={inspectBackup} />
          {preview && (
            <View style={styles.preview} testID="configuration-import-preview">
              <AppText>{t('evesense.backup.preview', { connections: preview.configuration.connections.length, tasks: preview.configuration.quickTasks.length })}</AppText>
              <AppText variant="caption">{t('evesense.backup.previewAppearance', {
                font: t(`evesense.backup.sizes.${preview.configuration.fontScale}`),
                controls: t(`evesense.backup.sizes.${preview.configuration.globalControlSize}`),
                header: t(`evesense.backup.sizes.${preview.configuration.headerSize}`),
              })}</AppText>
              {preview.configuration.connections.map(connection => (
                <AppText key={connection.id} variant="caption">
                  {connection.name} · {connection.provider} · {connection.provider === 'device'
                    ? t('evesense.router.localDestination')
                    : new URL(connection.webhookUrl).origin}
                </AppText>
              ))}
              <AppText variant="caption" color={theme.textSecondary}>{new Date(preview.exportedAt).toLocaleString()}</AppText>
              <AppButton testID="request-configuration-restore" title={t('evesense.backup.restore')} disabled={disabled} onPress={() => setConfirmVisible(true)} />
            </View>
          )}
        </View>
      )}
      {message !== '' && <AppText accessibilityRole={error ? 'alert' : undefined} accessibilityLiveRegion="polite">{message}</AppText>}
      <ConfirmDialog
        visible={confirmVisible} title={t('evesense.backup.restoreTitle')}
        message={t('evesense.backup.replaceWarning')}
        confirmText={t('evesense.backup.restore')} cancelText={t('common.cancel')}
        destructive loading={busy} onConfirm={restoreBackup}
        onCancel={() => { if (!busy) setConfirmVisible(false); }}
      />
      </View>
    </AppBottomSheet>
  );
}
