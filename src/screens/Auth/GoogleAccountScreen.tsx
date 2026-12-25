import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AppButton, AppCard, AppScreenLayout, AppText } from '@/components';
import { BorderRadius } from '@/constants/theme';
import { useAppStore, useThemeMode } from '@/hooks';
import type { GoogleAccountScreenProps } from '@/navigation/types';
import { GoogleGatewaySignIn } from './GoogleGatewaySignIn';
import { GatewayWorkflows } from './GatewayWorkflows';
import { accountForGateway, gatewayAccountSessions, loadAccountGateways } from '@/services/evesense/gatewayAccount';
import { TextLinkButton } from '@/screens/EveSenseShared';
import { ACCOUNT_GATEWAY_URL } from './accountGatewayConfig';
import { createAuthStyles, getAuthSurfaceTokens } from './styles';

export function GoogleAccountScreen({ navigation }: GoogleAccountScreenProps) {
  const { t } = useTranslation();
  const { theme, radiusTokens, isDark, isGlassTheme } = useThemeMode();
  const styles = useMemo(() => createAuthStyles(theme, radiusTokens, isDark, isGlassTheme),
    [theme, radiusTokens, isDark, isGlassTheme]);
  const surface = useMemo(() => getAuthSurfaceTokens(theme, isDark), [theme, isDark]);
  const account = useAppStore(state => accountForGateway(state.gatewayAccount, state.gatewayAccount?.base));
  const [loadingGateways, setLoadingGateways] = useState(false);
  const sessions = account ? gatewayAccountSessions(account) : [];
  async function refreshGateways() {
    if (!account || loadingGateways) return;
    setLoadingGateways(true);
    try {
      const refreshed = await loadAccountGateways(account);
      const current = useAppStore.getState();
      if (current.gatewayAccount?.token === account.token) current.setGatewayAccount(refreshed);
    } finally {
      setLoadingGateways(false);
    }
  }
  return <AppScreenLayout style={styles.container} contentContainerStyle={styles.scrollContent}
    header={{
      title: t('evesense.googleAccount.title'),
      showBack: true,
      onBack: () => navigation.goBack(),
    }}>
    <AppCard
      variant="outlined"
      shadow="none"
      borderRadius={BorderRadius.lg}
      borderWidth={1}
      borderColor={surface.cardBorder}
      backgroundColor={surface.cardBackground}
      style={styles.gatewayFormCard}
    >
      <AppText>{t('evesense.googleAccount.hint')}</AppText>
      {account && <GoogleGatewaySignIn key={account.base} base={account.base}
        buttonStyle={styles.gatewayGoogleBtn} buttonTextStyle={styles.gatewayGoogleBtnText} />}
      {account?.directoryIncomplete && <TextLinkButton title={t('evesense.googleAccount.reloadGateways')}
        disabled={loadingGateways} loading={loadingGateways} onPress={refreshGateways} />}
      {!account && <AppButton title={t('evesense.gatewayLogin.title')} borderRadius={BorderRadius.pill}
        testID="gateway-auth-open" onPress={() => navigation.navigate('GatewayAuth', { base: ACCOUNT_GATEWAY_URL })} />}
    </AppCard>
    {sessions.map((session, index) => <GatewayWorkflows key={session.base + ':' + session.user.id}
      account={session} styles={styles} showGateway={sessions.length > 1} hideEmpty={index > 0} />)}
  </AppScreenLayout>;
}
