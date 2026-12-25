import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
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
import { checkApproval, requestGoogleApproval, sendApprovalCode, verifyApprovalCode } from '@/services/evesense/gatewayMembership';
import { accountForGateway } from '@/services/evesense/gatewayAccount';
import { GoogleGatewaySignIn } from '@/screens/Auth/GoogleGatewaySignIn';
import type { ApprovalRequest } from '@/services/evesense/gatewayMembership';
import { deleteConnectionSecrets, saveConnectionSecrets } from '@/services/security';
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
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [request, setRequest] = useState<ApprovalRequest>();
  const [approvalError, setApprovalError] = useState('');
  const generation = useRef(0);
  const operation = useRef(false);
  const googleApproval = payload?.invite?.approval === 'google';
  const approval = Boolean(payload?.invite?.approval);
  const base = googleApproval ? payload?.invite?.claimUrl.replace(/\/v1\/pair\/claim$/, '') : undefined;
  const account = useAppStore(state => accountForGateway(state.gatewayAccount, base));

  useEffect(() => {
    setBusy(false);
    setResult(null);
    savedId.current = undefined;
    setDeviceName(payload?.invite ? defaultDeviceName() : '');
    setCodeSent(false);
    setCode('');
    setRequest(undefined);
    setApprovalError('');
    operation.current = false;
    return () => { generation.current += 1; };
  }, [payload, error]);

  const navigation = useContext(NavigationContext);
  const [focused, setFocused] = useState(() => navigation?.isFocused?.() ?? true);
  useEffect(() => {
    if (!navigation?.addListener) return;
    setFocused(navigation.isFocused?.() ?? true);
    const unsubFocus = navigation.addListener('focus', () => setFocused(true));
    const unsubBlur = navigation.addListener('blur', () => setFocused(false));
    return () => {
      unsubFocus();
      unsubBlur();
    };
  }, [navigation]);
  const visible = (payload !== null || Boolean(error)) && focused;
  const host = payload ? new URL(payload.webhookUrl).host : '';

  const connect = async (sendCode = false) => {
    if (!payload || operation.current) return;
    const current = generation.current;
    operation.current = true;
    setBusy(true);
    setApprovalError('');
    let pendingConnectionId: string | undefined;
    try {
      const invite = payload.invite;
      if (sendCode && invite?.approval === 'email') {
        await sendApprovalCode(invite);
        if (current === generation.current) setCodeSent(true);
        return;
      }
      if (savedId.current) {
        // Already saved (and a Gateway invite already claimed): never save a second copy.
        const ping = await testConnection(savedId.current);
        setResult({ success: ping.success, message: ping.message });
        return;
      }
      const name = payload.invite ? cleanDeviceName(deviceName) : undefined;
      // A Gateway invite is traded first for this device's token and the Gateway keys.
      let claim: Awaited<ReturnType<typeof claimGatewayInvite>> | undefined;
      if (invite?.approval) {
        if (googleApproval && !account) throw new GatewayClaimError('googleLoginRequired');
        const verified = request ?? (account && googleApproval
          ? await requestGoogleApproval(invite, account.token, name)
          : await verifyApprovalCode(invite, code, name));
        if (current !== generation.current) return;
        setRequest(verified);
        setCode('');
        claim = await checkApproval(invite, verified, googleApproval ? account?.token : undefined) ?? undefined;
        if (!claim) return;
      } else if (invite) {
        claim = await claimGatewayInvite(invite, name);
      }
      if (current !== generation.current) return;
      if (googleApproval && accountForGateway(useAppStore.getState().gatewayAccount, base)?.token !== account?.token) {
        throw new GatewayClaimError('googleLoginRequired');
      }
      // Complete a manually added Gateway in place so queued captures keep their destination.
      const matching = invite ? useAppStore.getState().connections.filter(connection =>
        connection.provider === 'gateway' && connection.webhookUrl === payload.webhookUrl && !connection.deviceId,
      ) : [];
      const id = (invite && replaceConnectionId) || (matching.length === 1 ? matching[0].id : generateId('conn'));
      pendingConnectionId = id;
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
          ...(approval && { payloadFormat: 'json' as const }),
          deviceId: claim.deviceId,
          deviceName: name,
          gatewayAccountId: googleApproval ? account?.user.id : undefined,
        }),
        pairedAt: new Date().toISOString(),
      });
      pendingConnectionId = undefined;
      savedId.current = id;
      const ping = await testConnection(id);
      setResult({ success: ping.success, message: ping.message });
    } catch (failure) {
      const { connections, parkedConnections } = useAppStore.getState();
      if (pendingConnectionId && ![...connections, ...parkedConnections].some(item => item.id === pendingConnectionId)) {
        await deleteConnectionSecrets(pendingConnectionId).catch(() => undefined);
      }
      if (current !== generation.current) return;
      if (approval && failure instanceof GatewayClaimError) {
        setApprovalError(failure.message);
        return;
      }
      setResult({
        success: false,
        message:
          failure instanceof GatewayClaimError
            ? t('evesense.pairing.claimError', { message: failure.message })
            : t('evesense.pairing.saveError'),
      });
    } finally {
      if (current === generation.current) {
        operation.current = false;
        setBusy(false);
      }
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
                  editable={!busy && !savedId.current && !request}
                  autoCorrect={false}
                />
                <AppText style={styles.label}>
                  {t('evesense.device.nameHint')}
                </AppText>
                <AppText style={styles.label}>
                  {t(googleApproval ? 'evesense.googleAccount.inviteNote' : approval ? 'evesense.pairing.approvalNote' : 'evesense.pairing.inviteNote')}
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
            {approval && !savedId.current && <>
              {base && <GoogleGatewaySignIn key={base} base={base} disabled={busy} testID="pairing-google-sign-in" />}
              {!googleApproval && !request && <AppButton testID="pairing-send-code" title={t(codeSent ? 'evesense.pairing.resendCode' : 'evesense.pairing.sendCode')}
                variant="outline" disabled={busy} onPress={() => connect(true)} />}
              {!googleApproval && codeSent && !request && <AppInput testID="pairing-email-code" label={t('evesense.pairing.emailCode')} value={code}
                onChangeText={setCode} keyboardType="number-pad" maxLength={8} editable={!busy} />}
              {request && !approvalError && <AppText accessibilityLiveRegion="polite">
                {t('evesense.pairing.pendingApproval')}
              </AppText>}
              {!!approvalError && <AppText accessibilityLiveRegion="polite" style={styles.error}>
                {t(`evesense.pairing.membership.${approvalError}`, t('evesense.pairing.membership.network'))}
              </AppText>}
            </>}
            {!result?.success && (!approval || codeSent || request || savedId.current || account) && (
              <AppButton
                testID="pairing-connect"
                title={t(
                  approval && !savedId.current
                    ? request ? 'evesense.pairing.checkApproval' : googleApproval ? 'evesense.gatewayWorkflows.join' : 'evesense.pairing.requestApproval'
                    : payload.lanHttp
                    ? 'evesense.pairing.connectHttp'
                    : 'evesense.pairing.connect',
                )}
                borderRadius={BorderRadius.pill}
                loading={busy}
                disabled={busy || (googleApproval && !account && !savedId.current) ||
                  (approval && !googleApproval && !request && !/^\d{8}$/.test(code))}
                onPress={() => connect()}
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
