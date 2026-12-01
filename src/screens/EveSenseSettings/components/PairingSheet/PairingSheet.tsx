import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import type { PairingPayload } from '@/services/evesense';
import { saveConnectionSecrets } from '@/services/security';
import { generateId } from '@/utils/id';
import { createPairingStyles } from './styles';

export interface PairingSheetProps {
  payload: PairingPayload | null;
  /** Error code from `parsePairingLink`, shown instead of the details. */
  error?: string | null;
  onClose: () => void;
}

/**
 * QR pairing confirmation (SRS FR-PAI-02): shows the name, destination domain
 * and the data that will be sent, waits for "Kết nối", then sends a signed ping.
 */
export function PairingSheet({ payload, error, onClose }: PairingSheetProps) {
  const { t } = useTranslation();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createPairingStyles(theme), [theme]);
  const saveConnection = useAppStore(state => state.saveConnection);
  const testConnection = useAppStore(state => state.testConnection);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);

  useEffect(() => {
    setBusy(false);
    setResult(null);
  }, [payload, error]);

  const visible = payload !== null || Boolean(error);
  const host = payload ? new URL(payload.webhookUrl).host : '';

  const connect = async () => {
    if (!payload) return;
    setBusy(true);
    try {
      const id = generateId('conn');
      const stored = await saveConnectionSecrets(id, { signingSecret: payload.secret });
      await saveConnection({
        id,
        name: payload.name,
        provider: payload.provider,
        webhookUrl: payload.webhookUrl,
        signingSecret: stored.signingSecret,
      });
      const ping = await testConnection(id);
      setResult({ success: ping.success, message: ping.message });
    } catch {
      setResult({ success: false, message: t('evesense.pairing.saveError') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppBottomSheet visible={visible} onClose={onClose} title={t('evesense.pairing.title')}>
      <View style={styles.body} testID="pairing-sheet">
        {error ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {t(`evesense.pairing.errors.${error}`, t('evesense.pairing.errors.invalidPayload'))}
          </AppText>
        ) : payload ? (
          <>
            <AppText style={styles.name}>{payload.name}</AppText>
            <View style={styles.row}>
              <AppText style={styles.label}>{t('evesense.pairing.destination')}</AppText>
              <AppText style={styles.value} testID="pairing-host">{host}</AppText>
            </View>
            <View style={styles.row}>
              <AppText style={styles.label}>{t('evesense.pairing.data')}</AppText>
              <AppText style={styles.value}>
                {t(payload.profile?.gps ? 'evesense.pairing.dataWithLocation' : 'evesense.pairing.dataBasic')}
              </AppText>
            </View>
            {payload.lanHttp && <AppText style={styles.warning}>{t('evesense.connections.lanHttpMessage')}</AppText>}
            {result && (
              <AppText accessibilityLiveRegion="polite" style={result.success ? styles.ok : styles.error} testID="pairing-result">
                {result.success ? t('evesense.pairing.connected') : result.message}
              </AppText>
            )}
            {!result?.success && (
              <AppButton
                testID="pairing-connect"
                title={t(payload.lanHttp ? 'evesense.pairing.connectHttp' : 'evesense.pairing.connect')}
                borderRadius={BorderRadius.pill}
                loading={busy}
                disabled={busy}
                onPress={connect}
              />
            )}
          </>
        ) : null}
        <AppButton
          testID="pairing-close"
          title={t(result?.success ? 'evesense.pairing.done' : 'common.cancel')}
          variant="outline"
          borderRadius={BorderRadius.pill}
          disabled={busy}
          onPress={onClose}
        />
      </View>
    </AppBottomSheet>
  );
}
