import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppButton, AppInput, AppText } from '@/components';
import { BorderRadius } from '@/constants';
import { useAppStore, useThemeMode } from '@/hooks';
import {
  claimGatewayInvite,
  cleanDeviceName,
  defaultDeviceName,
  DEVICE_NAME_MAX,
  GatewayClaimError,
} from '@/services/evesense';
import type { PairingPayload } from '@/services/evesense';
import { saveConnectionSecrets } from '@/services/security';
import type { ConnectionSecrets } from '@/services/security';
import { generateId } from '@/utils/id';
import { createPairingStyles } from './styles';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';

export interface PairingSheetProps {
  payload: PairingPayload | null;
  /** Error code from `parsePairingLink`, shown instead of the details. */
  error?: string | null;
  /** Re-pairing a refused Gateway device: the new keys replace this connection (task bindings kept). */
  replaceConnectionId?: string | null;
  onClose: () => void;
}

/**
 * QR pairing confirmation (SRS FR-PAI-02): shows the name, destination domain
 * and the data that will be sent, waits for "Kết nối", then sends a signed ping.
 */
export function PairingSheet({ payload, error, replaceConnectionId, onClose }: PairingSheetProps) {
  const { t } = useTranslation();
  const solid = useSolidSheetStyle();
  const { theme } = useThemeMode();
  const styles = useMemo(() => createPairingStyles(theme), [theme]);
  const saveConnection = useAppStore(state => state.saveConnection);
  const testConnection = useAppStore(state => state.testConnection);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  /** Set once this invite is saved; a retry only tests it again. */
  const savedId = useRef<string | undefined>(undefined);
  /** The name the Gateway admin sees for this phone; editable until the invite is claimed. */
  const [deviceName, setDeviceName] = useState('');

  useEffect(() => {
    setBusy(false);
    setResult(null);
    savedId.current = undefined;
    setDeviceName(payload?.invite ? defaultDeviceName() : '');
  }, [payload, error]);

  const visible = payload !== null || Boolean(error);
  const host = payload ? new URL(payload.webhookUrl).host : '';

  const connect = async () => {
    if (!payload) return;
    setBusy(true);
    try {
      if (savedId.current) {
        // Already saved (and a Gateway invite already claimed): never save a second copy.
        const ping = await testConnection(savedId.current);
        setResult({ success: ping.success, message: ping.message });
        return;
      }
      // Only another Gateway invite may take over the refused connection.
      const id = (payload.invite && replaceConnectionId) || generateId('conn');
      const name = payload.invite ? cleanDeviceName(deviceName) : undefined;
      // A Gateway invite is traded first for this device's token and the Gateway keys.
      const claim = payload.invite
        ? await claimGatewayInvite(payload.invite, name)
        : undefined;
      const secrets: ConnectionSecrets = claim
        ? {
            signingSecret: claim.signingSecret,
            encryptionKey: claim.encryptionKey,
            authHeaderValue: claim.deviceToken,
          }
        : { signingSecret: payload.secret };
      const stored = await saveConnectionSecrets(id, secrets);
      await saveConnection({
        id,
        name: payload.name,
        provider: payload.provider,
        webhookUrl: payload.webhookUrl,
        signingSecret: stored.signingSecret,
        ...(claim && {
          authHeaderKey: 'x-evesense-token',
          authHeaderValue: stored.authHeaderValue,
          encryptionEnabled: Boolean(claim.encryptionKey),
          encryptionKey: stored.encryptionKey,
          deviceId: claim.deviceId,
          deviceName: name,
        }),
        pairedAt: new Date().toISOString(),
      });
      savedId.current = id;
      const ping = await testConnection(id);
      setResult({ success: ping.success, message: ping.message });
    } catch (failure) {
      setResult({
        success: false,
        message:
          failure instanceof GatewayClaimError
            ? t('evesense.pairing.claimError', { message: failure.message })
            : t('evesense.pairing.saveError'),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppBottomSheet
      style={solid}
      visible={visible}
      onClose={onClose}
      title={t('evesense.pairing.title')}
    >
      <View style={styles.body} testID="pairing-sheet">
        {error ? (
          <AppText accessibilityRole="alert" style={styles.error}>
            {t(
              `evesense.pairing.errors.${error}`,
              t('evesense.pairing.errors.invalidPayload'),
            )}
          </AppText>
        ) : payload ? (
          <>
            <AppText style={styles.name}>{payload.name}</AppText>
            <View style={styles.row}>
              <AppText style={styles.label}>
                {t('evesense.pairing.destination')}
              </AppText>
              <AppText style={styles.value} testID="pairing-host">
                {host}
              </AppText>
            </View>
            <View style={styles.row}>
              <AppText style={styles.label}>
                {t('evesense.pairing.data')}
              </AppText>
              <AppText style={styles.value}>
                {t(
                  payload.profile?.gps
                    ? 'evesense.pairing.dataWithLocation'
                    : 'evesense.pairing.dataBasic',
                )}
              </AppText>
            </View>
            {payload.invite && (
              <>
                <AppInput
                  testID="pairing-device-name"
                  label={t('evesense.device.nameLabel')}
                  value={deviceName}
                  onChangeText={setDeviceName}
                  maxLength={DEVICE_NAME_MAX}
                  editable={!busy && !savedId.current}
                  autoCorrect={false}
                />
                <AppText style={styles.label}>
                  {t('evesense.device.nameHint')}
                </AppText>
                <AppText style={styles.label}>
                  {t('evesense.pairing.inviteNote')}
                </AppText>
              </>
            )}
            {payload.invite && replaceConnectionId && (
              <AppText style={styles.label} testID="pairing-replaces">
                {t('evesense.device.repairNote')}
              </AppText>
            )}
            {payload.lanHttp && (
              <AppText style={styles.warning}>
                {t('evesense.connections.lanHttpMessage')}
              </AppText>
            )}
            {result && (
              <AppText
                accessibilityLiveRegion="polite"
                style={result.success ? styles.ok : styles.error}
                testID="pairing-result"
              >
                {result.success
                  ? t('evesense.pairing.connected')
                  : result.message}
              </AppText>
            )}
            {!result?.success && (
              <AppButton
                testID="pairing-connect"
                title={t(
                  payload.lanHttp
                    ? 'evesense.pairing.connectHttp'
                    : 'evesense.pairing.connect',
                )}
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
