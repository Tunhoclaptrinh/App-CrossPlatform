import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Linking, Pressable } from 'react-native';
import { ChevronLeft } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScreenWrapper } from '@/components';
import { ControlSize } from '@/constants/theme';
import { useAppStore, useThemeMode, useToast } from '@/hooks';
import type { GatewayAuthScreenProps } from '@/navigation/types';
import { gatewayAccountSessions, gatewayDashboardUrl, loadAccountGateways, logoutGatewayAccount } from '@/services/evesense/gatewayAccount';
import type { GatewayAccount } from '@/services/evesense/gatewayAccount';
import { findLegacyGatewayDevices } from '@/services/evesense/gatewayWorkflowAccess';
import { GatewayEmailForm } from './GatewayEmailForm';
import { ACCOUNT_GATEWAY_URL } from './accountGatewayConfig';
import { createAuthStyles, getAuthSurfaceTokens } from './styles';

export function GatewayAuthScreen({ navigation, route }: GatewayAuthScreenProps) {
  const { t } = useTranslation();
  const { show } = useToast();
  const { theme, radiusTokens, isDark, isGlassTheme } = useThemeMode();
  const styles = useMemo(() => createAuthStyles(theme, radiusTokens, isDark, isGlassTheme),
    [theme, radiusTokens, isDark, isGlassTheme]);
  const surface = useMemo(() => getAuthSurfaceTokens(theme, isDark), [theme, isDark]);
  const setAccount = useAppStore(state => state.setGatewayAccount);
  const { base, fromDashboard, workflowId } = route.params;
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const onSuccess = useCallback(async (account: GatewayAccount) => {
    const session = base === ACCOUNT_GATEWAY_URL ? await loadAccountGateways(account) : account;
    const { connections, parkedConnections } = useAppStore.getState();
    const devices = await findLegacyGatewayDevices(session, [...connections, ...parkedConnections]);
    if (!mounted.current) {
      await Promise.allSettled(gatewayAccountSessions(session).map(logoutGatewayAccount));
      return;
    }
    setAccount(session, devices);
    if (fromDashboard && !account.user.owner) {
      show('error', t('evesense.googleAccount.ownerRequired'));
      if (navigation.canGoBack()) navigation.goBack();
      return;
    }
    show('success', t('evesense.gatewayLogin.success'));
    if (navigation.canGoBack()) navigation.goBack();
    if (fromDashboard) {
      const dashboard = `${base}${workflowId ? `/workflows/${workflowId}` : ''}/dashboard`;
      gatewayDashboardUrl(dashboard, account).catch(() => dashboard)
        .then(url => Linking.openURL(url))
        .catch(() => show('error', t('evesense.device.openFailed', { url: dashboard })));
    }
  }, [base, fromDashboard, navigation, setAccount, show, t, workflowId]);

  return (
    <ScreenWrapper
      scrollable
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        style={styles.gatewayBackButton}
        onPress={() => navigation.goBack()}
      >
        <ChevronLeft size={ControlSize.lg.iconSize} color={theme.text} />
      </Pressable>
      <GatewayEmailForm key={base} base={base} styles={styles} surface={surface} onSuccess={onSuccess} />
    </ScreenWrapper>
  );
}
