import React, { useContext, useEffect, useRef, useState } from 'react';
import { Alert, Image, Keyboard, Linking, Pressable, Share, View } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { ExternalLink, Monitor, ShieldOff, Smartphone, Tablet, UserMinus, Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppBottomSheet, AppButton, AppInput, AppScreenLayout, AppSelect, AppText } from '@/components';
import { useAppStore, useThemeMode } from '@/hooks';
import { accountForGateway, gatewayDashboardUrl } from '@/services/evesense/gatewayAccount';
import { AdminAccessDenied, createGatewayInvite, decideGatewayRequest, expelGatewayMember, GatewayAdminError, gatewayAdminBase, listGatewayDevices, revokeGatewayDevice } from '@/services/evesense/gatewayAdmin';
import type { RegisteredDevice } from '@/services/evesense/gatewayAdmin';
import { createDeviceInfoStyles } from './deviceInfoStyles';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { useSolidSheetStyle } from '@/screens/EveSenseShared/solidSheet';
import { classifyEndpoint } from '@/services/security/endpoint';
import type { AutomationConnection } from '@/types/evesense';
import type { GatewayDeviceAdminScreenProps } from '@/navigation/types';
import { connectionGatewayBase } from './gatewayConnectionGroups';

/** The admin portal is a browser session on the Gateway origin. */
export function gatewayDashboard(webhook: string): string | undefined {
  const base = gatewayAdminBase(webhook);
  if (base) return base + '/dashboard';
  const match = /^(https?:\/\/(?:\[[a-f\d:.]+\]|[a-z\d._-]+)(?::\d{1,5})?)(?:[/?#]|$)/i.exec(webhook.trim());
  if (!match) return undefined;
  const origin = match[1];
  const kind = classifyEndpoint(origin);
  return kind === 'https' || kind === 'lan-http' ? origin + '/dashboard' : undefined;
}

type GatewayAdminEntry = { connection: AutomationConnection } | { gatewayBase: string };
type GatewayAdminTarget = Pick<AutomationConnection, 'id' | 'name' | 'webhookUrl' | 'deviceId'>;

export function GatewayDeviceAdmin(entry: GatewayAdminEntry) {
  const { t } = useTranslation();
  const navigation = useContext(NavigationContext);
  if ('gatewayBase' in entry) {
    return <TextLinkButton
      title={t('evesense.device.manage')}
      icon={Users}
      testID={`gateway-admin-base-${entry.gatewayBase}`}
      onPress={() => navigation?.navigate('GatewayDeviceAdmin', { gatewayBase: entry.gatewayBase })}
    />;
  }
  const { connection } = entry;
  if (connection.provider !== 'gateway' || !gatewayDashboard(connection.webhookUrl)) return null;
  return <TextLinkButton
    title={t('evesense.device.manage')}
    icon={Users}
    testID={`gateway-admin-${connection.id}`}
    onPress={() => navigation?.navigate('GatewayDeviceAdmin', { connectionId: connection.id })}
  />;
}

export function GatewayDeviceAdminScreen({ route, navigation }: GatewayDeviceAdminScreenProps) {
  const { t } = useTranslation();
  const connections = useAppStore(state => state.connections);
  const params = route.params;
  const catalogBase = 'gatewayBase' in params ? params.gatewayBase : undefined;
  const catalogAccount = useAppStore(state => accountForGateway(state.gatewayAccount, catalogBase));
  const catalogWebhook = catalogBase && catalogBase + '/v1/tasks/dispatch';
  const catalogEntry: GatewayAdminTarget | undefined = catalogAccount && catalogWebhook &&
    gatewayAdminBase(catalogWebhook) === catalogBase && catalogAccount.base === catalogBase
    ? { id: catalogBase, name: new URL(catalogBase).host, webhookUrl: catalogWebhook } : undefined;
  const localEntry = 'connectionId' in params
    ? connections.find(item => item.id === params.connectionId && item.provider === 'gateway')
    : undefined;
  const entry = localEntry ?? catalogEntry;
  const gatewayBase = localEntry ? connectionGatewayBase(localEntry) : catalogEntry?.id;
  const scopes = new Map<string, AutomationConnection>();
  if (gatewayBase) {
    for (const item of connections) {
      if (connectionGatewayBase(item) !== gatewayBase) continue;
      const scope = gatewayAdminBase(item.webhookUrl);
      if (!scope) continue;
      const current = scopes.get(scope);
      if (!current || (!current.deviceId && item.deviceId)) scopes.set(scope, item);
    }
  }
  const [selectedScope, setSelectedScope] = useState<string>();
  const defaultScope = entry && gatewayAdminBase(entry.webhookUrl);
  const scope = selectedScope && scopes.has(selectedScope) ? selectedScope : defaultScope;
  const connection = (scope && scopes.get(scope)) || entry;
  const [failed, setFailed] = useState(false);
  const openingPortal = useRef(false);
  const scopedBase = connection && gatewayAdminBase(connection.webhookUrl);
  const url = connection && gatewayDashboard(connection.webhookUrl);
  const openPortal = async () => {
    if (!url || openingPortal.current) return;
    openingPortal.current = true;
    setFailed(false);
    try {
      const account = accountForGateway(useAppStore.getState().gatewayAccount, scopedBase);
      // Older Gateways can still be opened with the normal dashboard login.
      const target = await gatewayDashboardUrl(url, account).catch(() => url);
      await Linking.openURL(target);
    } catch {
      setFailed(true);
    } finally {
      openingPortal.current = false;
    }
  };
  return (
    <AppScreenLayout header={{
      title: t('evesense.device.manage'),
      subtitle: entry?.name,
      showBack: true,
      onBack: () => navigation.goBack(),
    }}>
      {connection && url ? <>
        {scopes.size > 1 && <AppSelect label={t('evesense.gatewayWorkflows.title')}
          options={[...scopes].map(([value, item]) => ({ value, label: item.name }))}
          value={scope} onSelect={value => { setSelectedScope(value); setFailed(false); }} />}
        <AdminSession key={connection.id + ':' + connection.webhookUrl} connection={connection} />
        <TextLinkButton title={t('evesense.device.portal')} trailingIcon={ExternalLink}
          testID="gateway-admin-portal" onPress={openPortal} />
        {failed && <AppText variant="caption" selectable accessibilityLiveRegion="polite">
          {t('evesense.device.openFailed', { url })}
        </AppText>}
      </> : <AppText>{t('evesense.device.connectionUnavailable')}</AppText>}
    </AppScreenLayout>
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

function AdminSession({ connection }: {
  connection: GatewayAdminTarget;
}) {
  const { t } = useTranslation();
  const { theme, isDark } = useThemeMode();
  const solid = useSolidSheetStyle();
  const styles = createDeviceInfoStyles(theme, isDark);
  const base = gatewayAdminBase(connection.webhookUrl);
  const account = useAppStore(state => accountForGateway(state.gatewayAccount, base));
  const ownerSession = account?.user.owner ? account.token : undefined;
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
  useEffect(() => {
    active.current?.abort();
    setRows(undefined);
    setInvite(undefined);
    setQrVisible(false);
    setError('');
  }, [ownerSession]);

  if (!base) return <AppText>{t('evesense.device.httpsRequired')}</AppText>;
  async function run(action: 'list' | 'invite' | 'revoke' | 'approve' | 'deny' | 'expel', target?: string) {
    const credential = ownerSession;
    if (!base || !credential || active.current || !mounted.current) return;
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
        const link = await createGatewayInvite(base, credential, controller.signal, email.trim());
        if (mounted.current && !controller.signal.aborted) {
          Keyboard.dismiss();
          setInvite(link);
        }
      } else {
        if (action === 'revoke' && target) await revokeGatewayDevice(base, credential, target, controller.signal);
        if ((action === 'approve' || action === 'deny') && target) {
          await decideGatewayRequest(base, credential, controller.signal, target, action);
        }
        if (action === 'expel' && target) {
          await expelGatewayMember(base, credential, controller.signal, target);
          const currentSession = useAppStore.getState().gatewayAccount;
          if (currentSession && target.trim().toLowerCase() === currentSession.user.email.toLowerCase()) {
            await useAppStore.getState().signOutGatewayAccount(currentSession, []);
            return;
          }
        }
        const devices = await listGatewayDevices(base, credential, controller.signal);
        if (mounted.current && !controller.signal.aborted) setRows(devices);
      }
    } catch (e) {
      if (mounted.current) {
        const denied = e instanceof AdminAccessDenied;
        if (denied || action !== 'invite') setRows(undefined);
        const code = e instanceof GatewayAdminError ? e.message : '';
        setError(denied ? 'evesense.device.adminDenied' :
          code === 'membershipBlocked' ? 'evesense.device.blockedInvite' :
          code === 'gmailRequired' ? 'evesense.googleAccount.gmailRequired' :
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
      { text: t('evesense.device.expelCancel'), style: 'cancel' },
      { text: t('evesense.device.expelConfirm'), style: 'destructive', onPress: () => run('expel', member) },
    ]);
  }
  const pending = rows?.filter(row => row.status === 'pending' && !row.revoked);
  const devices = rows?.filter(row => !row.revoked && (row.status === 'approved' || !row.status));
  const history = rows?.filter(row => !row.revoked && (row.status === 'denied' || row.status === 'legacy'));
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
      {(!ownerSession || error === 'evesense.device.adminDenied') && (
        <AppText variant="caption">{t('evesense.googleAccount.ownerRequired')}</AppText>
      )}
      <AppButton title={t(rows ? 'evesense.device.reload' : 'evesense.device.load')} variant="outline"
        loading={busy} disabled={busy || !ownerSession} testID="gateway-admin-load" onPress={() => run('list')} />
      {!!error && <AppText accessibilityLiveRegion="polite" color={theme.errorText}>{t(error)}</AppText>}
      {ownerSession && rows && <>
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
          <AppText variant="caption" style={styles.meta}>{t('evesense.googleAccount.inviteNote')}</AppText>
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
          <View key={member} style={styles.memberRow}>
            <AppText selectable style={styles.memberEmail}>{member}</AppText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('evesense.device.expelMemberA11y', { email: member })}
              accessibilityState={{ disabled: busy }}
              disabled={busy}
              testID={`gateway-expel-${member}`}
              style={({ pressed }) => [styles.revokeIcon, (pressed || busy) && styles.faded]}
              onPress={() => confirmExpel(member)}
            >
              <UserMinus size={20} color={theme.errorText} />
            </Pressable>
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
