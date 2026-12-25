import { useContext, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { useAppStore } from '@/hooks/useAppStore';
import { accountForGateway, gatewayAccountSessions, listGatewayWorkflows } from '@/services/evesense/gatewayAccount';
import type { GatewayAccount, GatewayWorkflow } from '@/services/evesense/gatewayAccount';

export interface AccountGatewayWorkflows {
  base: string;
  workflows: GatewayWorkflow[];
}

const emptyGroups: AccountGatewayWorkflows[] = [];

export function useAccountGatewayWorkflows() {
  const account = useAppStore(state => state.gatewayAccount);
  const navigation = useContext(NavigationContext);
  const [result, setResult] = useState<{ account: GatewayAccount; groups: AccountGatewayWorkflows[]; failed: boolean }>();
  const [refresh, setRefresh] = useState(0);
  const skippedInitialFocus = useRef(false);

  useEffect(() => {
    const bump = () => setRefresh(value => value + 1);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') bump();
    });
    const unsubscribeFocus = navigation?.addListener?.('focus', () => {
      if (!skippedInitialFocus.current) {
        skippedInitialFocus.current = true;
        return;
      }
      bump();
    });
    return () => {
      subscription.remove();
      unsubscribeFocus?.();
    };
  }, [navigation]);

  useEffect(() => {
    if (!account || !accountForGateway(account, account.base)) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    let active = true;
    const sessions = gatewayAccountSessions(account).filter(session => accountForGateway(account, session.base));
    Promise.allSettled(sessions.map(async session => ({
      base: session.base,
      workflows: await listGatewayWorkflows(session, controller.signal),
    }))).then(results => {
      if (!active) return;
      const groups = results.flatMap(item => item.status === 'fulfilled' ? [item.value] : []);
      setResult({ account, groups, failed: groups.length !== results.length });
    }).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timeout);
    };
  }, [account, refresh]);

  const signedIn = Boolean(account && accountForGateway(account, account.base));
  const current = signedIn && result?.account === account ? result : undefined;
  return {
    groups: current?.groups ?? emptyGroups,
    loading: signedIn && !current,
    error: current?.failed ?? false,
    reload: () => setRefresh(value => value + 1),
  };
}
