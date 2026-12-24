import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants/theme';
import { useAppStore } from '@/hooks/useAppStore';
import { accountForGateway, finishGatewayGoogleLogin, gatewayAccountBase, gatewayAccountSessions, listGatewayAccountDevices, logoutGatewayAccount, startGatewayGoogleLogin } from '@/services/evesense/gatewayAccount';
import type { GatewayAccount } from '@/services/evesense/gatewayAccount';
import { isGatewayAccountDestination } from '@/services/evesense/gatewayWorkflowAccess';

export function GoogleGatewaySignIn({
  base: destination,
  disabled,
  testID,
  buttonStyle,
  buttonTextStyle,
  onSuccess,
}: {
  base: string;
  disabled?: boolean;
  testID?: string;
  buttonStyle?: StyleProp<ViewStyle>;
  buttonTextStyle?: StyleProp<TextStyle>;
  onSuccess?: (account: GatewayAccount) => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const base = gatewayAccountBase(destination);
  const session = useAppStore(state => state.gatewayAccount);
  const account = accountForGateway(session, base);
  const setAccount = useAppStore(state => state.setGatewayAccount);
  const signOutAccount = useAppStore(state => state.signOutGatewayAccount);
  const syncConnections = useAppStore(state => state.syncAccountConnections);
  const [handle, setHandle] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const run = useCallback(async (action: 'start' | 'finish' | 'logout') => {
    if (active.current || disabled) return;
    active.current = true;
    setBusy(true);
    setMessage('');
    let locallySignedOut = false;
    try {
      if (action === 'logout' && account && session) {
        if (useAppStore.getState().accountConnectionChanges.length) await syncConnections();
        const accounts = gatewayAccountSessions(session);
        const connections = useAppStore.getState().connections;
        const devices = await Promise.all(accounts.map(entry => connections.some(connection =>
          connection.deviceId && !connection.gatewayAccountId && isGatewayAccountDestination(connection, entry.base))
          ? listGatewayAccountDevices(entry).catch(() => null) : []));
        if (devices.some(result => result === null)) {
          if (mounted.current) setMessage('logoutNeedsGateway');
          return;
        }
        await signOutAccount(session, devices.flatMap(result => result ?? []));
        locallySignedOut = true;
        setHandle('');
        const results = await Promise.allSettled(accounts.map(entry => logoutGatewayAccount(entry)));
        if (results.some(result => result.status === 'rejected') && mounted.current) setMessage('logoutFailed');
      } else if (action === 'start') {
        const attempt = await startGatewayGoogleLogin(base);
        if (!mounted.current) return;
        await Linking.openURL(attempt.authorizationUrl);
        if (mounted.current) setHandle(attempt.handle);
      } else if (action === 'finish') {
        const result = await finishGatewayGoogleLogin(base, handle);
        if (!mounted.current) {
          if (typeof result !== 'string') await logoutGatewayAccount(result).catch(() => undefined);
          return;
        }
        if (typeof result === 'string') {
          setMessage(result);
          if (result !== 'pending') setHandle('');
        } else {
          setHandle('');
          if (onSuccess) await onSuccess(result);
          else setAccount(result);
        }
      }
    } catch {
      if (mounted.current) setMessage(action === 'logout'
        ? locallySignedOut ? 'logoutFailed' : 'logoutLocalFailed'
        : 'unavailable');
    } finally {
      active.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [account, base, disabled, handle, onSuccess, session, setAccount, signOutAccount, syncConnections]);

  useEffect(() => {
    if (!onSuccess || !handle || disabled) return;
    const foreground = AppState.addEventListener('change', state => {
      if (state === 'active') run('finish');
    });
    const link = Linking.addEventListener('url', ({ url }) => {
      if (url === 'evesense://auth' || url === 'evesense://auth/') run('finish');
    });
    return () => { foreground.remove(); link.remove(); };
  }, [disabled, handle, onSuccess, run]);

  return <>
    {account ? <>
      <AppText selectable>{account.user.email}</AppText>
      <AppButton title={t('evesense.googleAccount.logout')} variant="outline" borderRadius={BorderRadius.pill}
        borderWidth={1} style={buttonStyle} textStyle={buttonTextStyle} disabled={disabled || busy}
        onPress={() => run('logout')} />
    </> : <>
      <AppButton title={t(`evesense.googleAccount.${handle ? 'restart' : 'continue'}`)} variant="outline"
        borderRadius={BorderRadius.pill} borderWidth={1} style={buttonStyle} textStyle={buttonTextStyle}
        disabled={disabled || busy} loading={busy} testID={testID} onPress={() => run('start')} />
      {!!handle && <>
        <AppText variant="caption">{t('evesense.googleAccount.returnHint')}</AppText>
        <AppButton title={t('evesense.googleAccount.finish')} borderRadius={BorderRadius.pill}
          disabled={disabled || busy} onPress={() => run('finish')} />
      </>}
    </>}
    {!!message && <AppText accessibilityLiveRegion="polite">{t(`evesense.googleAccount.${message}`)}</AppText>}
  </>;
}
