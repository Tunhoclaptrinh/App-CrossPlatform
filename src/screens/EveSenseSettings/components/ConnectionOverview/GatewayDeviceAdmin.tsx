import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, Keyboard, Linking, Pressable, Share, View } from 'react-native';
import { ExternalLink, Monitor, ShieldOff, Smartphone, Tablet, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppButton, AppInput, AppText } from '@/components';
import { useThemeMode } from '@/hooks';
import { AdminAccessDenied, createGatewayInvite, decideGatewayRequest, expelGatewayMember, GatewayAdminError, gatewayAdminBase, listGatewayDevices, revokeGatewayDevice } from '@/services/evesense/gatewayAdmin';
import type { RegisteredDevice } from '@/services/evesense/gatewayAdmin';
import { createDeviceInfoStyles } from './deviceInfoStyles';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';
import { classifyEndpoint } from '@/services/security/endpoint';
import type { AutomationConnection } from '@/types/evesense';

/** The admin portal is a browser session on the Gateway origin.
 * Never pass a webhook path, query, device token or other app credentials.
 */
export function gatewayDashboard(webhook: string): string | undefined {
  const base = gatewayAdminBase(webhook);
  if (base) return base + '/dashboard';
  const match = /^(https?:\/\/(?:\[[a-f\d:.]+\]|[a-z\d._-]+)(?::\d{1,5})?)(?:[/?#]|$)/i.exec(webhook.trim());
  if (!match) return undefined;
  const origin = match[1];
  const kind = classifyEndpoint(origin);
  return kind === 'https' || kind === 'lan-http' ? origin + '/dashboard' : undefined;
}

export function GatewayDeviceAdmin({ connection }: { connection: AutomationConnection }) {
  const { t } = useTranslation();
  const solid = useSolidSheetStyle();
  const [failed, setFailed] = useState(false);
  const [visible, setVisible] = useState(false);
  if (connection.provider !== 'gateway') return null;
  const url = gatewayDashboard(connection.webhookUrl);
  if (!url) return null;
  const openPortal = async () => {
    setFailed(false);
    try {
      await Linking.openURL(url);
    } catch {
      setFailed(true);
    }
  };
  return (
    <View>
      <TextLinkButton
        title={t('evesense.device.manage')}
        icon={Users}
        testID={`gateway-admin-${connection.id}`}
        onPress={() => setVisible(true)}
      />
      {visible && <AppBottomSheet visible style={solid} snapPoint="full" title={t('evesense.device.manage')} subtitle={connection.name}
        onClose={() => { setVisible(false); setFailed(false); }}>
        <AdminSession key={connection.webhookUrl} connection={connection} />
        <TextLinkButton title={t('evesense.device.portal')} trailingIcon={ExternalLink}
          testID="gateway-admin-portal" onPress={openPortal} />
        {failed && <AppText variant="caption" selectable accessibilityLiveRegion="polite">
          {t('evesense.device.openFailed', { url })}
        </AppText>}
      </AppBottomSheet>}
    </View>
  );
}

function deviceIcon(device: RegisteredDevice) {
  if (device.kind === 'computer') return Monitor;
  if (device.kind === 'tablet') return Tablet;
  if (device.kind === 'phone') return Smartphone;
  const name = device.name ?? '';
  if (/\b(windows|macos|linux|ubuntu|chromebook|desktop|laptop|macbook|pc)\b/i.test(name)) return Monitor;
  if (/\b(ipad|tablet)\b/i.test(name)) return Tablet;
  return Smartphone;
}

function AdminSession({ connection }: { connection: AutomationConnection }) {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const solid = useSolidSheetStyle();
  const styles = createDeviceInfoStyles(theme, isDark);
  const base = gatewayAdminBase(connection.webhookUrl);
  const [token, setToken] = useState('');
  const [rows, setRows] = useState<RegisteredDevice[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [invite, setInvite] = useState<Awaited<ReturnType<typeof createGatewayInvite>>>();
  const [shareDetailsVisible, setShareDetailsVisible] = useState(false);
  const [qrVisible, setQrVisible] = useState(false);
  const [email, setEmail] = useState('');
  const active = useRef<AbortController | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; active.current?.abort(); };
  }, []);

  if (!base) return <AppText>{t('evesense.device.httpsRequired')}</AppText>;
  async function run(action: 'list' | 'invite' | 'revoke' | 'approve' | 'deny' | 'expel', target?: string) {
    if (!base || !token.trim() || active.current || !mounted.current) return;
    const controller = new AbortController();
    active.current = controller;
    const timer = setTimeout(() => controller.abort(), 10000);
    setBusy(true);
    setError('');
    setInvite(undefined);
    setShareDetailsVisible(false);
    setQrVisible(false);
    try {
      if (action === 'invite') {
        const link = await createGatewayInvite(base, token.trim(), controller.signal, email.trim());
        if (mounted.current) {
          Keyboard.dismiss();
          setInvite(link);
        }
      } else {
        if (action === 'revoke' && target) await revokeGatewayDevice(base, token.trim(), target, controller.signal);
        if ((action === 'approve' || action === 'deny') && target) {
          await decideGatewayRequest(base, token.trim(), controller.signal, target, action);
        }
        if (action === 'expel' && target) {
          await expelGatewayMember(base, token.trim(), controller.signal, target);
        }
        const devices = await listGatewayDevices(base, token.trim(), controller.signal);
        if (mounted.current) setRows(devices);
      }
    } catch (e) {
      if (mounted.current) {
        const denied = e instanceof AdminAccessDenied;
        if (denied || action !== 'invite') setRows(undefined);
        if (denied) setToken('');
        const code = e instanceof GatewayAdminError ? e.message : '';
        setError(denied ? 'evesense.device.adminDenied' :
          code === 'membershipBlocked' ? 'evesense.device.blockedInvite' :
          code === 'emailRequired' ? 'evesense.device.invalidEmail' :
          code === 'emailUnavailable' ? 'evesense.pairing.membership.emailUnavailable' : 'evesense.device.adminFailed');
      }
    } finally {
      clearTimeout(timer);
      active.current = null;
      if (mounted.current) setBusy(false);
    }
  }
  function confirmRevoke(device: RegisteredDevice) {
    Alert.alert(t('evesense.device.remove'), [device.name, device.email, device.id, t('evesense.device.removeHint')].filter(Boolean).join('\n'), [
      { text: t('evesense.device.keep'), style: 'cancel' },
      { text: t('evesense.device.remove'), style: 'destructive', onPress: () => run('revoke', device.id) },
    ]);
  }
  function confirmExpel(member: string) {
    Alert.alert(t('evesense.device.expelMember'), t('evesense.device.expelHint', { email: member }), [
      { text: t('evesense.device.keep'), style: 'cancel' },
      { text: t('evesense.device.expelMember'), style: 'destructive', onPress: () => run('expel', member) },
    ]);
  }
  const pending = rows?.filter(row => row.status === 'pending' && !row.revoked);
  const devices = rows?.filter(row => !row.revoked && (row.status === 'approved' || !row.status));
  const history = rows?.filter(row => row.revoked || row.status === 'denied' || row.status === 'legacy');
  const members = [...new Set(rows?.map(row => row.email).filter(
    (value): value is string => Boolean(value),
  ))];

  function details(device: RegisteredDevice) {
    const Icon = deviceIcon(device);
    return <>
      <View style={styles.deviceIcon}><Icon size={20} color={theme.primary} /></View>
      <View style={styles.deviceDetails}>
        <AppText style={styles.name}>{device.name || t('evesense.device.unnamed')}</AppText>
        {device.email && <AppText style={styles.meta} selectable>{device.email}</AppText>}
        <AppText style={styles.meta}>{t('evesense.device.connectedTo', { name: connection.name })}</AppText>
        <AppText style={styles.meta} selectable>{device.id}</AppText>
        {device.id === connection.deviceId && <AppText style={styles.title}>{t('evesense.device.thisDevice')}</AppText>}
      </View>
    </>;
  }
  return (
    <View style={styles.adminPanel}>
      <AppText selectable>{base}</AppText>
      <AppText variant="caption">{t('evesense.device.adminHint')}</AppText>
      {!rows && <AppInput label={t('evesense.device.adminToken')} isPassword autoCapitalize="none" autoCorrect={false}
        editable={!busy} value={token} onChangeText={setToken} testID="gateway-admin-token" />}
      <AppButton title={t(rows ? 'evesense.device.reload' : 'evesense.device.load')} variant="outline"
        loading={busy} disabled={busy || !token.trim()} testID="gateway-admin-load" onPress={() => run('list')} />
      {!!error && <AppText accessibilityLiveRegion="polite" color={theme.errorText}>{t(error)}</AppText>}
      {rows && <>
        <View style={styles.inviteForm}>
          <AppText variant="subtitle">{t('evesense.device.inviteSection')}</AppText>
          <AppInput
            testID="gateway-admin-invite-email"
            label={t('evesense.device.inviteeEmail')}
            accessibilityLabel={t('evesense.device.inviteeEmail')}
            placeholder={t('evesense.device.inviteePlaceholder')}
            variant="outline"
            borderWidth={1}
            borderColor={theme.borderStrong}
            backgroundColor={theme.card}
            value={email}
            onChangeText={value => {
              setEmail(value);
              setInvite(undefined);
              setShareDetailsVisible(false);
              setQrVisible(false);
            }}
            keyboardType="email-address"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!busy}
          />
          <AppText variant="caption" style={styles.meta}>{t('evesense.device.inviteePurpose')}</AppText>
          <AppButton title={t('evesense.device.invite')} disabled={busy || !email.trim().includes('@')} onPress={() => run('invite')} />
          {!!invite && <AppButton title={t('evesense.device.share')} variant="outline"
            testID="gateway-show-invite" onPress={() => setShareDetailsVisible(true)} />}
          {shareDetailsVisible && invite && <>
            <AppText variant="caption">{t('evesense.device.inviteHint')}</AppText>
            {invite.qrDataUrl && (
              <Pressable accessibilityRole="button" accessibilityLabel={t('evesense.device.showInviteQr')}
                testID="gateway-show-invite-qr" onPress={() => setQrVisible(true)}
                style={({ pressed }) => [styles.qrLink, pressed && styles.faded]}>
                <AppText variant="caption" style={styles.qrLinkText}>QR code</AppText>
              </Pressable>
            )}
            <AppText selectable testID="gateway-invite-link">{invite.pairingUrl}</AppText>
            <AppButton title={t('evesense.device.shareExternally')} variant="outline"
              onPress={async () => {
                try {
                  await Share.share({ message: invite.pairingUrl });
                } catch {
                  setError('evesense.device.shareFailed');
                }
              }} />
          </>}
        </View>
        <AppText variant="subtitle">{t('evesense.device.activeDevices', { count: devices?.length ?? 0 })}</AppText>
        {!devices?.length && <AppText variant="caption">{t('evesense.device.noActiveDevices')}</AppText>}
        {devices?.map(device => (
          <View key={device.id} style={styles.deviceCard} testID={`gateway-device-card-${device.id}`}>
            {details(device)}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('evesense.device.revokeDeviceA11y', { name: device.name || device.id })}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              testID={`gateway-revoke-${device.id}`}
              style={({ pressed }) => [styles.revokeIcon, (pressed || busy) && styles.faded]}
              onPress={() => confirmRevoke(device)}
            >
              <ShieldOff size={20} color={theme.errorText} />
            </Pressable>
          </View>
        ))}
        {!!pending?.length && <AppText variant="subtitle">{t('evesense.device.pendingRequests')}</AppText>}
        {pending?.map(device => (
          <View key={device.id} style={styles.box}>
            <View style={styles.titleRow}>{details(device)}</View>
            <AppButton title={t('evesense.device.approveRequest')} disabled={busy} onPress={() => run('approve', device.id)} />
            <AppButton title={t('evesense.device.denyRequest')} variant="outline" disabled={busy} onPress={() => run('deny', device.id)} />
          </View>
        ))}
        {!!members.length && <AppText variant="subtitle">{t('evesense.device.members')}</AppText>}
        {members.map(member => (
          <View key={member} style={styles.box}>
            <AppText selectable>{member}</AppText>
            <AppButton variant="outline" title={t('evesense.device.expelMember')}
              textStyle={styles.destructiveText} disabled={busy} onPress={() => confirmExpel(member)} />
          </View>
        ))}
        {!!history?.length && <AppText variant="subtitle">{t('evesense.device.deviceHistory')}</AppText>}
        {history?.map(device => (
          <View key={device.id} style={styles.box}>
            <View style={styles.titleRow}>{details(device)}</View>
            <AppText variant="caption">{t(device.revoked ? 'evesense.device.removed' :
              device.status === 'legacy' ? 'evesense.device.legacyDevice' : 'evesense.device.requestDenied')}</AppText>
          </View>
        ))}
      </>}
      {qrVisible && invite?.qrDataUrl && (
        <AppBottomSheet visible style={solid} title={t('evesense.device.inviteQrLabel')}
          onClose={() => setQrVisible(false)}>
          <View style={styles.qrPanel}>
            <Image source={{ uri: invite.qrDataUrl }} style={styles.inviteQr} resizeMode="contain"
              accessible accessibilityLabel={t('evesense.device.inviteQrLabel')} testID="gateway-invite-qr" />
            <AppText variant="caption" style={styles.qrHint}>{t('evesense.device.inviteQrHint')}</AppText>
            <AppButton title={t('evesense.device.closeInviteQr')} variant="outline" onPress={() => setQrVisible(false)} />
          </View>
        </AppBottomSheet>
      )}
    </View>
  );
}
