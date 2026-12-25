import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { AppButton, AppText } from '@/components';
import { BorderRadius } from '@/constants/theme';
import { useAppStore } from '@/hooks/useAppStore';
import { accountForGateway, gatewayAccountBase, gatewayAccountSessions, logoutGatewayAccount } from '@/services/evesense/gatewayAccount';
import type { GatewayAccount } from '@/services/evesense/gatewayAccount';
import { findLegacyGatewayDevices } from '@/services/evesense/gatewayWorkflowAccess';

export function GoogleGatewaySignIn({
  base: destination,
  disabled,
  testID,
  buttonStyle,
  buttonTextStyle,
}: {
  base: string;
  disabled?: boolean;
  testID?: string;
  buttonStyle?: StyleProp<ViewStyle>;
  buttonTextStyle?: StyleProp<TextStyle>;
  onSuccess?: (account: GatewayAccount) => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const navigation = useContext(NavigationContext);
  const base = gatewayAccountBase(destination);
  const session = useAppStore(state => state.gatewayAccount);
  const account = accountForGateway(session, base);
  const signOutAccount = useAppStore(state => state.signOutGatewayAccount);
  const syncConnections = useAppStore(state => state.syncAccountConnections);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const active = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const logout = useCallback(async () => {
    if (active.current || disabled || !account || !session) return;
    active.current = true;
    setBusy(true);
    setMessage('');
    let locallySignedOut = false;
    try {
      if (useAppStore.getState().accountConnectionChanges.length) await syncConnections();
      const accounts = gatewayAccountSessions(session);
      const { connections, parkedConnections } = useAppStore.getState();
      const devices = await findLegacyGatewayDevices(session, [...connections, ...parkedConnections]);
      await signOutAccount(session, devices);
      locallySignedOut = true;
      const results = await Promise.allSettled(accounts.map(entry => logoutGatewayAccount(entry)));
      if (results.some(result => result.status === 'rejected') && mounted.current) setMessage('logoutFailed');
    } catch {
      if (mounted.current) setMessage(locallySignedOut ? 'logoutFailed' : 'logoutLocalFailed');
    } finally {
      active.current = false;
      if (mounted.current) setBusy(false);
    }
  }, [account, disabled, session, signOutAccount, syncConnections]);

  return <>
    {account ? <>
      <AppText selectable>{account.user.email}</AppText>
      <AppButton title={t('evesense.googleAccount.logout')} variant="outline" borderRadius={BorderRadius.pill}
        borderWidth={1} style={buttonStyle} textStyle={buttonTextStyle} disabled={disabled || busy}
        onPress={logout} />
    </> : (
      <AppButton title={t('evesense.gatewayLogin.title')} variant="outline"
        borderRadius={BorderRadius.pill} borderWidth={1} style={buttonStyle} textStyle={buttonTextStyle}
        disabled={disabled || busy} testID={testID}
        onPress={() => navigation?.navigate('GatewayAuth', { base })} />
    )}
    {!!message && <AppText accessibilityLiveRegion="polite">{t(`evesense.googleAccount.${message}`)}</AppText>}
  </>;
}
